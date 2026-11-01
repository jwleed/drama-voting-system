import { createPool, Env } from "../db";
import { ethers } from "ethers";
import { toHttpUrl } from "../lib/format";

const RECON_ABI = [
  "function getDramaStats(uint256 dramaId) view returns (uint256 ratingSum, uint256 ratingCount)",
];

export async function takeDailySnapshot(env: Env): Promise<{ inserted: number }> {
  const pool = createPool(env.DATABASE_URL);
  const client = await pool.connect();
  try {
    const result = await client.query(`
      WITH ranked AS (
        SELECT
          vc.drama_id, vc.avg_rating, vc.rating_count,
          ROW_NUMBER() OVER (
            ORDER BY vc.avg_rating DESC, vc.rating_count DESC, d.created_at DESC
          )::INTEGER AS rank_position
        FROM vote_cache vc
        JOIN dramas d ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
      )
      INSERT INTO vote_cache_history (drama_id, avg_rating, rating_count, rank_position, recorded_date)
      SELECT drama_id, avg_rating, rating_count, rank_position, CURRENT_DATE
      FROM ranked
      ON CONFLICT (drama_id, recorded_date) DO UPDATE
        SET avg_rating    = EXCLUDED.avg_rating,
            rating_count  = EXCLUDED.rating_count,
            rank_position = EXCLUDED.rank_position
    `);
    const count = result.rowCount ?? 0;
    console.log(`📸 일일 스냅샷 완료: ${count}건 저장 (${new Date().toISOString()})`);
    return { inserted: count };
  } finally {
    client.release();
    await pool.end();
  }
}

export async function runReconciliation(env: Env): Promise<{ checked: number; corrected: number }> {
  if (!env.RPC_URL || !env.CONTRACT_ADDRESS) {
    console.warn("⚠️  RPC_URL 또는 CONTRACT_ADDRESS 미설정 — Reconciliation 건너뜀");
    return { checked: 0, corrected: 0 };
  }

  let provider: ethers.JsonRpcProvider;
  try {
    provider = new ethers.JsonRpcProvider(toHttpUrl(env.RPC_URL));
  } catch (err) {
    console.error("Reconciliation: Provider 생성 실패:", err);
    return { checked: 0, corrected: 0 };
  }

  const contract = new ethers.Contract(env.CONTRACT_ADDRESS, RECON_ABI, provider);
  const pool = createPool(env.DATABASE_URL);

  try {
    const { rows } = await pool.query(`
      SELECT d.id AS drama_id,
             COALESCE(vc.rating_sum,   0) AS rating_sum,
             COALESCE(vc.rating_count, 0) AS rating_count
      FROM dramas d
      LEFT JOIN vote_cache vc ON d.id = vc.drama_id
      WHERE d.blockchain_status = 'confirmed'
      ORDER BY d.id
    `);

    let corrected = 0;
    for (const row of rows) {
      try {
        const [onChainSum, onChainCount]: [bigint, bigint] = await contract.getDramaStats(row.drama_id);

        // 온체인은 1-10 스케일, DB는 0.5-5.0 스케일(÷2) — 같은 단위로 변환해서 비교
        const onChainSumDisplay = Number(onChainSum) / 2;
        const onChainCountNum   = Number(onChainCount);
        const dbSumDisplay      = parseFloat(row.rating_sum);
        const dbCount           = Number(row.rating_count);

        if (Math.abs(onChainSumDisplay - dbSumDisplay) > 0.01 || onChainCountNum !== dbCount) {
          console.warn(`🔧 불일치 — drama_id=${row.drama_id} on-chain(display)=${onChainSumDisplay}/${onChainCountNum} db=${dbSumDisplay}/${dbCount}`);
          const correctedAvg = onChainCountNum > 0
            ? Math.round((onChainSumDisplay / onChainCountNum) * 100) / 100
            : 0;
          await pool.query(`
            INSERT INTO vote_cache (drama_id, rating_sum, rating_count, avg_rating, last_synced_at)
            VALUES ($1, $2, $3, $4, NOW())
            ON CONFLICT (drama_id) DO UPDATE
              SET rating_sum     = $2,
                  rating_count   = $3,
                  avg_rating     = $4,
                  last_synced_at = NOW()
          `, [row.drama_id, onChainSumDisplay, onChainCountNum, correctedAvg]);
          corrected++;
        }
      } catch (err) {
        console.error(`drama_id=${row.drama_id} on-chain 조회 오류:`, err);
      }
    }

    console.log(`🔄 Reconciliation 완료: ${rows.length}건 확인, ${corrected}건 보정`);
    return { checked: rows.length, corrected };
  } finally {
    await pool.end();
  }
}
