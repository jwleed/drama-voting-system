import { Router, Request, Response } from "express";
import { requireAdmin } from "../../middleware/auth";
import { pool } from "../../db/pool";

const router = Router();

const VALID_OTT = ["netflix", "wavve", "disney_plus", "tving", "other"];

// POST /api/admin/dramas
router.post("/dramas", requireAdmin, async (req: Request, res: Response) => {
  const { title, ott_platform, poster_ipfs_cid } = req.body;

  if (!title || typeof title !== "string" || title.trim().length === 0) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  if (!ott_platform || !VALID_OTT.includes(ott_platform)) {
    res.status(400).json({ error: "Valid ott_platform is required" });
    return;
  }

  const safeTitle = title.trim().slice(0, 200);
  const safeCid = poster_ipfs_cid
    ? String(poster_ipfs_cid).slice(0, 100)
    : null;

  const result = await pool.query(
    `INSERT INTO dramas (title, ott_platform, poster_ipfs_cid, blockchain_status)
     VALUES ($1, $2, $3, 'pending')
     RETURNING id, title, ott_platform, poster_ipfs_cid, blockchain_status, is_active, created_at`,
    [safeTitle, ott_platform, safeCid]
  );

  const drama = result.rows[0];

  await pool.query(
    `INSERT INTO vote_cache (drama_id) VALUES ($1) ON CONFLICT DO NOTHING`,
    [drama.id]
  );

  res.status(201).json(drama);
});

// PATCH /api/admin/dramas/:id/blockchain-status  (must be before /:id)
router.patch(
  "/dramas/:id/blockchain-status",
  requireAdmin,
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const { blockchain_status } = req.body;
    if (!["confirmed", "failed"].includes(blockchain_status)) {
      res
        .status(400)
        .json({ error: "blockchain_status must be 'confirmed' or 'failed'" });
      return;
    }

    const result = await pool.query(
      `UPDATE dramas SET blockchain_status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, blockchain_status`,
      [blockchain_status, id]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Drama not found" });
      return;
    }

    res.json(result.rows[0]);
  }
);

// PATCH /api/admin/dramas/:id
router.patch(
  "/dramas/:id",
  requireAdmin,
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const { title, ott_platform, poster_ipfs_cid } = req.body;
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (title !== undefined) {
      if (typeof title !== "string" || title.trim().length === 0) {
        res.status(400).json({ error: "title must be a non-empty string" });
        return;
      }
      setClauses.push(`title = $${idx++}`);
      values.push(title.trim().slice(0, 200));
    }
    if (ott_platform !== undefined) {
      if (!VALID_OTT.includes(ott_platform)) {
        res.status(400).json({ error: "Invalid ott_platform" });
        return;
      }
      setClauses.push(`ott_platform = $${idx++}`);
      values.push(ott_platform);
    }
    if (poster_ipfs_cid !== undefined) {
      setClauses.push(`poster_ipfs_cid = $${idx++}`);
      values.push(poster_ipfs_cid ? String(poster_ipfs_cid).slice(0, 100) : null);
    }

    if (setClauses.length === 0) {
      res.status(400).json({ error: "No fields to update" });
      return;
    }

    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE dramas SET ${setClauses.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: "Drama not found" });
      return;
    }

    res.json(result.rows[0]);
  }
);

// DELETE /api/admin/dramas/:id
router.delete(
  "/dramas/:id",
  requireAdmin,
  async (req: Request, res: Response) => {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const { rows } = await pool.query(
      `SELECT blockchain_status FROM dramas WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      res.status(404).json({ error: "Drama not found" });
      return;
    }

    if (rows[0].blockchain_status === "confirmed") {
      res.status(409).json({
        error:
          "Cannot delete confirmed drama. Use setDramaActive(id, false) instead.",
      });
      return;
    }

    await pool.query(`DELETE FROM dramas WHERE id = $1`, [id]);

    res.json({ id, deleted: true });
  }
);

export default router;
