import { Hono } from "hono";
import { createPool, Env } from "../../db";
import { requireAdmin } from "../../middleware/auth";
import { OTT_DISPLAY, posterUrl } from "../../lib/format";

const adminDramas = new Hono<{ Bindings: Env }>();

const VALID_OTT = ["netflix", "wavve", "disney_plus", "tving", "other"];

// GET /api/admin/dramas
adminDramas.get("/dramas", requireAdmin, async (c) => {
  const search = c.req.query("search") || "";
  const ott    = c.req.query("ott") || "";
  const status = c.req.query("status") || "";
  const bcStatus = c.req.query("blockchain_status") || "";
  const page   = Math.max(1, parseInt(c.req.query("page") || "1", 10));
  const pp     = Math.min(100, Math.max(1, parseInt(c.req.query("per_page") || "20", 10)));
  const offset = (page - 1) * pp;
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";

  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (bcStatus && ["pending", "confirmed", "failed"].includes(bcStatus)) {
    conditions.push(`d.blockchain_status = $${idx++}`);
    values.push(bcStatus);
  }
  if (search) { conditions.push(`d.title ILIKE $${idx++}`); values.push(`%${search}%`); }
  if (ott && VALID_OTT.includes(ott)) { conditions.push(`d.ott_platform::text = $${idx++}`); values.push(ott); }
  if (status === "active") conditions.push("d.is_active = TRUE");
  else if (status === "inactive") conditions.push("d.is_active = FALSE");

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows: cntRows } = await pool.query<{ total: string }>(
      `SELECT COUNT(*)::TEXT AS total FROM dramas d ${where}`, values
    );
    const total = Number(cntRows[0].total);

    const { rows } = await pool.query(
      `SELECT d.id, d.title, d.ott_platform, d.poster_ipfs_cid, d.is_active,
              d.blockchain_status, d.created_at,
              COALESCE(vc.avg_rating, 0.00) AS avg_rating,
              COALESCE(vc.rating_count, 0)  AS rating_count
       FROM dramas d
       LEFT JOIN vote_cache vc ON d.id = vc.drama_id
       ${where}
       ORDER BY d.id DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, pp, offset]
    );

    return c.json({
      data: rows.map((row) => ({
        id:               row.id,
        title:            row.title,
        ott_platform:     row.ott_platform,
        ott_display_name: OTT_DISPLAY[row.ott_platform] ?? row.ott_platform,
        poster_url:       posterUrl(row.poster_ipfs_cid, gateway),
        avg_rating:       parseFloat(row.avg_rating),
        rating_count:     Number(row.rating_count),
        is_active:        row.is_active,
        blockchain_status: row.blockchain_status,
        created_at:       row.created_at,
      })),
      pagination: { page, per_page: pp, total },
    });
  } finally {
    await pool.end();
  }
});

// GET /api/admin/dramas/:id
adminDramas.get("/dramas/:id", requireAdmin, async (c) => {
  const id = parseInt(c.req.param("id") ?? "", 10);
  if (isNaN(id)) return c.json({ error: "Invalid id" }, 400);
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows } = await pool.query(
      `SELECT d.id, d.title, d.ott_platform, d.poster_ipfs_cid,
              d.is_active, d.blockchain_status, d.created_at, d.updated_at,
              COALESCE(vc.avg_rating, 0.00) AS avg_rating,
              COALESCE(vc.rating_count, 0)  AS rating_count
       FROM dramas d
       LEFT JOIN vote_cache vc ON d.id = vc.drama_id
       WHERE d.id = $1`, [id]
    );
    if (rows.length === 0) return c.json({ error: "Drama not found" }, 404);
    const d = rows[0];
    return c.json({
      id: d.id, title: d.title, ott_platform: d.ott_platform,
      ott_display_name: OTT_DISPLAY[d.ott_platform] ?? d.ott_platform,
      poster_url: posterUrl(d.poster_ipfs_cid, gateway),
      poster_ipfs_cid: d.poster_ipfs_cid,
      avg_rating: parseFloat(d.avg_rating), rating_count: Number(d.rating_count),
      is_active: d.is_active, blockchain_status: d.blockchain_status,
      created_at: d.created_at, updated_at: d.updated_at,
    });
  } finally {
    await pool.end();
  }
});

// POST /api/admin/dramas
adminDramas.post("/dramas", requireAdmin, async (c) => {
  const body = await c.req.json<{ title?: string; ott_platform?: string; poster_ipfs_cid?: string | null }>();
  const { title, ott_platform, poster_ipfs_cid } = body;

  if (!title || typeof title !== "string" || title.trim().length === 0)
    return c.json({ error: "title is required" }, 400);
  if (!ott_platform || !VALID_OTT.includes(ott_platform))
    return c.json({ error: "Valid ott_platform is required" }, 400);

  const safeTitle = title.trim().slice(0, 200);
  const safeCid = poster_ipfs_cid ? String(poster_ipfs_cid).slice(0, 100) : null;

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const result = await pool.query(
      `INSERT INTO dramas (title, ott_platform, poster_ipfs_cid, blockchain_status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, title, ott_platform, poster_ipfs_cid, blockchain_status, is_active, created_at`,
      [safeTitle, ott_platform, safeCid]
    );
    const drama = result.rows[0];
    await pool.query(`INSERT INTO vote_cache (drama_id) VALUES ($1) ON CONFLICT DO NOTHING`, [drama.id]);
    return c.json(drama, 201);
  } finally {
    await pool.end();
  }
});

// PATCH /api/admin/dramas/:id/blockchain-status (must be before /:id)
adminDramas.patch("/dramas/:id/blockchain-status", requireAdmin, async (c) => {
  const id = parseInt(c.req.param("id") ?? "", 10);
  if (isNaN(id)) return c.json({ error: "Invalid id" }, 400);

  const body = await c.req.json<{ blockchain_status?: string }>();
  const { blockchain_status } = body;
  if (!["confirmed", "failed"].includes(blockchain_status ?? ""))
    return c.json({ error: "blockchain_status must be 'confirmed' or 'failed'" }, 400);

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const result = await pool.query(
      `UPDATE dramas SET blockchain_status = $1, updated_at = NOW()
       WHERE id = $2 RETURNING id, blockchain_status`,
      [blockchain_status, id]
    );
    if (result.rows.length === 0) return c.json({ error: "Drama not found" }, 404);
    return c.json(result.rows[0]);
  } finally {
    await pool.end();
  }
});

// PATCH /api/admin/dramas/:id
adminDramas.patch("/dramas/:id", requireAdmin, async (c) => {
  const id = parseInt(c.req.param("id") ?? "", 10);
  if (isNaN(id)) return c.json({ error: "Invalid id" }, 400);

  const body = await c.req.json<{ title?: string; ott_platform?: string; poster_ipfs_cid?: string | null }>();
  const { title, ott_platform, poster_ipfs_cid } = body;

  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0)
      return c.json({ error: "title must be a non-empty string" }, 400);
    setClauses.push(`title = $${idx++}`); values.push(title.trim().slice(0, 200));
  }
  if (ott_platform !== undefined) {
    if (!VALID_OTT.includes(ott_platform)) return c.json({ error: "Invalid ott_platform" }, 400);
    setClauses.push(`ott_platform = $${idx++}`); values.push(ott_platform);
  }
  if (poster_ipfs_cid !== undefined) {
    setClauses.push(`poster_ipfs_cid = $${idx++}`);
    values.push(poster_ipfs_cid ? String(poster_ipfs_cid).slice(0, 100) : null);
  }
  if (setClauses.length === 0) return c.json({ error: "No fields to update" }, 400);

  setClauses.push(`updated_at = NOW()`);
  values.push(id);

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const result = await pool.query(
      `UPDATE dramas SET ${setClauses.join(", ")} WHERE id = $${idx} RETURNING *`, values
    );
    if (result.rows.length === 0) return c.json({ error: "Drama not found" }, 404);
    return c.json(result.rows[0]);
  } finally {
    await pool.end();
  }
});

// DELETE /api/admin/dramas/:id
adminDramas.delete("/dramas/:id", requireAdmin, async (c) => {
  const id = parseInt(c.req.param("id") ?? "", 10);
  if (isNaN(id)) return c.json({ error: "Invalid id" }, 400);

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows } = await pool.query(`SELECT blockchain_status FROM dramas WHERE id = $1`, [id]);
    if (rows.length === 0) return c.json({ error: "Drama not found" }, 404);
    if (rows[0].blockchain_status === "confirmed")
      return c.json({ error: "Cannot delete confirmed drama. Use setDramaActive(id, false) instead." }, 409);
    await pool.query(`DELETE FROM dramas WHERE id = $1`, [id]);
    return c.json({ id, deleted: true });
  } finally {
    await pool.end();
  }
});

export default adminDramas;
