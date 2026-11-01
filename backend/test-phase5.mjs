/**
 * Phase 5 Test Runner
 *
 * 자동 테스트 (RPC 불필요):
 *   node test-phase5.mjs
 *
 * 라이브 Sepolia 테스트 (RPC_URL 필요, 수동 트랜잭션 필요):
 *   RPC_URL="wss://..." node test-phase5.mjs --live
 */
import pg from "pg";
import { ethers } from "ethers";

const { Pool } = pg;
const pool = new Pool({
  connectionString: "postgresql://postgres:password@localhost:5432/drama_voting",
});

const BASE = "http://localhost:4000";
const LIVE_MODE = process.argv.includes("--live");

const TEST_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
const TEST_ADDRESS = wallet.address; // 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

let passed = 0;
let failed = 0;
const createdDramaIds = [];

function ok(label) { console.log(`  ✅ ${label}`); passed++; }
function fail(label, detail = "") { console.log(`  ❌ ${label}${detail ? ": " + detail : ""}`); failed++; }
function assert(cond, label, detail = "") { cond ? ok(label) : fail(label, detail); }

// ── DB helpers ────────────────────────────────────────────────────────────────
async function dbGet(sql, params = []) {
  const { rows } = await pool.query(sql, params);
  return rows[0] ?? null;
}
async function dbAll(sql, params = []) {
  const { rows } = await pool.query(sql, params);
  return rows;
}

// Import handler functions from compiled TS (run via ts-node or pre-compiled)
// For direct node execution, we call the API directly or use DB manipulation
// ─────────────────────────────────────────────────────────────────────────────

// Simulate what _handleRatingSubmitted does (mirrors the listener logic exactly)
async function simulateRatingSubmitted(dramaId, rater, rating, txHash, blockNumber) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query(`
      INSERT INTO vote_votes (drama_id, voter_address, rating, voted_at, transaction_hash)
      VALUES ($1, $2, $3, NOW(), $4)
      ON CONFLICT (drama_id, voter_address) DO NOTHING
      RETURNING id
    `, [dramaId, rater.toLowerCase(), rating, txHash]);

    if (rows.length > 0) {
      await client.query(`
        INSERT INTO vote_cache
          (drama_id, rating_sum, rating_count, avg_rating, last_vote_at, last_synced_at)
        VALUES ($1, $2::BIGINT, 1, ROUND($2::NUMERIC, 2), NOW(), NOW())
        ON CONFLICT (drama_id) DO UPDATE
          SET rating_sum     = vote_cache.rating_sum + $2::BIGINT,
              rating_count   = vote_cache.rating_count + 1,
              avg_rating     = ROUND(
                                 (vote_cache.rating_sum + $2::NUMERIC)
                                 / (vote_cache.rating_count + 1),
                                 2
                               ),
              last_vote_at   = NOW(),
              last_synced_at = NOW()
      `, [dramaId, rating]);

      await client.query(`
        INSERT INTO rating_distribution (drama_id, star, count) VALUES ($1, $2, 1)
        ON CONFLICT (drama_id, star) DO UPDATE SET count = rating_distribution.count + 1
      `, [dramaId, rating]);
    }

    await client.query(`
      INSERT INTO sync_state (key, value, updated_at) VALUES ('last_processed_block', $1, NOW())
      ON CONFLICT (key) DO UPDATE
        SET value = GREATEST(sync_state.value::BIGINT, $1::BIGINT)::TEXT, updated_at = NOW()
    `, [blockNumber.toString()]);

    await client.query("COMMIT");
    return rows.length > 0; // true = new vote inserted
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function simulateDramaRegistered(dramaId) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      UPDATE dramas SET blockchain_status = 'confirmed', updated_at = NOW()
      WHERE id = $1 AND blockchain_status = 'pending'
    `, [dramaId]);
    for (let star = 1; star <= 5; star++) {
      await client.query(`
        INSERT INTO rating_distribution (drama_id, star, count) VALUES ($1, $2, 0)
        ON CONFLICT DO NOTHING
      `, [dramaId, star]);
    }
    await client.query(`
      INSERT INTO vote_cache (drama_id) VALUES ($1) ON CONFLICT DO NOTHING
    `, [dramaId]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function simulateDramaActiveChanged(dramaId, active) {
  await pool.query(
    `UPDATE dramas SET is_active = $2, updated_at = NOW() WHERE id = $1`,
    [dramaId, active]
  );
}

// ── Admin API helpers ─────────────────────────────────────────────────────────
async function getNonce() {
  const r = await fetch(`${BASE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`);
  return r.json();
}
async function makeBearer(ts, nonce) {
  const sig = await wallet.signMessage(`Admin Auth\nTimestamp: ${ts}\nNonce: ${nonce}`);
  return `Bearer ${ts}:${nonce}:${sig}`;
}
async function adminPost(path, body) {
  const { nonce, timestamp } = await getNonce();
  const bearer = await makeBearer(timestamp, nonce);
  return fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: bearer },
    body: JSON.stringify(body),
  });
}

// ── Setup ─────────────────────────────────────────────────────────────────────
async function setup() {
  console.log("\n[Setup] 테스트 드라마 생성 (pending)");
  // Create a pending drama for DramaRegistered test
  const r = await adminPost("/api/admin/dramas", {
    title: "Phase5 Test Drama",
    ott_platform: "netflix",
  });
  const j = await r.json();
  if (r.status !== 201) { fail("드라마 생성", JSON.stringify(j)); return false; }
  createdDramaIds.push(j.id);
  console.log(`  생성된 Drama ID: ${j.id} (blockchain_status=pending)`);
  return true;
}

// ── Cleanup ───────────────────────────────────────────────────────────────────
async function cleanup() {
  if (createdDramaIds.length > 0) {
    await pool.query(`DELETE FROM dramas WHERE id = ANY($1)`, [createdDramaIds]);
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────
async function run() {
  console.log("\n" + "═".repeat(55));
  console.log("Phase 5 Test Suite");
  console.log(`Mode: ${LIVE_MODE ? "LIVE (Sepolia)" : "UNIT (DB simulation)"}`);
  console.log("═".repeat(55));

  const pending = !(await setup());
  if (pending) { process.exit(1); }

  const dramaId = createdDramaIds[0];

  // ── Test 1: DramaRegistered → blockchain_status confirmed ─────────────────
  console.log("\n[Test 1] DramaRegistered 이벤트 → blockchain_status=confirmed");
  {
    const before = await dbGet(
      `SELECT blockchain_status FROM dramas WHERE id = $1`, [dramaId]
    );
    assert(before.blockchain_status === "pending", "초기 상태 pending 확인");

    await simulateDramaRegistered(dramaId);

    const after = await dbGet(
      `SELECT blockchain_status FROM dramas WHERE id = $1`, [dramaId]
    );
    assert(after.blockchain_status === "confirmed", "DramaRegistered → confirmed");

    const dist = await dbAll(
      `SELECT star FROM rating_distribution WHERE drama_id = $1 ORDER BY star`, [dramaId]
    );
    assert(dist.length === 5, "rating_distribution 별점 1~5 초기 행 생성");
    assert(dist.map(r => Number(r.star)).join(",") === "1,2,3,4,5", "별점 1-5 모두 존재");

    const vc = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [dramaId]);
    assert(vc !== null, "vote_cache 행 생성됨");
    assert(Number(vc.rating_count) === 0, "초기 rating_count=0");
  }

  // ── Test 2: RatingSubmitted → vote_cache 갱신 ─────────────────────────────
  console.log("\n[Test 2] RatingSubmitted 이벤트 → vote_cache 갱신");
  {
    const rater = "0xaabbccddeeff0011223344556677889900112233";
    const inserted = await simulateRatingSubmitted(
      dramaId, rater, 4, "0xfake_tx_hash_001", 8000000
    );
    assert(inserted === true, "vote_votes 행 삽입 성공 (새 투표)");

    const vc = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [dramaId]);
    assert(Number(vc.rating_sum) === 4, `rating_sum=4 (got ${vc.rating_sum})`);
    assert(Number(vc.rating_count) === 1, `rating_count=1 (got ${vc.rating_count})`);
    assert(parseFloat(vc.avg_rating) === 4.0, `avg_rating=4.0 (got ${vc.avg_rating})`);
    assert(vc.last_vote_at !== null, "last_vote_at 갱신됨");

    const vv = await dbGet(
      `SELECT * FROM vote_votes WHERE drama_id = $1 AND voter_address = $2`,
      [dramaId, rater]
    );
    assert(vv !== null, "vote_votes에 행 삽입 확인");
    assert(Number(vv.rating) === 4, "rating=4 저장");
    assert(vv.transaction_hash === "0xfake_tx_hash_001", "tx_hash 저장");
  }

  // ── Test 3: rating_distribution.count 증가 ────────────────────────────────
  console.log("\n[Test 3] RatingSubmitted → rating_distribution.count 증가");
  {
    const distBefore = await dbGet(
      `SELECT count FROM rating_distribution WHERE drama_id = $1 AND star = 4`, [dramaId]
    );
    assert(Number(distBefore?.count) === 1, `star=4 count=1 (got ${distBefore?.count})`);

    // Second voter gives star 4
    const rater2 = "0x1111111111111111111111111111111111111111";
    await simulateRatingSubmitted(dramaId, rater2, 4, "0xfake_tx_002", 8000001);

    const distAfter = await dbGet(
      `SELECT count FROM rating_distribution WHERE drama_id = $1 AND star = 4`, [dramaId]
    );
    assert(Number(distAfter?.count) === 2, `star=4 count=2 (got ${distAfter?.count})`);

    // vote_cache should now be: sum=8, count=2, avg=4.0
    const vc = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [dramaId]);
    assert(Number(vc.rating_sum) === 8, `rating_sum=8 (got ${vc.rating_sum})`);
    assert(Number(vc.rating_count) === 2, `rating_count=2 (got ${vc.rating_count})`);
    assert(parseFloat(vc.avg_rating) === 4.0, `avg_rating=4.0 (got ${vc.avg_rating})`);
  }

  // ── Test 4: sync_state.last_processed_block 갱신 ─────────────────────────
  console.log("\n[Test 4] sync_state.last_processed_block 갱신");
  {
    const ss = await dbGet(
      `SELECT value FROM sync_state WHERE key = 'last_processed_block'`
    );
    assert(ss !== null, "sync_state 행 존재");
    assert(parseInt(ss.value) >= 8000001, `block >= 8000001 (got ${ss.value})`);
  }

  // ── Test 5: 동일 지갑 중복 이벤트 → vote_votes UNIQUE 위반 없이 처리 ───────
  console.log("\n[Test 5] 동일 지갑 중복 RatingSubmitted → 멱등 처리 (double-count 없음)");
  {
    const rater = "0xaabbccddeeff0011223344556677889900112233"; // same as Test 2
    const vcBefore = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [dramaId]);

    const inserted = await simulateRatingSubmitted(
      dramaId, rater, 5, "0xfake_tx_dup", 8000002
    );
    assert(inserted === false, "중복 투표 → vote_votes 삽입 안됨 (ON CONFLICT DO NOTHING)");

    const vcAfter = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [dramaId]);
    assert(
      Number(vcBefore.rating_count) === Number(vcAfter.rating_count),
      `rating_count 변화 없음 (${vcAfter.rating_count})`
    );
    assert(
      Number(vcBefore.rating_sum) === Number(vcAfter.rating_sum),
      `rating_sum 변화 없음 (${vcAfter.rating_sum})`
    );
  }

  // ── Test 6: DramaActiveChanged → is_active 동기화 ────────────────────────
  console.log("\n[Test 6] DramaActiveChanged → dramas.is_active 동기화");
  {
    const before = await dbGet(`SELECT is_active FROM dramas WHERE id = $1`, [dramaId]);
    assert(before.is_active === true, "초기 is_active=true");

    await simulateDramaActiveChanged(dramaId, false);
    const after = await dbGet(`SELECT is_active FROM dramas WHERE id = $1`, [dramaId]);
    assert(after.is_active === false, "DramaActiveChanged false → is_active=false");

    await simulateDramaActiveChanged(dramaId, true);
    const restored = await dbGet(`SELECT is_active FROM dramas WHERE id = $1`, [dramaId]);
    assert(restored.is_active === true, "DramaActiveChanged true → is_active=true 복원");
  }

  // ── Test 7: Phase 4 API가 갱신된 vote_cache를 즉시 반영 ──────────────────
  console.log("\n[Test 7] Phase 4 API → vote_cache 갱신값 즉시 반영 (사이드 이펙트)");
  {
    // drama is now confirmed + has votes → should appear in /api/dramas
    const r = await fetch(`${BASE}/api/dramas/${dramaId}`);
    const j = await r.json();
    assert(r.status === 200, "GET /api/dramas/:id → 200");
    assert(j.avg_rating === 4.0, `avg_rating=4.0 (got ${j.avg_rating})`);
    assert(j.rating_count === 2, `rating_count=2 (got ${j.rating_count})`);
    assert(j.rating_distribution["4"] === 2, `distribution star=4 count=2`);

    const rList = await fetch(`${BASE}/api/dramas`);
    const jList = await rList.json();
    const found = jList.data.find((d) => d.id === dramaId);
    assert(found !== undefined, "목록 API에도 등장");
    assert(found?.avg_rating === 4.0, `목록에서 avg_rating=4.0`);
  }

  // ── Test 8: vote_cache 초기화 — dramas에 있으나 vote_cache 없는 경우 ─────
  console.log("\n[Test 8] vote_cache 초기화 (dramas에 있으나 vote_cache 없는 경우)");
  {
    // Manually insert a drama bypassing the admin API (no vote_cache entry)
    const { rows } = await pool.query(`
      INSERT INTO dramas (title, ott_platform, blockchain_status)
      VALUES ('no-cache drama', 'other', 'confirmed')
      RETURNING id
    `);
    const noVcId = rows[0].id;
    createdDramaIds.push(noVcId);

    // Verify no vote_cache
    const before = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [noVcId]);
    assert(before === null, "vote_cache 없음 확인");

    // Run ensureVoteCaches logic (INSERT INTO vote_cache SELECT FROM dramas ON CONFLICT DO NOTHING)
    await pool.query(`
      INSERT INTO vote_cache (drama_id) SELECT id FROM dramas ON CONFLICT DO NOTHING
    `);

    const after = await dbGet(`SELECT * FROM vote_cache WHERE drama_id = $1`, [noVcId]);
    assert(after !== null, "vote_cache 행 자동 생성됨");
    assert(Number(after.rating_count) === 0, "rating_count=0");
    assert(parseFloat(after.avg_rating) === 0, "avg_rating=0.00");
  }

  // ── Test 9: 서버 시작 시 RPC_URL 미설정 → graceful skip (서버 정상 동작) ─
  console.log("\n[Test 9] RPC_URL 미설정 → 서버 크래시 없이 정상 동작");
  {
    const r = await fetch(`${BASE}/health`);
    const j = await r.json();
    assert(r.status === 200 && j.status === "ok", "서버 정상 응답 (RPC 없어도 OK)");
  }

  // ── Live mode: catch-up reconciliation ────────────────────────────────────
  if (LIVE_MODE) {
    console.log("\n[Live Test] catch-up reconciliation (RPC 연결 필요)");
    console.log("  ⚠  RPC_URL이 서버 .env에 설정된 경우에만 동작");
    console.log("  수동으로 rateDrama 트랜잭션을 제출하고 30초 내 vote_cache 갱신 확인 필요");
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(55)}`);
  console.log(`결과: ${passed} 통과 / ${failed} 실패`);

  await cleanup();
  await pool.end();
  if (failed > 0) process.exit(1);
}

run().catch(async (err) => {
  console.error("테스트 오류:", err);
  await cleanup().catch(() => {});
  await pool.end().catch(() => {});
  process.exit(1);
});
