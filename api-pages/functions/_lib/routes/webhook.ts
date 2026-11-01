import { Hono } from "hono";
import { Env, createPool } from "../db";
import { ethers } from "ethers";
import {
  _handleRatingSubmitted,
  _handleDramaRegistered,
  _handleDramaActiveChanged,
} from "../services/listener";

const webhook = new Hono<{ Bindings: Env }>();

const TOPIC_RATING_SUBMITTED   = "0x67900401ee5db59eafa53ccb3298fa99236c28a81889862bb4bad72c8fd93c99";
const TOPIC_DRAMA_REGISTERED   = "0xf1ff6709778b1c9d2b5bb2891bf9a629930b5b9e1e440c7714f22a28df9a052f";
const TOPIC_DRAMA_ACTIVE_CHANGED = "0x57215eaa67079d73945bcfdd8f90c1fd4e2ea44883449435131116a0df3967d3";

const IFACE = new ethers.Interface([
  "event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating)",
  "event DramaRegistered(uint256 indexed dramaId)",
  "event DramaActiveChanged(uint256 indexed dramaId, bool active)",
]);

interface AlchemyLog {
  data: string;
  topics: string[];
  transaction: { hash: string };
}

interface AlchemyPayload {
  event?: {
    data?: {
      block?: {
        number?: number;
        logs?: AlchemyLog[];
      };
    };
  };
}

async function verifySignature(signingKey: string, body: string, sig: string | undefined): Promise<boolean> {
  if (!sig) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(signingKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  const expected = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, "0")).join("");
  return expected === sig;
}

// POST /api/webhook/alchemy
webhook.post("/webhook/alchemy", async (c) => {
  const rawBody = await c.req.text();

  // 서명 검증 (ALCHEMY_WEBHOOK_SIGNING_KEY 설정 시)
  const signingKey = c.env.ALCHEMY_WEBHOOK_SIGNING_KEY;
  if (signingKey) {
    const sig = c.req.header("x-alchemy-signature");
    const valid = await verifySignature(signingKey, rawBody, sig);
    if (!valid) {
      console.warn("Alchemy webhook: invalid signature");
      return c.json({ error: "Invalid signature" }, 401);
    }
  }

  let payload: AlchemyPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const logs = payload.event?.data?.block?.logs ?? [];
  const blockNumber = payload.event?.data?.block?.number ?? 0;

  if (logs.length === 0) return c.json({ ok: true, processed: 0 });

  const pool = createPool(c.env.DATABASE_URL);
  let processed = 0;

  try {
    for (const log of logs) {
      const topic0 = log.topics[0];
      try {
        if (topic0 === TOPIC_RATING_SUBMITTED) {
          const decoded = IFACE.parseLog({ topics: log.topics, data: log.data });
          if (!decoded) continue;
          await _handleRatingSubmitted(
            pool,
            decoded.args[0] as string,
            Number(decoded.args[1]),
            Number(decoded.args[2]),
            log.transaction.hash,
            blockNumber
          );
          processed++;
        } else if (topic0 === TOPIC_DRAMA_REGISTERED) {
          const decoded = IFACE.parseLog({ topics: log.topics, data: log.data });
          if (!decoded) continue;
          await _handleDramaRegistered(pool, Number(decoded.args[0]), blockNumber);
          processed++;
        } else if (topic0 === TOPIC_DRAMA_ACTIVE_CHANGED) {
          const decoded = IFACE.parseLog({ topics: log.topics, data: log.data });
          if (!decoded) continue;
          await _handleDramaActiveChanged(pool, Number(decoded.args[0]), decoded.args[1] as boolean);
          processed++;
        }
      } catch (err) {
        console.error("webhook log 처리 오류:", err);
      }
    }
  } finally {
    await pool.end();
  }

  console.log(`✅ Alchemy webhook: ${processed}건 처리 (block #${blockNumber})`);
  return c.json({ ok: true, processed });
});

export default webhook;
