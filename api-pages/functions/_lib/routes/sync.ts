import { Hono } from "hono";
import { Env } from "../db";
import { pollBlockchainEvents } from "../services/listener";

const sync = new Hono<{ Bindings: Env }>();

// POST /api/sync — 트랜잭션 확정 직후 프론트엔드가 호출해 즉시 이벤트 반영
sync.post("/sync", async (c) => {
  try {
    await pollBlockchainEvents(c.env, true); // recentOnly — rate limit 방지
    return c.json({ ok: true });
  } catch (err) {
    console.error("sync error:", err);
    return c.json({ ok: false }, 500);
  }
});

export default sync;
