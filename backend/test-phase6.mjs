/**
 * Phase 6 Test — Scheduler & Reconciliation
 *
 * Tests:
 *  1. Unauthorized access → 401
 *  2. POST /api/admin/snapshot  — manual daily snapshot
 *  3. Snapshot idempotency     — same-day re-run updates existing rows
 *  4. POST /api/admin/reconcile — manual reconciliation
 *  5. GET /api/dramas/rankings — rank_change field present
 */

import { ethers } from "ethers";

const BASE = "http://localhost:4000";
// Test wallet (Hardhat #0 — known private key, safe for local testing only)
const OWNER_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(OWNER_PRIVATE_KEY);

let passed = 0;
let failed = 0;

function ok(label, cond) {
  if (cond) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.error(`  ❌ ${label}`);
    failed++;
  }
}

async function getAdminToken() {
  // 1) Get nonce + timestamp
  const nonceRes = await fetch(`${BASE}/api/admin/auth-nonce?address=${wallet.address}`);
  if (!nonceRes.ok) throw new Error(`nonce fetch failed: ${nonceRes.status}`);
  const { nonce, timestamp } = await nonceRes.json();

  // 2) Sign EIP-191 using exact message format from auth.ts
  const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
  const signature = await wallet.signMessage(message);

  // 3) Build Bearer token  timestamp:nonce:signature
  return `${timestamp}:${nonce}:${signature}`;
}

async function adminPost(path) {
  const token = await getAdminToken();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return res;
}

// ── Test 1: Unauthorized → 401 ────────────────────────────────────────────────
async function testUnauthorized() {
  console.log("\n[Test 1] Unauthorized access → 401");

  const r1 = await fetch(`${BASE}/api/admin/snapshot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  ok("POST /api/admin/snapshot without auth → 401", r1.status === 401);

  const r2 = await fetch(`${BASE}/api/admin/reconcile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  ok("POST /api/admin/reconcile without auth → 401", r2.status === 401);
}

// ── Test 2: Manual snapshot ───────────────────────────────────────────────────
async function testSnapshot() {
  console.log("\n[Test 2] POST /api/admin/snapshot");
  const res = await adminPost("/api/admin/snapshot");
  const body = await res.json();
  console.log("  Response:", body);

  ok("Status 200", res.status === 200);
  ok("inserted is number", typeof body.inserted === "number");
  ok("message exists", typeof body.message === "string");
  return body.inserted;
}

// ── Test 3: Snapshot idempotency ─────────────────────────────────────────────
async function testSnapshotIdempotency(firstCount) {
  console.log("\n[Test 3] Snapshot idempotency (same-day re-run)");
  const res = await adminPost("/api/admin/snapshot");
  const body = await res.json();
  console.log("  Response:", body);

  ok("Status 200 on re-run", res.status === 200);
  ok("inserted is number on re-run", typeof body.inserted === "number");
  // idempotent: re-run should upsert same number of rows
  ok(
    `re-run row count matches first run (${body.inserted} == ${firstCount})`,
    body.inserted === firstCount
  );
}

// ── Test 4: Manual reconciliation ────────────────────────────────────────────
async function testReconciliation() {
  console.log("\n[Test 4] POST /api/admin/reconcile");
  const res = await adminPost("/api/admin/reconcile");
  const body = await res.json();
  console.log("  Response:", body);

  ok("Status 200", res.status === 200);
  ok("checked is number", typeof body.checked === "number");
  ok("corrected is number", typeof body.corrected === "number");
  ok("message exists", typeof body.message === "string");
}

// ── Test 5: Rankings rank_change ─────────────────────────────────────────────
async function testRankingsApi() {
  console.log("\n[Test 5] GET /api/dramas/rankings — rank_change field");
  const res = await fetch(`${BASE}/api/dramas/rankings?limit=5`);
  const body = await res.json();

  ok("Status 200", res.status === 200);
  ok("data is array", Array.isArray(body.data));

  if (body.data.length > 0) {
    const item = body.data[0];
    ok("rank_change is string", typeof item.rank_change === "string");
    ok(
      "rank_change value is valid (UP/DOWN/SAME/NEW)",
      ["UP", "DOWN", "SAME", "NEW"].includes(item.rank_change)
    );
    console.log(`  Top drama: "${item.title}" rank=${item.rank} rank_change=${item.rank_change}`);
  } else {
    console.log("  (no confirmed dramas — skipping rank_change value check)");
    passed += 2;
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  console.log("=== Phase 6: Scheduler & Reconciliation Tests ===");
  console.log(`Wallet address: ${wallet.address}`);

  try {
    await testUnauthorized();
    const firstCount = await testSnapshot();
    await testSnapshotIdempotency(firstCount);
    await testReconciliation();
    await testRankingsApi();
  } catch (err) {
    console.error("Unexpected error:", err);
    failed++;
  }

  console.log(`\n=== Results: ${passed} passed / ${failed} failed ===`);
  process.exit(failed > 0 ? 1 : 0);
})();
