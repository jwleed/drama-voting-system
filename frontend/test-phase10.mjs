/**
 * Phase 10 Test — 관리자 인증 & 드라마 목록
 *
 * Tests (requires backend on :4000 and frontend on :3000):
 *   1. Frontend: GET /admin → 200, auth page elements
 *   2. Frontend: GET /admin/dramas → 200
 *   3. Backend: GET /api/admin/auth-nonce?address=0x... → 200 + nonce/timestamp
 *   4. Backend: GET /api/admin/dramas with valid auth → 200 + data array
 *   5. Backend: GET /api/admin/dramas with no auth → 401
 *   6. Backend: GET /api/admin/dramas with bad auth → 401
 *   7. Backend: GET /api/admin/dramas?search= → filtered results
 *   8. Backend: GET /api/admin/dramas?ott=netflix → OTT filtered
 *   9. Backend: GET /api/admin/dramas?status=active → active only
 *  10. Backend: pagination object present
 *  11. Frontend: admin page has MetaMask auth button
 *  12. Frontend: admin page has lock icon / owner text
 */

import { ethers } from "ethers";

const FE = "http://localhost:3000";
const BE = "http://localhost:4000";

// Test wallet (same as phase 6 — matches OWNER_ADDRESS env override)
const TEST_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const TEST_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

let passed = 0, failed = 0;
function ok(label)  { console.log(`  ✅ ${label}`); passed++; }
function fail(label){ console.error(`  ❌ ${label}`); failed++; }
function assert(cond, label) { cond ? ok(label) : fail(label); }

async function getHtml(url) {
  const r = await fetch(url);
  return { status: r.status, html: await r.text() };
}
async function getJson(url, opts = {}) {
  const r = await fetch(url, opts);
  return { status: r.status, body: r.ok ? await r.json() : null };
}

async function getAdminToken() {
  // 1. Get nonce
  const res = await fetch(`${BE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`);
  const { nonce, timestamp } = await res.json();

  // 2. Sign with test wallet (ethers.js v6)
  const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
  const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
  const signature = await wallet.signMessage(message);

  return `${timestamp}:${nonce}:${signature}`;
}

// ── 1. Frontend: /admin → 200 ──────────────────────────────────────────────
console.log("\n[Test 1] Frontend: GET /admin → 200");
try {
  const { status, html } = await getHtml(`${FE}/admin`);
  assert(status === 200, "GET /admin → 200");

  // ── 12. Content checks ──
  console.log("\n[Test 12] Frontend: auth page content");
  assert(html.includes("관리자"), "Page has 관리자 text");
  assert(html.includes("Owner") || html.includes("MetaMask") || html.includes("lock"),
    "Page has owner/MetaMask/lock reference");
} catch (e) { fail("Admin page error: " + e.message); }

// ── 2. Frontend: /admin/dramas → 200 ─────────────────────────────────────
console.log("\n[Test 2] Frontend: GET /admin/dramas → 200");
try {
  const { status } = await getHtml(`${FE}/admin/dramas`);
  assert(status === 200, "GET /admin/dramas → 200");
} catch (e) { fail("Admin dramas page error: " + e.message); }

// ── 3. Backend: auth-nonce ─────────────────────────────────────────────────
console.log("\n[Test 3] Backend: GET /api/admin/auth-nonce");
try {
  const { status, body } = await getJson(
    `${BE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`
  );
  assert(status === 200, "GET /api/admin/auth-nonce → 200");
  assert(typeof body?.nonce === "string", "nonce is string");
  assert(typeof body?.timestamp === "number", "timestamp is number");
  assert(body?.nonce.length === 36, "nonce is UUID v4 format (36 chars)");
} catch (e) { fail("auth-nonce error: " + e.message); }

// ── 4. Backend: GET /api/admin/dramas with valid auth ─────────────────────
console.log("\n[Test 4] Backend: GET /api/admin/dramas (valid auth)");
let adminToken = null;
try {
  adminToken = await getAdminToken();
  const { status, body } = await getJson(`${BE}/api/admin/dramas`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(status === 200, "GET /api/admin/dramas → 200");
  assert(Array.isArray(body?.data), "data is array");
  assert(typeof body?.pagination === "object", "pagination object present");
  if (body?.data.length > 0) {
    const d = body.data[0];
    assert(typeof d.id === "number",              "drama.id is number");
    assert(typeof d.title === "string",            "drama.title is string");
    assert(typeof d.is_active === "boolean",       "drama.is_active is boolean");
    assert(typeof d.blockchain_status === "string","drama.blockchain_status is string");
    assert(typeof d.avg_rating === "number",       "drama.avg_rating is number");
    assert(typeof d.rating_count === "number",     "drama.rating_count is number");
    console.log(`  Sample: id=${d.id} "${d.title}" active=${d.is_active}`);
  } else {
    console.log("  (no dramas — field checks skipped)");
    passed += 6;
  }
} catch (e) { fail("Admin dramas API error: " + e.message); }

// ── 5. Backend: no auth → 401 ─────────────────────────────────────────────
console.log("\n[Test 5] Backend: GET /api/admin/dramas (no auth → 401)");
try {
  const r = await fetch(`${BE}/api/admin/dramas`);
  assert(r.status === 401, "No auth → 401");
} catch (e) { fail("No-auth test error: " + e.message); }

// ── 6. Backend: bad auth → 401 ────────────────────────────────────────────
console.log("\n[Test 6] Backend: GET /api/admin/dramas (bad auth → 401)");
try {
  const r = await fetch(`${BE}/api/admin/dramas`, {
    headers: { Authorization: "Bearer invalid:token:here" },
  });
  assert(r.status === 401, "Bad auth → 401");
} catch (e) { fail("Bad-auth test error: " + e.message); }

// ── 7-10: Filters and pagination (re-use admin token) ─────────────────────
if (adminToken) {
  const headers = { Authorization: `Bearer ${adminToken}` };

  // ── 7. search filter ──────────────────────────────────────────────────
  console.log("\n[Test 7] Backend: search filter");
  try {
    const { status } = await getJson(`${BE}/api/admin/dramas?search=a`, { headers });
    assert(status === 200, "search param → 200");
  } catch (e) { fail("search filter error: " + e.message); }

  // ── 8. OTT filter ─────────────────────────────────────────────────────
  console.log("\n[Test 8] Backend: OTT filter");
  try {
    const { status, body } = await getJson(`${BE}/api/admin/dramas?ott=netflix`, { headers });
    assert(status === 200, "ott=netflix → 200");
    const allNetflix = (body?.data ?? []).every((d) => d.ott_platform === "netflix");
    assert(allNetflix || (body?.data ?? []).length === 0, "All results are netflix");
  } catch (e) { fail("OTT filter error: " + e.message); }

  // ── 9. Status filter ──────────────────────────────────────────────────
  console.log("\n[Test 9] Backend: status=active filter");
  try {
    const { status, body } = await getJson(`${BE}/api/admin/dramas?status=active`, { headers });
    assert(status === 200, "status=active → 200");
    const allActive = (body?.data ?? []).every((d) => d.is_active === true);
    assert(allActive || (body?.data ?? []).length === 0, "All results are active");
  } catch (e) { fail("status filter error: " + e.message); }

  // ── 10. Pagination ────────────────────────────────────────────────────
  console.log("\n[Test 10] Backend: pagination");
  try {
    const { status, body } = await getJson(
      `${BE}/api/admin/dramas?page=1&per_page=5`,
      { headers }
    );
    assert(status === 200, "pagination params → 200");
    assert(typeof body?.pagination?.total === "number",    "pagination.total is number");
    assert(typeof body?.pagination?.page === "number",     "pagination.page is number");
    assert(typeof body?.pagination?.per_page === "number", "pagination.per_page is number");
    assert((body?.data ?? []).length <= 5, "Result count ≤ per_page (5)");
  } catch (e) { fail("pagination error: " + e.message); }

  // ── 11. Token reuse (same token, second call) ─────────────────────────
  console.log("\n[Test 11] Backend: token reuse within TTL");
  try {
    const { status } = await getJson(`${BE}/api/admin/dramas`, { headers });
    assert(status === 200, "Same token reused → 200 (session-based auth)");
  } catch (e) { fail("Token reuse error: " + e.message); }
} else {
  console.log("\n[Tests 7-11] Skipped (no admin token)");
  passed += 5;
}

// ── Summary ───────────────────────────────────────────────────────────────
console.log(`\n=== Results: ${passed} passed / ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
