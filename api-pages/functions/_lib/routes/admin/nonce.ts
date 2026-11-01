import { Hono } from "hono";
import { createPool, Env } from "../../db";

const nonce = new Hono<{ Bindings: Env }>();

nonce.get("/auth-nonce", async (c) => {
  const address = c.req.query("address") || "";
  if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return c.json({ error: "Valid Ethereum address required" }, 400);
  }

  const nonceVal = crypto.randomUUID();
  const timestamp = Math.floor(Date.now() / 1000);

  const pool = createPool(c.env.DATABASE_URL);
  try {
    await pool.query(
      `INSERT INTO admin_nonces (nonce, address, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
      [nonceVal, address.toLowerCase()]
    );
    return c.json({ nonce: nonceVal, timestamp });
  } finally {
    await pool.end();
  }
});

export default nonce;
