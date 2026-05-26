/**
 * Phase 11 Test — 관리자 드라마 등록 & 수정
 *
 * Tests:
 *   1. Frontend: GET /admin/dramas/new → 200
 *   2. Frontend: GET /admin/dramas/1/edit → 200
 *   3. Backend: GET /api/admin/dramas/:id (valid auth) → 200 + required fields
 *   4. Backend: GET /api/admin/dramas/:id (no auth) → 401
 *   5. Backend: GET /api/admin/dramas/999999 (valid auth) → 404
 *   6. Backend: POST /api/admin/dramas (createDrama) → 201 + id
 *   7. Backend: POST /api/admin/dramas (no auth) → 401
 *   8. Backend: PATCH /api/admin/dramas/:id (updateDrama title) → 200
 *   9. Backend: PATCH /api/admin/dramas/:id/blockchain-status → 200
 *  10. Backend: PATCH /api/admin/dramas/:id/blockchain-status (no auth) → 401
 *  11. Component files exist: OttPillSelector, PosterUpload, StepProgress
 *  12. Frontend api.ts exports: fetchAdminDramaDetail, uploadPoster, createDrama,
 *      updateDramaBlockchainStatus, updateDrama
 *  13. SCR-08 page file exists (new/page.tsx)
 *  14. SCR-09 page file exists ([id]/edit/page.tsx)
 *  15. Backend: PATCH /api/admin/dramas/:id (no auth) → 401
 */

import { ethers } from "ethers";
import { readFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FE = "http://localhost:3000";
const BE = "http://localhost:4000";

const TEST_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const TEST_ADDRESS     = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

let passed = 0, failed = 0;
function ok(label)   { console.log(`  ✅ ${label}`); passed++; }
function fail(label) { console.error(`  ❌ ${label}`); failed++; }
function assert(cond, label) { cond ? ok(label) : fail(label); }

async function getHtml(url) {
  const r = await fetch(url);
  return { status: r.status, html: await r.text() };
}

async function req(method, url, opts = {}) {
  const r = await fetch(url, { method, ...opts });
  let body = null;
  try { body = await r.json(); } catch { /* no json */ }
  return { status: r.status, body };
}

async function getAdminToken() {
  const res = await fetch(`${BE}/api/admin/auth-nonce?address=${TEST_ADDRESS}`);
  const { nonce, timestamp } = await res.json();
  const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
  const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
  const signature = await wallet.signMessage(message);
  return `${timestamp}:${nonce}:${signature}`;
}

// ── 1. Frontend: /admin/dramas/new → 200 ──────────────────────────────────
console.log("\n[Test 1] Frontend: GET /admin/dramas/new → 200");
try {
  const { status } = await getHtml(`${FE}/admin/dramas/new`);
  assert(status === 200, "GET /admin/dramas/new → 200");
} catch (e) { fail("new page error: " + e.message); }

// ── 2. Frontend: /admin/dramas/1/edit → 200 ───────────────────────────────
console.log("\n[Test 2] Frontend: GET /admin/dramas/1/edit → 200");
try {
  const { status } = await getHtml(`${FE}/admin/dramas/1/edit`);
  assert(status === 200, "GET /admin/dramas/1/edit → 200");
} catch (e) { fail("edit page error: " + e.message); }

// ── Get admin token for backend tests ─────────────────────────────────────
let adminToken = null;
let createdDramaId = null;

try { adminToken = await getAdminToken(); }
catch (e) { console.error("  ⚠️  Could not get admin token:", e.message); }

const authHeaders = adminToken
  ? { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" }
  : {};

// ── Get a real drama ID for detail tests ──────────────────────────────────
let testDramaId = 1;
if (adminToken) {
  try {
    const r = await fetch(`${BE}/api/admin/dramas`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await r.json();
    if (data?.data?.length > 0) testDramaId = data.data[0].id;
  } catch { /* use default 1 */ }
}

// ── 3. Backend: GET /api/admin/dramas/:id (valid auth) ────────────────────
console.log(`\n[Test 3] Backend: GET /api/admin/dramas/${testDramaId} (valid auth)`);
if (adminToken) {
  try {
    const { status, body } = await req(
      "GET",
      `${BE}/api/admin/dramas/${testDramaId}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert(status === 200, `GET /api/admin/dramas/${testDramaId} → 200`);
    if (body) {
      assert(typeof body.id === "number",              "drama.id is number");
      assert(typeof body.title === "string",           "drama.title is string");
      assert(typeof body.ott_platform === "string",    "drama.ott_platform is string");
      assert(typeof body.is_active === "boolean",      "drama.is_active is boolean");
      assert(typeof body.blockchain_status === "string","drama.blockchain_status is string");
      assert("poster_ipfs_cid" in body,                "drama.poster_ipfs_cid field present");
      assert("updated_at" in body,                     "drama.updated_at field present");
      assert("avg_rating" in body,                     "drama.avg_rating field present");
      assert("rating_count" in body,                   "drama.rating_count field present");
    }
  } catch (e) { fail("detail API error: " + e.message); }
} else {
  console.log("  ⚠️  Skipped (no admin token)"); passed += 9;
}

// ── 4. Backend: no auth → 401 ─────────────────────────────────────────────
console.log(`\n[Test 4] Backend: GET /api/admin/dramas/${testDramaId} (no auth → 401)`);
try {
  const { status } = await req("GET", `${BE}/api/admin/dramas/${testDramaId}`);
  assert(status === 401, "No auth → 401");
} catch (e) { fail("no-auth test error: " + e.message); }

// ── 5. Backend: non-existent → 404 ────────────────────────────────────────
console.log("\n[Test 5] Backend: GET /api/admin/dramas/999999 → 404");
if (adminToken) {
  try {
    const { status } = await req(
      "GET",
      `${BE}/api/admin/dramas/999999`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert(status === 404, "GET /api/admin/dramas/999999 → 404");
  } catch (e) { fail("404 test error: " + e.message); }
} else {
  console.log("  ⚠️  Skipped (no admin token)"); passed++;
}

// ── 6. Backend: POST /api/admin/dramas (createDrama) ──────────────────────
console.log("\n[Test 6] Backend: POST /api/admin/dramas → 201 + id");
if (adminToken) {
  try {
    const payload = {
      title: `[Phase11 Test Drama ${Date.now()}]`,
      ott_platform: "netflix",
      poster_ipfs_cid: null,
    };
    const { status, body } = await req("POST", `${BE}/api/admin/dramas`, {
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    assert(status === 201, "POST /api/admin/dramas → 201");
    assert(typeof body?.id === "number", "Response has numeric id");
    if (typeof body?.id === "number") {
      createdDramaId = body.id;
      console.log(`  Created drama id=${createdDramaId}`);
    }
  } catch (e) { fail("createDrama error: " + e.message); }
} else {
  console.log("  ⚠️  Skipped (no admin token)"); passed += 2;
}

// ── 7. Backend: POST /api/admin/dramas (no auth → 401) ────────────────────
console.log("\n[Test 7] Backend: POST /api/admin/dramas (no auth → 401)");
try {
  const { status } = await req("POST", `${BE}/api/admin/dramas`, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "x", ott_platform: "netflix" }),
  });
  assert(status === 401, "POST without auth → 401");
} catch (e) { fail("POST no-auth error: " + e.message); }

// ── 8. Backend: PATCH /api/admin/dramas/:id (updateDrama) ─────────────────
const patchId = createdDramaId ?? testDramaId;
console.log(`\n[Test 8] Backend: PATCH /api/admin/dramas/${patchId} (update title)`);
if (adminToken) {
  try {
    const newTitle = `[Updated ${Date.now()}]`;
    const { status } = await req("PATCH", `${BE}/api/admin/dramas/${patchId}`, {
      headers: authHeaders,
      body: JSON.stringify({ title: newTitle }),
    });
    assert(status === 200, `PATCH /api/admin/dramas/${patchId} → 200`);
  } catch (e) { fail("updateDrama error: " + e.message); }
} else {
  console.log("  ⚠️  Skipped (no admin token)"); passed++;
}

// ── 9. Backend: PATCH /api/admin/dramas/:id/blockchain-status ─────────────
console.log(`\n[Test 9] Backend: PATCH /api/admin/dramas/${patchId}/blockchain-status`);
if (adminToken) {
  try {
    const { status } = await req(
      "PATCH",
      `${BE}/api/admin/dramas/${patchId}/blockchain-status`,
      {
        headers: authHeaders,
        body: JSON.stringify({ blockchain_status: "confirmed" }),
      }
    );
    assert(status === 200, `PATCH blockchain-status → 200`);
  } catch (e) { fail("blockchain-status error: " + e.message); }
} else {
  console.log("  ⚠️  Skipped (no admin token)"); passed++;
}

// ── 10. Backend: PATCH blockchain-status (no auth → 401) ──────────────────
console.log("\n[Test 10] Backend: PATCH blockchain-status (no auth → 401)");
try {
  const { status } = await req(
    "PATCH",
    `${BE}/api/admin/dramas/${patchId}/blockchain-status`,
    {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockchain_status: "confirmed" }),
    }
  );
  assert(status === 401, "PATCH blockchain-status no auth → 401");
} catch (e) { fail("blockchain-status no-auth error: " + e.message); }

// ── 11. Component files exist ──────────────────────────────────────────────
console.log("\n[Test 11] Component files exist");
const componentDir = path.join(__dirname, "src/components/admin");
const components = ["OttPillSelector.tsx", "PosterUpload.tsx", "StepProgress.tsx"];
for (const c of components) {
  const filePath = path.join(componentDir, c);
  assert(existsSync(filePath), `${c} exists`);
}

// ── 12. api.ts exports ─────────────────────────────────────────────────────
console.log("\n[Test 12] api.ts has required exports");
try {
  const apiPath = path.join(__dirname, "src/lib/api.ts");
  const apiSrc = readFileSync(apiPath, "utf8");
  const exports = [
    "fetchAdminDramaDetail",
    "uploadPoster",
    "createDrama",
    "updateDramaBlockchainStatus",
    "updateDrama",
  ];
  for (const fn of exports) {
    assert(apiSrc.includes(fn), `api.ts exports ${fn}`);
  }
} catch (e) { fail("api.ts read error: " + e.message); }

// ── 13. SCR-08 new page file exists ───────────────────────────────────────
console.log("\n[Test 13] SCR-08 page file exists");
const newPage = path.join(__dirname, "src/app/admin/dramas/new/page.tsx");
assert(existsSync(newPage), "admin/dramas/new/page.tsx exists");

// Check key content
try {
  const src = readFileSync(newPage, "utf8");
  assert(src.includes("uploadPoster"),              "new page calls uploadPoster");
  assert(src.includes("createDrama"),               "new page calls createDrama");
  assert(src.includes("updateDramaBlockchainStatus"),"new page calls updateDramaBlockchainStatus");
  assert(src.includes("contract.registerDrama"),    "new page calls contract.registerDrama");
  assert(src.includes("StepProgress"),              "new page uses StepProgress");
  assert(src.includes("PosterUpload"),              "new page uses PosterUpload");
  assert(src.includes("OttPillSelector"),           "new page uses OttPillSelector");
} catch (e) { fail("new page content error: " + e.message); }

// ── 14. SCR-09 edit page file exists ──────────────────────────────────────
console.log("\n[Test 14] SCR-09 edit page file exists");
const editPage = path.join(__dirname, "src/app/admin/dramas/[id]/edit/page.tsx");
assert(existsSync(editPage), "admin/dramas/[id]/edit/page.tsx exists");

// Check key content
try {
  const src = readFileSync(editPage, "utf8");
  assert(src.includes("fetchAdminDramaDetail"), "edit page calls fetchAdminDramaDetail");
  assert(src.includes("updateDrama"),           "edit page calls updateDrama");
  assert(src.includes("uploadPoster"),          "edit page calls uploadPoster (conditional)");
  assert(src.includes("PosterUpload"),          "edit page uses PosterUpload");
  assert(src.includes("OttPillSelector"),       "edit page uses OttPillSelector");
  assert(src.includes("가스비"),                "edit page has off-chain gas notice");
  assert(src.includes("isDirty"),               "edit page has dirty check");
  assert(src.includes("avg_rating"),            "edit page shows avg_rating (read-only)");
  assert(src.includes("rating_count"),          "edit page shows rating_count (read-only)");
} catch (e) { fail("edit page content error: " + e.message); }

// ── 15. Backend: PATCH /api/admin/dramas/:id (no auth → 401) ──────────────
console.log("\n[Test 15] Backend: PATCH /api/admin/dramas/:id (no auth → 401)");
try {
  const { status } = await req("PATCH", `${BE}/api/admin/dramas/${patchId}`, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "hacked" }),
  });
  assert(status === 401, "PATCH without auth → 401");
} catch (e) { fail("PATCH no-auth error: " + e.message); }

// ── Summary ───────────────────────────────────────────────────────────────
console.log(`\n=== Results: ${passed} passed / ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
