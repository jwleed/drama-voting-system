/**
 * Phase 3 test runner
 * Uses a test wallet — set OWNER_ADDRESS to TEST_WALLET_ADDRESS below before running.
 * Usage:
 *   $env:OWNER_ADDRESS="0x...testWalletAddress..."; node test-phase3.mjs
 */
import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const BASE = "http://localhost:4000";

// Deterministic test wallet (not a real key — test only)
const TEST_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const wallet = new ethers.Wallet(TEST_PRIVATE_KEY);
const TEST_ADDRESS = wallet.address;

let passed = 0;
let failed = 0;

function ok(label) {
  console.log(`  ✅ ${label}`);
  passed++;
}

function fail(label, detail) {
  console.log(`  ❌ ${label}: ${detail}`);
  failed++;
}

async function getNonce(address) {
  const r = await fetch(`${BASE}/api/admin/auth-nonce?address=${address}`);
  return r.json();
}

async function makeBearer(timestamp, nonce, signerWallet) {
  const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
  const signature = await signerWallet.signMessage(message);
  return `Bearer ${timestamp}:${nonce}:${signature}`;
}

async function run() {
  console.log(`\nPhase 3 Test Suite`);
  console.log(`Test wallet: ${TEST_ADDRESS}`);
  console.log(
    `OWNER_ADDRESS env:  ${process.env.OWNER_ADDRESS || "(not set)"}`
  );

  if (
    (process.env.OWNER_ADDRESS || "").toLowerCase() !==
    TEST_ADDRESS.toLowerCase()
  ) {
    console.error(
      `\n⚠  OWNER_ADDRESS must equal ${TEST_ADDRESS} for these tests.`
    );
    console.error(
      `   Run: $env:OWNER_ADDRESS="${TEST_ADDRESS}"; node test-phase3.mjs\n`
    );
    process.exit(1);
  }

  // ── Health still works (Phase 2 side-effect check) ──────────────────────
  console.log("\n[사이드 이펙트] Phase 2 헬스체크");
  {
    const r = await fetch(`${BASE}/health`);
    const j = await r.json();
    if (r.status === 200 && j.status === "ok")
      ok("GET /health → 200 { status:'ok' }");
    else fail("GET /health", JSON.stringify(j));
  }

  // ── Test 1: 잘못된 서명 → 401 ────────────────────────────────────────────
  console.log("\n[Test 1] 잘못된 서명 → 401");
  {
    const r = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer 9999999999:fake-nonce:0xinvalidsig",
      },
      body: JSON.stringify({ title: "Test", ott_platform: "netflix" }),
    });
    if (r.status === 401) ok("잘못된 서명 → 401");
    else fail("잘못된 서명", `got ${r.status}`);
  }

  // ── Test 2: Owner 아닌 주소 서명 → 403 ───────────────────────────────────
  console.log("\n[Test 2] Owner 아닌 주소 서명 → 403");
  {
    const otherWallet = ethers.Wallet.createRandom();
    const { nonce, timestamp } = await getNonce(otherWallet.address);
    const bearer = await makeBearer(timestamp, nonce, otherWallet);

    // We need a nonce for this other wallet - but OWNER_ADDRESS is our test wallet
    // So even with a valid signature, the recovered address won't match OWNER_ADDRESS → 403
    // But wait: the nonce was issued for otherWallet.address, not for TEST_ADDRESS.
    // The nonce is valid (in DB, not used, not expired). The signature is valid for otherWallet.
    // Recovered address = otherWallet.address ≠ OWNER_ADDRESS (= TEST_ADDRESS) → 403
    const r = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: bearer,
      },
      body: JSON.stringify({ title: "Test", ott_platform: "netflix" }),
    });
    if (r.status === 403) ok("Owner 아닌 주소 서명 → 403");
    else fail("Owner 아닌 주소 서명", `got ${r.status}`);
  }

  // ── Test 3: 토큰 재사용 허용 (세션 기반 인증) ───────────────────────────
  // Phase 10에서 session-based auth로 변경: 동일 토큰 TTL 내 재사용 허용.
  // 이전 단일 사용 nonce 정책은 UX 개선을 위해 폐기됨.
  console.log("\n[Test 3] 토큰 재사용 허용 → 두 번 모두 성공 (session-based auth)");
  {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    // First use — should succeed (201)
    const r1 = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: bearer },
      body: JSON.stringify({ title: "Nonce Test Drama", ott_platform: "netflix" }),
    });
    // Second use (same token/nonce) — should also succeed within TTL
    const r2 = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: bearer },
      body: JSON.stringify({ title: "Nonce Test Drama 2", ott_platform: "wavve" }),
    });
    if (r1.status === 201 && r2.status === 201)
      ok("토큰 재사용 허용 → 두 번 모두 201 (session-based auth)");
    else
      fail("토큰 재사용", `first=${r1.status} second=${r2.status}`);
  }

  // ── Test 4: 유효한 Owner 서명 → 201 등록 성공 ────────────────────────────
  console.log("\n[Test 4] 유효한 Owner 서명 → 201 등록 성공");
  let createdId = null;
  {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const r = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: bearer },
      body: JSON.stringify({
        title: "테스트 드라마",
        ott_platform: "netflix",
      }),
    });
    const j = await r.json();
    if (r.status === 201 && j.id && j.blockchain_status === "pending") {
      ok(`유효한 Owner 서명 → 201 (id=${j.id})`);
      createdId = j.id;
    } else {
      fail("유효한 Owner 서명", `${r.status} ${JSON.stringify(j)}`);
    }
  }

  // ── Test 5: blockchain-status PATCH → DB 값 변경 확인 ────────────────────
  console.log("\n[Test 5] blockchain-status PATCH");
  let confirmedId = null;
  if (createdId) {
    // Create one drama for confirmed status test
    const { nonce: n1, timestamp: t1 } = await getNonce(TEST_ADDRESS);
    const b1 = await makeBearer(t1, n1, wallet);
    const rCreate = await fetch(`${BASE}/api/admin/dramas`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: b1 },
      body: JSON.stringify({ title: "To Be Confirmed", ott_platform: "tving" }),
    });
    const created = await rCreate.json();
    confirmedId = created.id;

    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const r = await fetch(`${BASE}/api/admin/dramas/${confirmedId}/blockchain-status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: bearer },
      body: JSON.stringify({ blockchain_status: "confirmed" }),
    });
    const j = await r.json();
    if (r.status === 200 && j.blockchain_status === "confirmed")
      ok(`blockchain-status PATCH → confirmed (id=${confirmedId})`);
    else fail("blockchain-status PATCH", `${r.status} ${JSON.stringify(j)}`);
  } else {
    fail("blockchain-status PATCH", "skipped (no drama created)");
  }

  // ── Test 6: confirmed 드라마 DELETE → 409 ────────────────────────────────
  console.log("\n[Test 6] confirmed 드라마 DELETE → 409");
  if (confirmedId) {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const r = await fetch(`${BASE}/api/admin/dramas/${confirmedId}`, {
      method: "DELETE",
      headers: { Authorization: bearer },
    });
    if (r.status === 409) ok(`confirmed 드라마 DELETE → 409`);
    else fail("confirmed DELETE", `got ${r.status}`);
  } else {
    fail("confirmed DELETE", "skipped");
  }

  // ── Test 7: pending 드라마 DELETE → 200 ──────────────────────────────────
  console.log("\n[Test 7] pending 드라마 DELETE → 200");
  if (createdId) {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const r = await fetch(`${BASE}/api/admin/dramas/${createdId}`, {
      method: "DELETE",
      headers: { Authorization: bearer },
    });
    const j = await r.json();
    if (r.status === 200 && j.deleted === true)
      ok(`pending 드라마 DELETE → 200 (id=${createdId})`);
    else fail("pending DELETE", `${r.status} ${JSON.stringify(j)}`);
  } else {
    fail("pending DELETE", "skipped");
  }

  // ── Test 8: 5MB 초과 이미지 → 400 ────────────────────────────────────────
  console.log("\n[Test 8] 5MB 초과 이미지 → 400");
  {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const big = Buffer.alloc(6 * 1024 * 1024, 0xff);
    const form = new FormData();
    form.append("file", new Blob([big], { type: "image/jpeg" }), "big.jpg");

    const r = await fetch(`${BASE}/api/admin/upload/poster`, {
      method: "POST",
      headers: { Authorization: bearer },
      body: form,
    });
    if (r.status === 400) ok("5MB 초과 이미지 → 400");
    else fail("5MB 초과", `got ${r.status}`);
  }

  // ── Test 9: 지원하지 않는 MIME 타입 → 400 ────────────────────────────────
  console.log("\n[Test 9] 지원하지 않는 MIME 타입 → 400");
  {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    const form = new FormData();
    form.append(
      "file",
      new Blob(["not an image"], { type: "text/plain" }),
      "test.txt"
    );

    const r = await fetch(`${BASE}/api/admin/upload/poster`, {
      method: "POST",
      headers: { Authorization: bearer },
      body: form,
    });
    if (r.status === 400) ok("지원하지 않는 MIME 타입 → 400");
    else fail("MIME 타입 검증", `got ${r.status}`);
  }

  // ── Test 10: IPFS 업로드 → CID 반환 ─────────────────────────────────────
  console.log("\n[Test 10] IPFS 업로드 성공 → CID 반환");
  {
    const { nonce, timestamp } = await getNonce(TEST_ADDRESS);
    const bearer = await makeBearer(timestamp, nonce, wallet);

    // Minimal valid JPEG (1×1 pixel)
    const minJpeg = Buffer.from(
      "ffd8ffe000104a46494600010100000100010000" +
        "ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912131215" +
        "1a1a1f1e1b1b1e1f262423261d1d2029292f2f21273a3b3736392f3d3d4040" +
        "4040404040404040404040404040ffc0000b080001000101011100ffc400" +
        "1f0000010501010101010100000000000000000102030405060708090a0b" +
        "ffda00080101003f009fa04d8a3d00ffd9",
      "hex"
    );

    const form = new FormData();
    form.append(
      "file",
      new Blob([minJpeg], { type: "image/jpeg" }),
      "test.jpg"
    );

    const r = await fetch(`${BASE}/api/admin/upload/poster`, {
      method: "POST",
      headers: { Authorization: bearer },
      body: form,
    });
    const j = await r.json();
    if (r.status === 200 && j.cid && j.url) {
      ok(`IPFS 업로드 성공 → CID: ${j.cid}`);
      console.log(`     URL: ${j.url}`);
    } else {
      fail("IPFS 업로드", `${r.status} ${JSON.stringify(j)}`);
    }
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(50)}`);
  console.log(`결과: ${passed} 통과 / ${failed} 실패`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("테스트 오류:", err);
  process.exit(1);
});
