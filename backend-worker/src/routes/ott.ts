import { Hono } from "hono";
import { createPool, Env } from "../db";
import { OTT_DISPLAY, rankChange } from "../lib/format";

const ott = new Hono<{ Bindings: Env }>();

ott.get("/rankings", async (c) => {
  const pool = createPool(c.env.DATABASE_URL);
  try {
    const { rows } = await pool.query(`
      WITH current_ranks AS (
        SELECT
          d.ott_platform,
          SUM(vc.rating_sum)   AS total_rating_sum,
          SUM(vc.rating_count) AS total_rating_count,
          CASE WHEN SUM(vc.rating_count) > 0
               THEN ROUND(SUM(vc.rating_sum)::NUMERIC / SUM(vc.rating_count), 2)
               ELSE 0
          END AS avg_rating,
          COUNT(d.id) AS drama_count,
          ROW_NUMBER() OVER (
            ORDER BY CASE WHEN SUM(vc.rating_count) > 0
                          THEN SUM(vc.rating_sum)::NUMERIC / SUM(vc.rating_count)
                          ELSE 0
                     END DESC
          ) AS rank
        FROM dramas d
        JOIN vote_cache vc ON d.id = vc.drama_id
        WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE
        GROUP BY d.ott_platform
      ),
      yesterday_ott AS (
        SELECT
          d.ott_platform,
          ROW_NUMBER() OVER (
            ORDER BY SUM(vch.avg_rating * vch.rating_count)
                     / NULLIF(SUM(vch.rating_count), 0) DESC
          ) AS rank
        FROM dramas d
        JOIN vote_cache_history vch ON d.id = vch.drama_id
        WHERE vch.recorded_date = CURRENT_DATE - INTERVAL '1 day' AND d.is_active = TRUE
        GROUP BY d.ott_platform
      )
      SELECT cr.ott_platform, cr.avg_rating, cr.total_rating_count,
             cr.drama_count, cr.rank, yo.rank AS yesterday_rank
      FROM current_ranks cr
      LEFT JOIN yesterday_ott yo USING (ott_platform)
      ORDER BY cr.rank
    `);

    const { rows: totalRows } = await pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(vc.rating_count), 0)::TEXT AS total
       FROM vote_cache vc
       JOIN dramas d ON d.id = vc.drama_id
       WHERE d.blockchain_status = 'confirmed' AND d.is_active = TRUE`
    );

    return c.json({
      data: rows.map((row) => ({
        ott_platform:       row.ott_platform,
        ott_display_name:   OTT_DISPLAY[row.ott_platform] ?? row.ott_platform,
        avg_rating:         parseFloat(row.avg_rating),
        total_rating_count: Number(row.total_rating_count),
        drama_count:        Number(row.drama_count),
        rank:               Number(row.rank),
        rank_change:        rankChange(Number(row.rank), row.yesterday_rank != null ? Number(row.yesterday_rank) : null),
      })),
      total_rating_count_all: Number(totalRows[0].total),
    });
  } finally {
    await pool.end();
  }
});

export default ott;
