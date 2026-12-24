import type pg from "pg";
import type { Request, Response } from "express";
export function comparison(pool: pg.Pool) {
  return async (req: Request, res: Response) => {
    const type = req.query.type;
    if (typeof type !== "string" || !/^([1-5]-RM|EXEC)$/.test(type))
      return res.sendStatus(400);
    // Anchor comparisons on a complete quarter available in both series.
    const result = await pool.query(
      `
   WITH periods AS (
    SELECT to_char(d,'YYYY-"Q"Q') AS q, to_char(d,'YYYY-MM') AS start
    FROM snapshot s CROSS JOIN rent_snapshot r,
    LATERAL generate_series(date '2017-01-01', (s.latest||'-01')::date - interval '2 months',interval '3 months') d
    WHERE to_char(d,'YYYY-"Q"Q')<=r.latest
   ), salesummary AS (
    SELECT town, substring(month,1,4)||'-Q'||((right(month,2)::int+2)/3)::text AS q,
      percentile_cont(.5) WITHIN GROUP(ORDER BY resale_price) sale,
      percentile_cont(.5) WITHIN GROUP(ORDER BY resale_price*0.09290304/floor_area_sqm) psf,
      count(*)::int n
    FROM sales WHERE flat_type=$1 GROUP BY 1,2
   ), rental AS (
    SELECT CASE WHEN trim(town)='CENTRAL' THEN 'CENTRAL AREA' ELSE trim(town) END town,
    quarter AS q,CASE WHEN count(DISTINCT median_rent)=1 AND min(median_rent) ~ '^[0-9]+$'
        THEN min(median_rent)::int END rent FROM rents WHERE flat_type=$2 GROUP BY 1,2
   )
   SELECT q,town,sale,psf,n,rent FROM (salesummary FULL JOIN rental USING(q,town))
   JOIN periods USING(q) ORDER BY q,town`,
      [type === "EXEC" ? "EXECUTIVE" : type.replace("-RM", " ROOM"), type],
    );
    if (!result.rowCount) return res.status(202).json({ loading: true });
    res.json(result.rows);
  };
}
