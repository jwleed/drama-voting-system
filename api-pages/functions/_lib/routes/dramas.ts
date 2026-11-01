import { Hono } from "hono";
import { createPool, Env } from "../db";
import { OTT_DISPLAY, posterUrl, rankChange } from "../lib/format";

const dramas = new Hono<{ Bindings: Env }>();

// GET /api/dramas/rankings (must be before /:id)
dramas.get("/rankings", async (c) => {
  const limitRaw = parseInt(c.req.query("limit") || "10", 10);
  const limit = isNaN(limitRaw) ? 10 : Math.min(Math.max(1, limitRaw), 100);
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows } = await pool.query(`
      WITH ranked AS (
        SELECT
          d.id AS drama_id, d.title, d.ott_platform, d.poster_ipfs_cid,
          COALESCE(vc.avg_rating,   0.00) AS avg_rating,
          COALESCE(vc.rating_count, 0)    AS rating_count,
          COALESCE(vc.last_synced_at, NOW()) AS last_synced_at,
          ROW_NUMBER() OVER (
            ORDER BY COALESCE(vc.avg_rating,   0) DESC,
                     COALESCE(vc.rating_count, 0) DESC,
                     d.created_at DESC
          ) AS rank
        FROM dramas d
        LEFT JOIN vote_cache vc ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
      )
      SELECT r.*, vch.rank_position AS yesterday_rank
      FROM ranked r
      LEFT JOIN vote_cache_history vch
        ON r.drama_id = vch.drama_id
       AND vch.recorded_date = CURRENT_DATE - INTERVAL '1 day'
      ORDER BY r.rank
      LIMIT $1
    `, [limit]);

    return c.json({
      data: rows.map((row) => ({
        rank:             Number(row.rank),
        drama_id:         Number(row.drama_id),
        title:            row.title,
        ott_platform:     row.ott_platform,
        ott_display_name: OTT_DISPLAY[row.ott_platform] ?? row.ott_platform,
        poster_url:       posterUrl(row.poster_ipfs_cid, gateway),
        avg_rating:       parseFloat(row.avg_rating),
        rating_count:     Number(row.rating_count),
        rank_change:      rankChange(Number(row.rank), row.yesterday_rank != null ? Number(row.yesterday_rank) : null),
      })),
      updated_at: rows[0]?.last_synced_at ?? new Date(),
    });
  } finally {
    await pool.end();
  }
});

// GET /api/dramas (list)
dramas.get("/", async (c) => {
  const ott    = c.req.query("ott") || null;
  const sort   = c.req.query("sort") || "popular";
  const page   = Math.max(1, parseInt(c.req.query("page") || "1", 10));
  const pp     = Math.min(100, Math.max(1, parseInt(c.req.query("per_page") || "20", 10)));
  const voter  = (c.req.query("voter") || "").toLowerCase() || null;
  const offset = (page - 1) * pp;
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";
  const orderClause = sort === "recent" ? "r.created_at DESC" : "r.rank ASC";

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows: cntRows } = await pool.query<{ total: string }>(
      `SELECT COUNT(*)::TEXT AS total FROM dramas d
       WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
         AND ($1::text IS NULL OR d.ott_platform::text = $1)`,
      [ott]
    );
    const total = Number(cntRows[0].total);

    const { rows } = await pool.query(`
      WITH all_ranked AS (
        SELECT
          d.id, d.title, d.ott_platform, d.poster_ipfs_cid, d.is_active, d.created_at,
          COALESCE(vc.avg_rating,   0.00) AS avg_rating,
          COALESCE(vc.rating_count, 0)    AS rating_count,
          ROW_NUMBER() OVER (
            ORDER BY COALESCE(vc.avg_rating,   0) DESC,
                     COALESCE(vc.rating_count, 0) DESC,
                     d.created_at DESC
          ) AS rank
        FROM dramas d
        LEFT JOIN vote_cache vc ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
          AND ($1::text IS NULL OR d.ott_platform::text = $1)
      ),
      yesterday_ranks AS (
        SELECT drama_id, rank_position FROM vote_cache_history
        WHERE recorded_date = CURRENT_DATE - INTERVAL '1 day'
      )
      SELECT r.*, yr.rank_position AS yesterday_rank, COALESCE(vv.rating, 0) AS user_rating
      FROM all_ranked r
      LEFT JOIN yesterday_ranks yr ON r.id = yr.drama_id
      LEFT JOIN vote_votes vv ON r.id = vv.drama_id AND LOWER(vv.voter_address) = $4
      ORDER BY ${orderClause}
      LIMIT $2 OFFSET $3
    `, [ott, pp, offset, voter]);

    return c.json({
      data: rows.map((row) => {
        const item: Record<string, unknown> = {
          id:               row.id,
          title:            row.title,
          ott_platform:     row.ott_platform,
          ott_display_name: OTT_DISPLAY[row.ott_platform] ?? row.ott_platform,
          poster_url:       posterUrl(row.poster_ipfs_cid, gateway),
          avg_rating:       parseFloat(row.avg_rating),
          rating_count:     Number(row.rating_count),
          rank:             Number(row.rank),
          rank_change:      rankChange(Number(row.rank), row.yesterday_rank != null ? Number(row.yesterday_rank) : null),
          is_active:        row.is_active,
        };
        if (voter !== null) item.user_rating = row.user_rating != null ? Number(row.user_rating) : 0;
        return item;
      }),
      pagination: { page, per_page: pp, total },
    });
  } finally {
    await pool.end();
  }
});

// GET /api/dramas/:id (detail)
dramas.get("/:id", async (c) => {
  const id = parseInt(c.req.param("id"), 10);
  if (isNaN(id)) return c.json({ error: "Drama not found" }, 404);
  const gateway = c.env.PINATA_GATEWAY || "https://gateway.pinata.cloud/ipfs";
  const contractAddress = c.env.CONTRACT_ADDRESS || "";
  const voter = (c.req.query("voter") || "").toLowerCase() || null;

  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows: dramaRows } = await pool.query(`
      SELECT d.id, d.title, d.ott_platform, d.poster_ipfs_cid, d.is_active,
             d.blockchain_status, d.created_at, d.updated_at,
             COALESCE(vc.avg_rating,   0.00) AS avg_rating,
             COALESCE(vc.rating_count, 0)    AS rating_count
      FROM dramas d
      LEFT JOIN vote_cache vc ON d.id = vc.drama_id
      WHERE d.id = $1 AND d.blockchain_status = 'confirmed' AND d.is_active = TRUE
    `, [id]);

    if (dramaRows.length === 0) return c.json({ error: "Drama not found" }, 404);
    const drama = dramaRows[0];

    const { rows: rankRows } = await pool.query<{ rank: string }>(`
      WITH ranked AS (
        SELECT vc.drama_id,
          ROW_NUMBER() OVER (
            ORDER BY COALESCE(vc.avg_rating,   0) DESC,
                     COALESCE(vc.rating_count, 0) DESC,
                     d.created_at DESC
          ) AS rank
        FROM vote_cache vc
        JOIN dramas d ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
      )
      SELECT rank FROM ranked WHERE drama_id = $1
    `, [id]);
    const currentRank = rankRows[0] ? Number(rankRows[0].rank) : null;

    const { rows: ydRows } = await pool.query<{ rank_position: string }>(
      `SELECT rank_position FROM vote_cache_history
       WHERE drama_id = $1 AND recorded_date = CURRENT_DATE - INTERVAL '1 day'`, [id]
    );
    const yesterdayRank = ydRows[0] ? Number(ydRows[0].rank_position) : null;

    const { rows: distRows } = await pool.query<{ star: string; count: string }>(
      `SELECT star, count FROM rating_distribution WHERE drama_id = $1 ORDER BY star`, [id]
    );
    const distribution: Record<string, number> = {};
    for (let i = 1; i <= 10; i++) distribution[(i / 2).toFixed(1)] = 0;
    for (const row of distRows) distribution[parseFloat(String(row.star)).toFixed(1)] = Number(row.count);

    const { rows: voterRows } = await pool.query<{ voter_address: string; rating: string }>(
      `SELECT voter_address, rating FROM vote_votes WHERE drama_id = $1 ORDER BY voted_at DESC LIMIT 10`, [id]
    );

    // voter 파라미터가 있으면 해당 주소의 평가 여부 조회
    let userRating = 0;
    if (voter) {
      const { rows: myRows } = await pool.query<{ rating: string }>(
        `SELECT rating FROM vote_votes WHERE drama_id = $1 AND LOWER(voter_address) = $2`,
        [id, voter]
      );
      userRating = myRows[0] ? Number(myRows[0].rating) : 0;
    }

    return c.json({
      id:               drama.id,
      title:            drama.title,
      ott_platform:     drama.ott_platform,
      ott_display_name: OTT_DISPLAY[drama.ott_platform] ?? drama.ott_platform,
      poster_url:       posterUrl(drama.poster_ipfs_cid, gateway),
      poster_ipfs_cid:  drama.poster_ipfs_cid,
      avg_rating:       parseFloat(drama.avg_rating),
      rating_count:     Number(drama.rating_count),
      rating_distribution: distribution,
      rank:             currentRank,
      rank_change:      rankChange(currentRank ?? 1, yesterdayRank),
      is_active:        drama.is_active,
      recent_voters:    voterRows.map((r) => ({ address: r.voter_address, rating: Number(r.rating) })),
      contract_address: contractAddress,
      etherscan_url:    `https://sepolia.etherscan.io/address/${contractAddress}#events`,
      user_rating:      userRating,
    });
  } finally {
    await pool.end();
  }
});

export default dramas;
