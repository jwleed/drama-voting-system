import { Hono } from "hono";
import { createPool, Env } from "../db";

const health = new Hono<{ Bindings: Env }>();

health.get("/health", async (c) => {
  const pool = createPool(c.env.DATABASE_URL);
  try {
    await pool.query("SELECT 1");
    return c.json({ status: "ok", db: "connected" });
  } catch {
    return c.json({ status: "error", db: "disconnected" }, 503);
  } finally {
    await pool.end();
  }
});

export default health;
