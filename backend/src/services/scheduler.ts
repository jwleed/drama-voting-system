import cron from "node-cron";
import { ethers } from "ethers";
import { pool } from "../db/pool";

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "";
const RPC_URL = process.env.RPC_URL || "";

const RECON_ABI = [
  "function getDramaStats(uint256 dramaId) view returns (uint256 ratingSum, uint256 ratingCount)",
];

/** wss:// → https://, ws:// → http:// for one-shot HTTP reads */
function toHttpUrl(url: string): string {
  if (url.startsWith("wss://")) return url.replace("wss://", "https://");
  if (url.startsWith("ws://")) return url.replace("ws://", "http://");
  return url;
}

// ── Daily Snapshot (UTC 00:00) ────────────────────────────────────────────────

/**
 * Reads vote_cache and writes a daily ranked snapshot to vote_cache_history.
 * Idempotent: re-running on the same date updates existing rows.
 */
export async function takeDailySnapshot(): Promise<{ inserted: number }> {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      WITH ranked AS (
        SELECT
          vc.drama_id,
          vc.avg_rating,
          vc.rating_count,
          ROW_NUMBER() OVER (
            ORDER BY vc.avg_rating    DESC,
                     vc.rating_count  DESC,
                     d.created_at     DESC
          )::INTEGER AS rank_position
        FROM vote_cache vc
        JOIN dramas d ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
      )
      INSERT INTO vote_cache_history
        (drama_id, avg_rating, rating_count, rank_position, recorded_date)
      SELECT drama_id, avg_rating, rating_count, rank_position, CURRENT_DATE
      FROM   ranked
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
  }
}

// ── Hourly Reconciliation ─────────────────────────────────────────────────────

/**
 * For every confirmed drama, calls getDramaStats() on-chain and compares
 * with vote_cache. Corrects any mismatch using on-chain values as source of truth.
 */
export async function runReconciliation(): Promise<{
  checked: number;
  corrected: number;
}> {
  if (!RPC_URL) {
    console.warn("⚠️  RPC_URL 미설정 — Reconciliation 건너뜀");
    return { checked: 0, corrected: 0 };
  }
  if (!CONTRACT_ADDRESS) {
    console.warn("⚠️  CONTRACT_ADDRESS 미설정 — Reconciliation 건너뜀");
    return { checked: 0, corrected: 0 };
  }

  let provider: ethers.JsonRpcProvider;
  try {
    provider = new ethers.JsonRpcProvider(toHttpUrl(RPC_URL));
  } catch (err) {
    console.error("Reconciliation: Provider 생성 실패:", err);
    return { checked: 0, corrected: 0 };
  }

  const contract = new ethers.Contract(CONTRACT_ADDRESS, RECON_ABI, provider);

  const { rows } = await pool.query(`
    SELECT d.id                          AS drama_id,
           COALESCE(vc.rating_sum,   0)  AS rating_sum,
           COALESCE(vc.rating_count, 0)  AS rating_count
    FROM   dramas d
    LEFT JOIN vote_cache vc ON d.id = vc.drama_id
    WHERE  d.blockchain_status = 'confirmed'
    ORDER BY d.id
  `);

  let corrected = 0;

  for (const row of rows) {
    try {
      const [onChainSum, onChainCount]: [bigint, bigint] =
        await contract.getDramaStats(row.drama_id);

      const dbSum   = BigInt(row.rating_sum);
      const dbCount = BigInt(row.rating_count);

      if (onChainSum !== dbSum || onChainCount !== dbCount) {
        console.warn(
          `🔧 불일치 — drama_id=${row.drama_id}: ` +
            `DB(sum=${dbSum},count=${dbCount}) ≠ Chain(sum=${onChainSum},count=${onChainCount})`
        );

        await pool.query(`
          INSERT INTO vote_cache
            (drama_id, rating_sum, rating_count, avg_rating, last_synced_at)
          VALUES (
            $1, $2::BIGINT, $3::BIGINT,
            CASE WHEN $3::BIGINT > 0
                 THEN ROUND($2::NUMERIC / $3::NUMERIC, 2)
                 ELSE 0
            END,
            NOW()
          )
          ON CONFLICT (drama_id) DO UPDATE
            SET rating_sum     = $2::BIGINT,
                rating_count   = $3::BIGINT,
                avg_rating     = CASE WHEN $3::BIGINT > 0
                                      THEN ROUND($2::NUMERIC / $3::NUMERIC, 2)
                                      ELSE 0
                                 END,
                last_synced_at = NOW()
        `, [row.drama_id, onChainSum.toString(), onChainCount.toString()]);

        corrected++;
        console.log(`  ✅ drama_id=${row.drama_id} 보정 완료`);
      }
    } catch (err) {
      console.error(`drama_id=${row.drama_id} on-chain 조회 오류:`, err);
    }
  }

  console.log(
    `🔄 Reconciliation 완료: ${rows.length}건 확인, ${corrected}건 보정 (${new Date().toISOString()})`
  );
  return { checked: rows.length, corrected };
}

// ── Start cron jobs ───────────────────────────────────────────────────────────

export function startScheduler(): void {
  // Daily snapshot at UTC 00:00
  cron.schedule(
    "0 0 * * *",
    async () => {
      try {
        await takeDailySnapshot();
      } catch (err) {
        console.error("일일 스냅샷 오류:", err);
      }
    },
    { timezone: "UTC" }
  );

  // Hourly reconciliation (at minute 0 of every hour)
  cron.schedule(
    "0 * * * *",
    async () => {
      try {
        await runReconciliation();
      } catch (err) {
        console.error("Reconciliation 오류:", err);
      }
    },
    { timezone: "UTC" }
  );

  console.log(
    "✅ 스케줄러 시작됨 (일일 스냅샷 UTC 00:00 · 시간별 Reconciliation)"
  );
}
