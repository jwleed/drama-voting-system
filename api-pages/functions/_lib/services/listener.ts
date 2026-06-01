import { ethers } from "ethers";
import { createPool, Env } from "../db";
import { toHttpUrl } from "../lib/format";

const ABI = [
  "event DramaRegistered(uint256 indexed dramaId)",
  "event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating)",
  "event DramaActiveChanged(uint256 indexed dramaId, bool active)",
];

async function getLastProcessedBlock(pool: ReturnType<typeof createPool>): Promise<number | null> {
  const { rows } = await pool.query(`SELECT value FROM sync_state WHERE key = 'last_processed_block'`);
  return rows[0] ? parseInt(rows[0].value, 10) : null;
}

export async function _handleRatingSubmitted(
  pool: ReturnType<typeof createPool>,
  rater: string, dramaId: number, rating: number, txHash: string, blockNumber: number
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const displayRating = rating / 2;

    const { rows } = await client.query<{ id: number }>(`
      INSERT INTO vote_votes (drama_id, voter_address, rating, voted_at, transaction_hash)
      VALUES ($1, $2, $3, NOW(), $4)
      ON CONFLICT (drama_id, voter_address) DO NOTHING
      RETURNING id
    `, [dramaId, rater.toLowerCase(), displayRating, txHash]);

    if (rows.length > 0) {
      await client.query(`
        INSERT INTO vote_cache (drama_id, rating_sum, rating_count, avg_rating, last_vote_at, last_synced_at)
        VALUES ($1, $2::NUMERIC, 1, ROUND($2::NUMERIC, 2), NOW(), NOW())
        ON CONFLICT (drama_id) DO UPDATE
          SET rating_sum   = vote_cache.rating_sum + $2::NUMERIC,
              rating_count = vote_cache.rating_count + 1,
              avg_rating   = ROUND((vote_cache.rating_sum + $2::NUMERIC) / (vote_cache.rating_count + 1), 2),
              last_vote_at   = NOW(),
              last_synced_at = NOW()
      `, [dramaId, displayRating]);

      await client.query(`
        INSERT INTO rating_distribution (drama_id, star, count) VALUES ($1, $2, 1)
        ON CONFLICT (drama_id, star) DO UPDATE SET count = rating_distribution.count + 1
      `, [dramaId, displayRating]);

      console.log(`⭐ RatingSubmitted: drama=${dramaId} rater=${rater}`);
    }

    await client.query(`
      INSERT INTO sync_state (key, value, updated_at) VALUES ('last_processed_block', $1, NOW())
      ON CONFLICT (key) DO UPDATE
        SET value = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT, updated_at = NOW()
    `, [blockNumber.toString()]);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function _handleDramaRegistered(
  pool: ReturnType<typeof createPool>,
  dramaId: number, blockNumber?: number
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `UPDATE dramas SET blockchain_status = 'confirmed', updated_at = NOW()
       WHERE id = $1 AND blockchain_status = 'pending'`, [dramaId]
    );
    for (let i = 1; i <= 10; i++) {
      await client.query(
        `INSERT INTO rating_distribution (drama_id, star, count) VALUES ($1, $2, 0) ON CONFLICT DO NOTHING`,
        [dramaId, i / 2]
      );
    }
    await client.query(`INSERT INTO vote_cache (drama_id) VALUES ($1) ON CONFLICT DO NOTHING`, [dramaId]);
    if (blockNumber != null) {
      await client.query(`
        INSERT INTO sync_state (key, value, updated_at) VALUES ('last_processed_block', $1, NOW())
        ON CONFLICT (key) DO UPDATE
          SET value = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT, updated_at = NOW()
      `, [blockNumber.toString()]);
    }
    await client.query("COMMIT");
    console.log(`✅ DramaRegistered: drama=${dramaId} → confirmed`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function _handleDramaActiveChanged(
  pool: ReturnType<typeof createPool>,
  dramaId: number, active: boolean
): Promise<void> {
  await pool.query(`UPDATE dramas SET is_active = $2, updated_at = NOW() WHERE id = $1`, [dramaId, active]);
  console.log(`🔄 DramaActiveChanged: drama=${dramaId} active=${active}`);
}

// 5분마다 Cron으로 호출 — WebSocket 리스너 대체
// Alchemy 무료 플랜은 eth_getLogs 범위를 9블록으로 제한하므로 청크 쿼리 사용
const CHUNK_SIZE = 9;

async function queryEventsInChunks<T extends ethers.Log>(
  contract: ethers.Contract,
  filter: ethers.ContractEventName,
  fromBlock: number,
  toBlock: number
): Promise<ethers.EventLog[]> {
  const results: ethers.EventLog[] = [];
  for (let start = fromBlock; start <= toBlock; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE - 1, toBlock);
    const events = await contract.queryFilter(filter, start, end);
    results.push(...(events as ethers.EventLog[]));
  }
  return results;
}

// recentOnly=true 시 최근 CHUNK_SIZE*5(45)블록만 처리 — 수동 sync용 (rate limit 방지)
export async function pollBlockchainEvents(env: Env, recentOnly = false): Promise<void> {
  if (!env.RPC_URL || !env.CONTRACT_ADDRESS) {
    console.warn("⚠️  RPC_URL 또는 CONTRACT_ADDRESS 미설정 — 폴링 건너뜀");
    return;
  }

  const pool = createPool(env.DATABASE_URL);
  try {
    const provider = new ethers.JsonRpcProvider(toHttpUrl(env.RPC_URL));
    const contract = new ethers.Contract(env.CONTRACT_ADDRESS, ABI, provider);

    const currentBlock = await provider.getBlockNumber();
    const lastBlock = await getLastProcessedBlock(pool);
    const naturalFrom = lastBlock !== null ? lastBlock + 1 : currentBlock - CHUNK_SIZE + 1;
    // recentOnly: 최근 495블록 내에서 naturalFrom부터 시작 (이벤트 누락 방지)
    const fromBlock = recentOnly
      ? Math.max(naturalFrom, currentBlock - CHUNK_SIZE * 55)
      : naturalFrom;

    if (fromBlock > currentBlock) {
      console.log("⚡ 폴링: 처리할 새 블록 없음");
      return;
    }

    console.log(`⚡ 블록체인 폴링: ${fromBlock} → ${currentBlock} (${currentBlock - fromBlock + 1}블록)`);

    const [regEvents, ratingEvents, activeEvents] = await Promise.all([
      queryEventsInChunks(contract, contract.filters.DramaRegistered(), fromBlock, currentBlock),
      queryEventsInChunks(contract, contract.filters.RatingSubmitted(), fromBlock, currentBlock),
      queryEventsInChunks(contract, contract.filters.DramaActiveChanged(), fromBlock, currentBlock),
    ]);

    for (const ev of regEvents) {
      await _handleDramaRegistered(pool, Number(ev.args[0]), ev.blockNumber);
    }
    for (const ev of ratingEvents) {
      await _handleRatingSubmitted(pool, ev.args[0] as string, Number(ev.args[1]), Number(ev.args[2]), ev.transactionHash, ev.blockNumber);
    }
    for (const ev of activeEvents) {
      await _handleDramaActiveChanged(pool, Number(ev.args[0]), ev.args[1] as boolean);
    }

    // 항상 currentBlock으로 체크포인트 업데이트 — 다음 sync가 올바른 블록부터 시작하도록
    await pool.query(`
      INSERT INTO sync_state (key, value, updated_at)
      VALUES ('last_processed_block', $1, NOW())
      ON CONFLICT (key) DO UPDATE
        SET value = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT, updated_at = NOW()
    `, [currentBlock.toString()]);

    console.log(`✅ 폴링 완료: DramaRegistered ${regEvents.length}건, RatingSubmitted ${ratingEvents.length}건, ActiveChanged ${activeEvents.length}건`);
  } catch (err) {
    console.error("pollBlockchainEvents 오류:", err);
  } finally {
    await pool.end();
  }
}
