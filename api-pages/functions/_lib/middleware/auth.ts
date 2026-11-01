import { Context, Next } from "hono";
import { ethers } from "ethers";
import { createPool, Env } from "../db";

const MAX_CLOCK_SKEW = 23 * 3600;

export async function requireAdmin(c: Context<{ Bindings: Env }>, next: Next): Promise<Response | void> {
  const authHeader = c.req.header("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7);
  const firstColon = token.indexOf(":");
  const secondColon = token.indexOf(":", firstColon + 1);
  if (firstColon === -1 || secondColon === -1) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const timestamp = parseInt(token.slice(0, firstColon), 10);
  const nonce = token.slice(firstColon + 1, secondColon);
  const signature = token.slice(secondColon + 1);

  if (!timestamp || !nonce || !signature) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > MAX_CLOCK_SKEW) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const pool = createPool(c.env.DATABASE_URL);
  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT nonce FROM admin_nonces WHERE nonce = $1 AND used = FALSE AND expires_at > NOW()`,
      [nonce]
    );

    if (rows.length === 0) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
    let recovered: string;
    try {
      recovered = ethers.verifyMessage(message, signature).toLowerCase();
    } catch {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const ownerAddress = (c.env.OWNER_ADDRESS || "").toLowerCase();
    if (recovered !== ownerAddress) {
      return c.json({ error: "Forbidden" }, 403);
    }

    await next();
  } finally {
    client.release();
    await pool.end();
  }
}
