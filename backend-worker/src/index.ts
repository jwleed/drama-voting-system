import { Hono } from "hono";
import { cors } from "hono/cors";
import { Env } from "./db";
import { takeDailySnapshot, runReconciliation } from "./services/scheduler";
import { pollBlockchainEvents } from "./services/listener";
import health from "./routes/health";
import dramas from "./routes/dramas";
import ott from "./routes/ott";
import nonce from "./routes/admin/nonce";
import adminDramas from "./routes/admin/dramas";
import poster from "./routes/admin/poster";
import reconcile from "./routes/admin/reconcile";

const sync = new Hono<{ Bindings: Env }>();
sync.post("/sync", async (c) => {
  try {
    await pollBlockchainEvents(c.env, true); // recentOnly — rate limit 방지
    return c.json({ ok: true });
  } catch (err) {
    console.error("sync error:", err);
    return c.json({ ok: false }, 500);
  }
});

const app = new Hono<{ Bindings: Env }>();

// CORS
app.use("*", async (c, next) => {
  const allowedOrigins = (c.env.CORS_ORIGINS || "http://localhost:3000")
    .split(",")
    .map((o) => o.trim());

  const corsMiddleware = cors({
    origin: (origin) => {
      if (!origin || allowedOrigins.includes(origin)) return origin || "*";
      return null;
    },
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  });
  return corsMiddleware(c, next);
});

// 라우트 등록
app.route("/", health);
app.route("/api/dramas", dramas);
app.route("/api/ott", ott);
app.route("/api/admin", nonce);
app.route("/api/admin", adminDramas);
app.route("/api/admin", poster);
app.route("/api/admin", reconcile);
app.route("/api", sync);

// Cloudflare Cron Triggers 핸들러
export default {
  fetch: app.fetch,

  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    switch (event.cron) {
      case "0 0 * * *":
        ctx.waitUntil(takeDailySnapshot(env).catch((e) => console.error("스냅샷 오류:", e)));
        break;
      case "0 * * * *":
        ctx.waitUntil(runReconciliation(env).catch((e) => console.error("Reconciliation 오류:", e)));
        break;
      case "*/5 * * * *":
        // recentOnly=true: 5분마다 최근 45블록만 처리 — Alchemy rate limit 방지
        ctx.waitUntil(pollBlockchainEvents(env, true).catch((e) => console.error("폴링 오류:", e)));
        break;
    }
  },
};
