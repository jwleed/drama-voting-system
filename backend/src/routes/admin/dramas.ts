import { Router, Request, Response } from "express";
import { requireAdmin } from "../../middleware/auth";
import { pool } from "../../db/pool";
import { OTT_DISPLAY, posterUrl } from "../../lib/format";

const router = Router();

const VALID_OTT = ["netflix", "wavve", "disney_plus", "tving", "other"];

// GET /api/admin/dramas — all dramas (including inactive/pending), requires admin auth
router.get("/dramas", requireAdmin, async (req: Request, res: Response) => {
  const search = (req.query.search as string) || "";
  const ott = (req.query.ott as string) || "";
  const status = (req.query.status as string) || ""; // "active" | "inactive" | "" (all)
  const page = Math.max(1, parseInt((req.query.page as string) || "1", 10));
  const pp = Math.min(100, Math.max(1, parseInt((req.query.per_page as string) || "20", 10)));
  const offset = (page - 1) * pp;

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  // blockchain_status filter (admin can see all, or filter by status)
  const bcStatus = (req.query.blockchain_status as string) || "";
  if (bcStatus && ["pending", "confirmed", "failed"].includes(bcStatus)) {
    conditions.push(`d.blockchain_status = $${idx++}`);
    values.push(bcStatus);
  }

  if (search) {
    conditions.push(`d.title ILIKE $${idx++}`);
    values.push(`%${search}%`);
  }
  if (ott && VALID_OTT.includes(ott)) {
    conditions.push(`d.ott_platform::text = $${idx++}`);
    values.push(ott);
  }
  if (status === "active") {
    conditions.push("d.is_active = TRUE");
  } else if (status === "inactive") {
    conditions.push("d.is_active = FALSE");
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows: cntRows } = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::TEXT AS total FROM dramas d ${where}`,
    values
  );
  const total = Number(cntRows[0].total);

  const { rows } = await pool.query(
    `SELECT
       d.id, d.title, d.ott_platform, d.poster_ipfs_cid,
       d.is_active, d.blockchain_status, d.created_at,
       COALESCE(vc.avg_rating, 0.00)  AS avg_rating,
       COALESCE(vc.rating_count, 0)   AS rating_count
     FROM dramas d
     LEFT JOIN vote_cache vc ON d.id = vc.drama_id
     ${where}
     ORDER BY d.id DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...values, pp, offset]
  );

  res.json({
    data: rows.map((row) => ({
      id:               row.id,
      title:            row.title,
      ott_platform:     row.ott_platform,
      ott_display_name: OTT_DISPLAY[row.ott_platform] ?? row.ott_platform,
      poster_url:       posterUrl(row.poster_ipfs_cid),
      avg_rating:       parseFloat(row.avg_rating),
      rating_count:     Number(row.rating_count),
      is_active:        row.is_active,
      blockchain_status: row.blockchain_status,
      created_at:       row.created_at,
    })),
    pagination: { page, per_page: pp, total },
  });
});

// GET /api/admin/dramas/:id — single drama detail (all statuses, for edit form)
router.get("/dramas/:id", requireAdmin, async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { rows } = await pool.query(
    `SELECT
       d.id, d.title, d.ott_platform, d.poster_ipfs_cid,
       d.is_active, d.blockchain_status,
       d.created_at, d.updated_at,
       COALESCE(vc.avg_rating, 0.00) AS avg_rating,
       COALESCE(vc.rating_count, 0)  AS rating_count
     FROM dramas d
     LEFT JOIN vote_cache vc ON d.id = vc.drama_id
     WHERE d.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    res.status(404).json({ error: "Drama not found" });
    return;
  }

  const d = rows[0];
  res.json({
    id:               d.id,
    title:            d.title,
    ott_platform:     d.ott_platform,
    ott_display_name: OTT_DISPLAY[d.ott_platform] ?? d.ott_platform,
    poster_url:       posterUrl(d.poster_ipfs_cid),
    poster_ipfs_cid:  d.poster_ipfs_cid,
    avg_rating:       parseFloat(d.avg_rating),
    rating_count:     Number(d.rating_count),
    is_active:        d.is_active,
    blockchain_status: d.blockchain_status,
    created_at:       d.created_at,
    updated_at:       d.updated_at,
  });
});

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
