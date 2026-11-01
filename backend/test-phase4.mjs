/**
 * Phase 4 test runner
 * Inserts test data via Phase 3 admin API, then verifies all public endpoints.
 * Usage:
 *   OWNER_ADDRESS="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266" node test-phase4.mjs
 */
import { ethers } from "ethers";
import pg from "pg";

const { Pool } = pg;
const BASE = "http://localhost:4000";

// Test wallet (same as phase3 tests)
const TEST_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
const TEST_ADDRESS = wallet.address;

const pool = new Pool({
  connectionString: "postgresql://postgres:password@localhost:5432/drama_voting",
});

let passed = 0;
let failed = 0;
const createdIds = [];

function ok(label) {
  console.log(`  ✅ ${label}`);
  passed++;
}
function fail(label, detail) {
  console.log(`  ❌ ${label}: ${detail}`);
  failed++;
}
function assert(cond, label, detail = "") {
  cond ? ok(label) : fail(label, detail);
}

// ── Auth helpers ──────────────────────────────────────────────────────────────
async function getNonce() {
  const r = await fetch(
    `${BASE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`
  );
  return r.json();
}
async function makeBearer(ts, nonce) {
  const sig = await wallet.signMessage(`Admin Auth\nTimestamp: ${ts}\nNonce: ${nonce}`);
  return `Bearer ${ts}:${nonce}:${sig}`;
}
async function adminPost(path, body) {
  const { nonce, timestamp } = await getNonce();
  const bearer = await makeBearer(timestamp, nonce);
  const r = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: bearer },
    body: JSON.stringify(body),
  });
  return r;
}
async function adminPatch(path, body) {
  const { nonce, timestamp } = await getNonce();
  const bearer = await makeBearer(timestamp, nonce);
  const r = await fetch(`${BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: bearer },
    body: JSON.stringify(body),
  });
  return r;
}

// ── Setup test data ───────────────────────────────────────────────────────────
async function setup() {
  console.log("\n[Setup] 테스트 데이터 삽입");

  const dramas = [
    { title: "오징어게임 S2 (Netflix)", ott_platform: "netflix" },
    { title: "마이네임 (Netflix)",       ott_platform: "netflix" },
    { title: "나의해방일지 (Wavve)",     ott_platform: "wavve" },
    { title: "미확정 드라마 (Pending)",  ott_platform: "tving" },  // stays pending
  ];

  for (const drama of dramas) {
    const r = await adminPost("/api/admin/dramas", drama);
    const j = await r.json();
    if (r.status !== 201) { fail("Setup: 드라마 등록", JSON.stringify(j)); return false; }
    createdIds.push(j.id);
  }

  // Confirm first 3, leave last as pending
  for (let i = 0; i < 3; i++) {
    const r = await adminPatch(
      `/api/admin/dramas/${createdIds[i]}/blockchain-status`,
      { blockchain_status: "confirmed" }
    );
    if (r.status !== 200) { fail("Setup: blockchain-status 갱신", `id=${createdIds[i]}`); return false; }
  }

  // Manually set different avg_ratings so ranking order is deterministic
  await pool.query(
    `UPDATE vote_cache SET rating_sum=42, rating_count=10, avg_rating=4.20 WHERE drama_id=$1`,
    [createdIds[0]]
  );
  await pool.query(
    `UPDATE vote_cache SET rating_sum=38, rating_count=10, avg_rating=3.80 WHERE drama_id=$1`,
    [createdIds[1]]
  );
  await pool.query(
    `UPDATE vote_cache SET rating_sum=50, rating_count=10, avg_rating=5.00 WHERE drama_id=$1`,
    [createdIds[2]]
  );

  // Insert a test vote for voter testing
  const testVoter = "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef";
  await pool.query(
    `INSERT INTO vote_votes (drama_id, voter_address, rating) VALUES ($1, $2, 4)
     ON CONFLICT DO NOTHING`,
    [createdIds[0], testVoter]
  );

  console.log(`  드라마 ID: ${createdIds.join(", ")} (pending: ${createdIds[3]})`);
  return true;
}

// ── Cleanup ───────────────────────────────────────────────────────────────────
async function cleanup() {
  if (createdIds.length === 0) return;
  // Delete pending first (confirmed can't be deleted via API)
  await pool.query(
    `DELETE FROM dramas WHERE id = ANY($1)`,
    [createdIds]
  );
}

// ── Tests ─────────────────────────────────────────────────────────────────────
async function run() {
  console.log("\nPhase 4 Test Suite");
  console.log(`Test wallet: ${TEST_ADDRESS}`);

  if ((process.env.OWNER_ADDRESS || "").toLowerCase() !== TEST_ADDRESS.toLowerCase()) {
    console.error(`\n⚠  OWNER_ADDRESS must be ${TEST_ADDRESS}`);
    console.error(`   Run: OWNER_ADDRESS="${TEST_ADDRESS}" node test-phase4.mjs\n`);
    process.exit(1);
  }

  if (!(await setup())) { process.exit(1); }

  // ── Phase 3 side-effect check ───────────────────────────────────────────────
  console.log("\n[사이드 이펙트] Phase 3 admin API 정상 동작");
  {
    const r = await fetch(`${BASE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`);
    assert(r.status === 200, "GET /api/admin/auth-nonce 여전히 200");
  }

  // ── Test 1: GET /api/dramas → confirmed only ────────────────────────────────
  console.log("\n[Test 1] GET /api/dramas → blockchain_status=confirmed 드라마만 반환");
  {
    const r = await fetch(`${BASE}/api/dramas`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    const ids = j.data.map((d) => d.id);
    const confirmedPresent = createdIds.slice(0, 3).every((id) => ids.includes(id));
    const pendingAbsent = !ids.includes(createdIds[3]);
    assert(confirmedPresent, "confirmed 드라마 3개 포함");
    assert(pendingAbsent, "pending 드라마 미포함");
    assert(j.pagination && "total" in j.pagination, "pagination 포함");
    assert(j.pagination.total >= 3, `total >= 3 (got ${j.pagination.total})`);
    // vote_cache 없는 dramas의 avg_rating = 0 확인 (pending은 없지만, 초기 confirmed도 0이었다 → 이제 수동 업데이트)
    const wavve = j.data.find((d) => d.id === createdIds[2]);
    assert(wavve?.avg_rating === 5.0, `avg_rating 갱신 반영 (Wavve: ${wavve?.avg_rating})`);
  }

  // ── Test 2: GET /api/dramas?ott=netflix ────────────────────────────────────
  console.log("\n[Test 2] GET /api/dramas?ott=netflix → Netflix만 반환");
  {
    const r = await fetch(`${BASE}/api/dramas?ott=netflix`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    const nonNetflix = j.data.filter((d) => d.ott_platform !== "netflix");
    assert(nonNetflix.length === 0, `Netflix만 반환 (${j.data.length}건)`);
    assert(j.data.length >= 2, `Netflix 드라마 2건 이상`);
  }

  // ── Test 3: GET /api/dramas?voter=0x... → user_rating 포함 ────────────────
  console.log("\n[Test 3] GET /api/dramas?voter=0x... → user_rating 필드 포함");
  {
    const voter = "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef";
    const r = await fetch(`${BASE}/api/dramas?voter=${voter}`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    const hasUserRating = j.data.every((d) => "user_rating" in d);
    assert(hasUserRating, "모든 드라마에 user_rating 필드 존재");
    const voted = j.data.find((d) => d.id === createdIds[0]);
    assert(voted?.user_rating === 4, `투표한 드라마 user_rating=4 (got ${voted?.user_rating})`);
    const noVote = j.data.find((d) => d.id === createdIds[1]);
    assert(noVote?.user_rating === 0, `미투표 드라마 user_rating=0 (got ${noVote?.user_rating})`);
  }

  // ── Test 4: GET /api/dramas/rankings → avg_rating DESC ─────────────────────
  console.log("\n[Test 4] GET /api/dramas/rankings → avg_rating 내림차순");
  {
    const r = await fetch(`${BASE}/api/dramas/rankings`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    assert(Array.isArray(j.data), "data 배열");
    assert("updated_at" in j, "updated_at 포함");
    // Ranks should be ascending
    let sorted = true;
    for (let i = 1; i < j.data.length; i++) {
      if (j.data[i].avg_rating > j.data[i - 1].avg_rating) { sorted = false; break; }
    }
    assert(sorted, "avg_rating 내림차순 정렬");
    // First should be Wavve (avg=5.0)
    const topId = j.data[0]?.drama_id;
    assert(topId === createdIds[2], `1위 = Wavve (id=${createdIds[2]}, got ${topId})`);
  }

  // ── Test 5: "rankings"가 :id로 파싱되지 않는지 확인 ───────────────────────
  console.log("\n[Test 5] /api/dramas/rankings → :id로 파싱되지 않음");
  {
    const r = await fetch(`${BASE}/api/dramas/rankings`);
    const j = await r.json();
    // If "rankings" was parsed as :id, it would 404 or return { error: "Drama not found" }
    assert(!j.error, `"rankings" 문자열이 :id로 파싱되지 않음 (got: ${j.error ?? "none"})`);
    assert(Array.isArray(j.data), "rankings 응답에 data 배열 존재");
  }

  // ── Test 6: GET /api/dramas/:id → rating_distribution 포함 ────────────────
  console.log("\n[Test 6] GET /api/dramas/:id → rating_distribution 포함");
  {
    const r = await fetch(`${BASE}/api/dramas/${createdIds[0]}`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    assert(j.id === createdIds[0], "id 일치");
    assert(typeof j.rating_distribution === "object", "rating_distribution 객체");
    assert(
      ["1","2","3","4","5"].every((k) => k in j.rating_distribution),
      "별점 1~5 키 모두 존재"
    );
    assert(j.recent_voters !== undefined, "recent_voters 배열 존재");
    assert("rank" in j, "rank 포함");
    assert("rank_change" in j, "rank_change 포함");
    assert(j.etherscan_url?.includes("sepolia.etherscan.io"), "etherscan_url 포함");
    assert(j.contract_address !== undefined, "contract_address 포함");
    assert(j.ott_display_name !== undefined, "ott_display_name 포함");
  }

  // ── Test 7: 존재하지 않는 ID → 404 ────────────────────────────────────────
  console.log("\n[Test 7] GET /api/dramas/99999 → 404");
  {
    const r = await fetch(`${BASE}/api/dramas/99999`);
    const j = await r.json();
    assert(r.status === 404, `404 반환 (got ${r.status})`);
    assert(j.error === "Drama not found", "에러 메시지 확인");
  }

  // ── Test 8: GET /api/ott/rankings ─────────────────────────────────────────
  console.log("\n[Test 8] GET /api/ott/rankings → OTT별 평균 별점·참여자 수·순위");
  {
    const r = await fetch(`${BASE}/api/ott/rankings`);
    const j = await r.json();
    assert(r.status === 200, "200 OK");
    assert(Array.isArray(j.data), "data 배열");
    assert("total_rating_count_all" in j, "total_rating_count_all 포함");
    const netflix = j.data.find((d) => d.ott_platform === "netflix");
    const wavve = j.data.find((d) => d.ott_platform === "wavve");
    assert(netflix !== undefined, "netflix OTT 존재");
    assert(wavve !== undefined, "wavve OTT 존재");
    assert(typeof netflix?.avg_rating === "number", "avg_rating 숫자형");
    assert(typeof netflix?.total_rating_count === "number", "total_rating_count 숫자형");
    assert(typeof netflix?.drama_count === "number", "drama_count 숫자형");
    assert(netflix?.ott_display_name === "Netflix", "ott_display_name=Netflix");
    // Wavve has avg=5.0, Netflix top avg = 4.2 → Wavve should rank 1
    assert(wavve?.rank === 1, `Wavve rank=1 (avg=5.0, got rank=${wavve?.rank})`);
  }

  // ── Test 9: 페이지네이션 ──────────────────────────────────────────────────
  console.log("\n[Test 9] 페이지네이션 → page=2, per_page=1");
  {
    const r1 = await fetch(`${BASE}/api/dramas?page=1&per_page=1`);
    const j1 = await r1.json();
    const r2 = await fetch(`${BASE}/api/dramas?page=2&per_page=1`);
    const j2 = await r2.json();
    assert(r1.status === 200 && r2.status === 200, "page=1,2 모두 200");
    assert(j1.data.length === 1 && j2.data.length === 1, "각 페이지 1건 반환");
    assert(j1.data[0].id !== j2.data[0].id, "page1과 page2 드라마 ID 다름");
    assert(j1.pagination.page === 1, "page=1 확인");
    assert(j2.pagination.page === 2, "page=2 확인");
    assert(j1.pagination.per_page === 1, "per_page=1 확인");
    assert(j1.pagination.total >= 3, `total >= 3 (got ${j1.pagination.total})`);
  }

  // ── vote_cache 사이드 이펙트: avg_rating=0 드라마 처리 ────────────────────
  console.log("\n[사이드 이펙트] vote_cache 없는 드라마 avg_rating=0");
  {
    // Insert a new confirmed drama without updating vote_cache ratings
    const r = await adminPost("/api/admin/dramas", {
      title: "avg=0 Test",
      ott_platform: "other",
    });
    const j = await r.json();
    const newId = j.id;
    createdIds.push(newId);
    await (await fetch(`${BASE}/api/admin/dramas/${newId}/blockchain-status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: await makeBearer(
          ...(await getNonce().then((n) => [n.timestamp, n.nonce]))
        ),
      },
      body: JSON.stringify({ blockchain_status: "confirmed" }),
    }));
    const dr = await fetch(`${BASE}/api/dramas/${newId}`);
    const dj = await dr.json();
    assert(dr.status === 200, "avg=0 드라마 200 반환");
    assert(dj.avg_rating === 0, `avg_rating=0 (got ${dj.avg_rating})`);
    assert(dj.rating_count === 0, `rating_count=0 (got ${dj.rating_count})`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(50)}`);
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
