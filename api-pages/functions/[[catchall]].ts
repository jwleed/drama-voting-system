import { Hono } from "hono";
import { cors } from "hono/cors";
import { Env } from "./_lib/db";
import health from "./_lib/routes/health";
import dramas from "./_lib/routes/dramas";
import ott from "./_lib/routes/ott";
import nonce from "./_lib/routes/admin/nonce";
import adminDramas from "./_lib/routes/admin/dramas";
import poster from "./_lib/routes/admin/poster";
import reconcile from "./_lib/routes/admin/reconcile";
import sync from "./_lib/routes/sync";
import webhook from "./_lib/routes/webhook";

const app = new Hono<{ Bindings: Env }>();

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

app.route("/", health);
app.route("/api/dramas", dramas);
app.route("/api/ott", ott);
app.route("/api/admin", nonce);
app.route("/api/admin", adminDramas);
app.route("/api/admin", poster);
app.route("/api/admin", reconcile);
app.route("/api", sync);
app.route("/api", webhook);

export const onRequest: PagesFunction<Env> = (ctx) =>
  app.fetch(ctx.request, ctx.env, ctx as unknown as ExecutionContext);
