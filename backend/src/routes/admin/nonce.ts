import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { pool } from "../../db/pool";

const router = Router();

router.get("/auth-nonce", async (req: Request, res: Response) => {
  const address = req.query.address as string;
  if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
    res.status(400).json({ error: "Valid Ethereum address required" });
    return;
  }

  const nonce = uuidv4();
  const timestamp = Math.floor(Date.now() / 1000);

  await pool.query(
    `INSERT INTO admin_nonces (nonce, address, expires_at) VALUES ($1, $2, NOW() + INTERVAL '24 hours')`,
    [nonce, address.toLowerCase()]
  );

  res.json({ nonce, timestamp });
});

export default router;
