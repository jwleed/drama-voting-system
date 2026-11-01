import { Request, Response, NextFunction } from "express";
import { ethers } from "ethers";
import { pool } from "../db/pool";

const OWNER_ADDRESS = (process.env.OWNER_ADDRESS || "").toLowerCase();
const MAX_CLOCK_SKEW = 23 * 3600; // 23 hours — matches frontend TOKEN_TTL_MS

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = authHeader.slice(7);
  const firstColon = token.indexOf(":");
  const secondColon = token.indexOf(":", firstColon + 1);
  if (firstColon === -1 || secondColon === -1) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const timestamp = parseInt(token.slice(0, firstColon), 10);
  const nonce = token.slice(firstColon + 1, secondColon);
  const signature = token.slice(secondColon + 1);

  if (!timestamp || !nonce || !signature) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > MAX_CLOCK_SKEW) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT nonce FROM admin_nonces
       WHERE nonce = $1 AND used = FALSE AND expires_at > NOW()`,
      [nonce]
    );

    if (rows.length === 0) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
    let recovered: string;
    try {
      recovered = ethers.verifyMessage(message, signature).toLowerCase();
    } catch {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    if (recovered !== OWNER_ADDRESS) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    // Token is reusable within TTL (session-based auth). Mark as used only
    // when the nonce has expired or signOut is called explicitly.
    next();
  } finally {
    client.release();
  }
}
