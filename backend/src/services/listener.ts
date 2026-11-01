import { ethers } from "ethers";
import { pool } from "../db/pool";

const RPC_URL         = process.env.RPC_URL || "";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "";

// Human-readable ABI — only the pieces this service needs
const ABI = [
  "event DramaRegistered(uint256 indexed dramaId)",
  "event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating)",
  "event DramaActiveChanged(uint256 indexed dramaId, bool active)",
];

let reconnectDelay = 5_000;          // ms, doubles on failure
const MAX_RECONNECT_DELAY = 60_000;

let currentProvider: ethers.WebSocketProvider | ethers.JsonRpcProvider | null = null;
let currentContract: ethers.Contract | null = null;

// ── DB handlers (exported for unit testing) ──────────────────────────────────

/**
 * Processes a RatingSubmitted event.
 * Idempotent: if (drama_id, voter_address) already exists in vote_votes
 * the vote_cache and rating_distribution are NOT double-counted.
 */
export async function _handleRatingSubmitted(
  rater: string,
  dramaId: number,
  rating: number,
  txHash: string,
  blockNumber: number
): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // on-chain rating(1-10) → display(0.5-5.0)
    const displayRating = rating / 2;

    // vote_votes INSERT — returns row only when actually inserted (idempotent guard)
    const { rows } = await client.query<{ id: number }>(`
      INSERT INTO vote_votes (drama_id, voter_address, rating, voted_at, transaction_hash)
      VALUES ($1, $2, $3, NOW(), $4)
      ON CONFLICT (drama_id, voter_address) DO NOTHING
      RETURNING id
    `, [dramaId, rater.toLowerCase(), displayRating, txHash]);

    if (rows.length > 0) {

      // New vote → update aggregates
      await client.query(`
        INSERT INTO vote_cache
          (drama_id, rating_sum, rating_count, avg_rating, last_vote_at, last_synced_at)
        VALUES ($1, $2::NUMERIC, 1, ROUND($2::NUMERIC, 2), NOW(), NOW())
        ON CONFLICT (drama_id) DO UPDATE
          SET rating_sum     = vote_cache.rating_sum + $2::NUMERIC,
              rating_count   = vote_cache.rating_count + 1,
              avg_rating     = ROUND(
                                 (vote_cache.rating_sum + $2::NUMERIC)
                                 / (vote_cache.rating_count + 1),
                                 2
                               ),
              last_vote_at   = NOW(),
              last_synced_at = NOW()
      `, [dramaId, displayRating]);

      await client.query(`
        INSERT INTO rating_distribution (drama_id, star, count)
        VALUES ($1, $2, 1)
        ON CONFLICT (drama_id, star) DO UPDATE
          SET count = rating_distribution.count + 1
      `, [dramaId, displayRating]);

      console.log(`⭐ RatingSubmitted: drama=${dramaId} rater=${rater} rating=${rating}`);
    }

    // Always advance the checkpoint (use GREATEST to be safe with out-of-order)
    await client.query(`
      INSERT INTO sync_state (key, value, updated_at)
      VALUES ('last_processed_block', $1, NOW())
      ON CONFLICT (key) DO UPDATE
        SET value      = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT,
            updated_at = NOW()
    `, [blockNumber.toString()]);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("_handleRatingSubmitted error:", err);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Processes a DramaRegistered event.
 * Updates blockchain_status pending→confirmed and seeds rating_distribution 1–5.
 */
export async function _handleDramaRegistered(dramaId: number, blockNumber?: number): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      UPDATE dramas
      SET blockchain_status = 'confirmed', updated_at = NOW()
      WHERE id = $1 AND blockchain_status = 'pending'
    `, [dramaId]);

    for (let i = 1; i <= 10; i++) {
      const star = i / 2; // 0.5, 1.0, ..., 5.0
      await client.query(`
        INSERT INTO rating_distribution (drama_id, star, count)
        VALUES ($1, $2, 0)
        ON CONFLICT DO NOTHING
      `, [dramaId, star]);
    }

    await client.query(`
      INSERT INTO vote_cache (drama_id)
      VALUES ($1)
      ON CONFLICT DO NOTHING
    `, [dramaId]);

    if (blockNumber != null) {
      await client.query(`
        INSERT INTO sync_state (key, value, updated_at)
        VALUES ('last_processed_block', $1, NOW())
        ON CONFLICT (key) DO UPDATE
          SET value      = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT,
              updated_at = NOW()
      `, [blockNumber.toString()]);
    }

    await client.query("COMMIT");
    console.log(`✅ DramaRegistered: drama=${dramaId} → confirmed`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("_handleDramaRegistered error:", err);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Processes a DramaActiveChanged event.
 * Syncs dramas.is_active with the on-chain state.
 */
export async function _handleDramaActiveChanged(
  dramaId: number,
  active: boolean
): Promise<void> {
  try {
    await pool.query(`
      UPDATE dramas SET is_active = $2, updated_at = NOW() WHERE id = $1
    `, [dramaId, active]);
    console.log(`🔄 DramaActiveChanged: drama=${dramaId} active=${active}`);
  } catch (err) {
    console.error("_handleDramaActiveChanged error:", err);
    throw err;
  }
}

// ── vote_cache initialisation ────────────────────────────────────────────────

async function ensureVoteCaches(): Promise<void> {
  await pool.query(`
    INSERT INTO vote_cache (drama_id)
    SELECT id FROM dramas
    ON CONFLICT DO NOTHING
  `);
}

// ── Catch-up reconciliation ──────────────────────────────────────────────────

async function getLastProcessedBlock(): Promise<number | null> {
  const { rows } = await pool.query(
    `SELECT value FROM sync_state WHERE key = 'last_processed_block'`
  );
  return rows[0] ? parseInt(rows[0].value, 10) : null;
}

export async function catchUpEvents(contract: ethers.Contract): Promise<void> {
  const lastBlock = await getLastProcessedBlock();
  const fromBlock = lastBlock !== null ? lastBlock + 1 : "earliest";

  console.log(`⚡ catch-up: 블록 ${fromBlock}부터 RatingSubmitted 재처리 중...`);

  try {
    const events = await contract.queryFilter(
      contract.filters.RatingSubmitted(),
      fromBlock,
      "latest"
    );

    console.log(`  누락 이벤트 ${events.length}건 발견`);

    for (const ev of events) {
      const e = ev as ethers.EventLog;
      await _handleRatingSubmitted(
        e.args[0] as string,
        Number(e.args[1]),
        Number(e.args[2]),
        e.transactionHash,
        e.blockNumber
      );
    }

    console.log("✅ catch-up 완료");
  } catch (err) {
    console.error("catch-up 오류 (서버는 계속 실행됩니다):", err);
  }
}

// ── Event listeners ──────────────────────────────────────────────────────────

function attachListeners(contract: ethers.Contract): void {
  contract.on(
    "RatingSubmitted",
    (rater: string, dramaId: bigint, rating: bigint, event: ethers.ContractEventPayload) => {
      _handleRatingSubmitted(
        rater,
        Number(dramaId),
        Number(rating),
        event.log.transactionHash,
        event.log.blockNumber
      ).catch((err) => console.error("RatingSubmitted handler error:", err));
    }
  );

  contract.on("DramaRegistered", (dramaId: bigint, event: ethers.ContractEventPayload) => {
    _handleDramaRegistered(Number(dramaId), event.log.blockNumber)
      .catch((err) => console.error("DramaRegistered handler error:", err));
  });

  contract.on("DramaActiveChanged", (dramaId: bigint, active: boolean) => {
    _handleDramaActiveChanged(Number(dramaId), active)
      .catch((err) => console.error("DramaActiveChanged handler error:", err));
  });

  console.log(
    "✅ 이벤트 리스너 연결 완료 (RatingSubmitted · DramaRegistered · DramaActiveChanged)"
  );
}

// ── Provider creation & reconnection ────────────────────────────────────────

async function connect(): Promise<void> {
  // Clean up previous session
  if (currentContract) {
    try { currentContract.removeAllListeners(); } catch {}
    currentContract = null;
  }
  if (currentProvider) {
    try { await (currentProvider as ethers.WebSocketProvider).destroy?.(); } catch {}
    currentProvider = null;
  }

  const isWs = RPC_URL.startsWith("wss://") || RPC_URL.startsWith("ws://");
  const provider = isWs
    ? new ethers.WebSocketProvider(RPC_URL)
    : new ethers.JsonRpcProvider(RPC_URL);

  currentProvider = provider;

  // Wait for the provider to be ready (first network response)
  await provider.getNetwork();

  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
  currentContract = contract;

  await ensureVoteCaches();
  await catchUpEvents(contract);
  attachListeners(contract);

  // WebSocket-specific: reconnect on close
  if (isWs) {
    const ws = (provider as unknown as { _websocket?: { on?: (ev: string, fn: () => void) => void } })._websocket;
    if (ws?.on) {
      ws.on("close", () => {
        console.error(
          `❌ WebSocket 연결 끊김. ${reconnectDelay / 1000}초 후 재연결 시도...`
        );
        scheduleReconnect();
      });
    }
  }
}

function scheduleReconnect(): void {
  setTimeout(async () => {
    try {
      await connect();
      reconnectDelay = 5_000; // reset on success
      console.log("✅ WebSocket 재연결 성공");
    } catch (err) {
      console.error("재연결 실패:", err);
      reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
      scheduleReconnect();
    }
  }, reconnectDelay);
}

export function getContract(): ethers.Contract | null {
  return currentContract;
}

// ── Public entrypoint ────────────────────────────────────────────────────────

export async function startListener(): Promise<void> {
  if (!RPC_URL) {
    console.warn("⚠️  RPC_URL 미설정 — 블록체인 이벤트 리스너 비활성화");
    return;
  }
  if (!CONTRACT_ADDRESS) {
    console.warn("⚠️  CONTRACT_ADDRESS 미설정 — 블록체인 이벤트 리스너 비활성화");
    return;
  }

  const display = RPC_URL.length > 40
    ? `${RPC_URL.slice(0, 35)}...`
    : RPC_URL;
  console.log(`🔗 Sepolia RPC 연결 중: ${display}`);

  try {
    await connect();
    console.log("✅ 블록체인 이벤트 리스너 시작됨");
  } catch (err) {
    console.error("이벤트 리스너 시작 실패 (서버는 계속 실행됩니다):", err);
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_DELAY);
    scheduleReconnect();
  }
}
