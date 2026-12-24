import { comparison } from "./comparison.ts";
import express from "express";
import pg from "pg";
import { types, type Stats } from "../src/types.ts";

export function createApp(pool: pg.Pool) {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    express.static("dist", {
      setHeaders(res, path) {
        if (/(sw\.js|index\.html|\.webmanifest)$/.test(path))
          res.set("Cache-Control", "no-cache");
      },
    }),
  );
  app.get("/api/compare", comparison(pool));
  app.get("/health", async (_, res) => {
    await pool.query("SELECT 1");
    res.sendStatus(200);
  });

  const month = /^20\d\d-(0[1-9]|1[0-2])$/;
  app.get("/api/address", async (req, res) => {
    const q = req.query.q;
    if (typeof q !== "string" || q.length < 2 || q.length > 80)
      return res.json([]);
    const result = await pool.query(
      `SELECT * FROM blocks WHERE starts_with(postal,$1) OR strpos(block||' '||street_name,upper($1))>0
 ORDER BY (postal=$1) DESC,starts_with(block||' '||street_name,upper($1)) DESC, length(street_name),postal LIMIT 6`,
      [q],
    );
    res.json(result.rows);
  });
  app.get("/api/block/:postal", async (req, res) => {
    const result = await pool.query(
      `SELECT month,town,flat_type,storey_range,remaining_lease,
 floor_area_sqm::float area, resale_price::float price FROM sales JOIN blocks USING(block,street_name)
 WHERE postal=$1 ORDER BY month DESC,flat_type,storey_range,resale_price`,
      [req.params.postal],
    );
    const rental = await pool.query(
      `SELECT rent_approval_date AS month,town,flat_type,monthly_rent price
FROM leases JOIN blocks USING(block,street_name) WHERE postal=$1 ORDER BY rent_approval_date DESC,flat_type,monthly_rent`,
      [req.params.postal],
    );
    const meta = await pool.query("SELECT latest,synced FROM lease_snapshot");
    res.json({
      sales: result.rows,
      leases: rental.rows,
      leaseMeta: meta.rows[0],
    });
  });
  app.get("/api/rents", async (req, res) => {
    const { quarter } = req.query;
    if (
      quarter !== undefined &&
      (typeof quarter !== "string" || !/^20\d\d-Q[1-4]$/.test(quarter))
    ) {
      return res.status(400).json({ error: "Invalid quarter" });
    }
    res.set("Cache-Control", "no-store");
    try {
      // One statement gives metadata, breakdown and history the same snapshot.
      // Do not guess which value is correct where historical rows disagree.
      const result = await pool.query(
        `
      WITH periods AS (SELECT DISTINCT quarter FROM rents),
      recent AS (SELECT quarter FROM periods
        WHERE quarter<=coalesce($1,(SELECT latest FROM rent_snapshot))
        ORDER BY quarter DESC LIMIT 8),
      medians AS (
        SELECT quarter,CASE WHEN trim(town)='CENTRAL' THEN 'CENTRAL AREA' ELSE trim(town) END AS town,
          flat_type AS type,
          CASE WHEN count(DISTINCT median_rent)=1 AND min(median_rent) ~ '^[0-9]+$'
            THEN min(median_rent)::int END AS median,
          count(DISTINCT median_rent)>1 AS conflict
        FROM rents JOIN recent USING(quarter)
        GROUP BY 1,2,3
      )
      SELECT latest,synced,coalesce($1,latest) AS quarter,
        ARRAY(SELECT quarter FROM periods ORDER BY quarter DESC) AS quarters,
        (SELECT json_agg(m ORDER BY quarter DESC,town,type) FROM medians m) AS rows
      FROM rent_snapshot`,
        [quarter ?? null],
      );
      const data = result.rows[0];
      if (!data) return res.status(202).json({ loading: true });
      if (!data.quarters.includes(data.quarter))
        return res.status(404).json({ error: "No data for quarter" });
      if (req.query.scope === "blocks") {
        const type = req.query.type;
        if (typeof type !== "string" || !/^([1-5]-RM|EXEC)$/.test(type))
          return res.sendStatus(400);
        const q = data.quarter;
        const date = (n: number) =>
          q.slice(0, 4) +
          "-" +
          String((Number(q.at(-1)) - 1) * 3 + n).padStart(2, "0");
        const rows = await pool.query(
          `SELECT postal,block,street_name,lat,lng,count(*)::int total,count(*)::int matched,
        percentile_cont(.5) WITHIN GROUP(ORDER BY monthly_rent) median
        FROM leases JOIN blocks USING(block,street_name)
        WHERE flat_type=$1 AND rent_approval_date BETWEEN $2 AND $3
        GROUP BY postal,block,street_name,lat,lng ORDER BY postal`,
          [
            type === "EXEC" ? "EXECUTIVE" : type.replace("RM", "ROOM"),
            date(1),
            date(3),
          ],
        );
        return res.json(rows.rows);
      }
      res.json(data);
    } catch (e) {
      if ((e as pg.DatabaseError).code === "42P01")
        return res.status(202).json({ loading: true });
      throw e;
    }
  });
  app.get("/api/results", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const {
      type = "4 ROOM",
      budget,
      psf,
      lease,
      town,
      from,
      to,
      months = "12",
    } = req.query;
    if (
      typeof type !== "string" ||
      (type !== "all" && !types.includes(type)) ||
      [psf, lease].some(
        (n) =>
          n !== undefined &&
          (typeof n !== "string" || !/^[1-9]\d{0,3}$/.test(n)),
      ) ||
      (budget !== undefined &&
        (typeof budget !== "string" || !/^[1-9]\d{0,7}$/.test(budget))) ||
      (town !== undefined && (typeof town !== "string" || town.length > 60)) ||
      typeof months !== "string" ||
      !["3", "6", "12", "24", "all"].includes(months) ||
      ((from !== undefined || to !== undefined) &&
        (typeof from !== "string" ||
          typeof to !== "string" ||
          !month.test(from) ||
          !month.test(to) ||
          from > to))
    ) {
      return res.status(400).json({ error: "Invalid filter" });
    }
    const db = await pool.connect();
    try {
      await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const meta = (
        await db.query(
          `SELECT earliest,latest,synced,
      to_char((latest||'-01')::date - ($1::int-1)*interval '1 month','YYYY-MM') AS start
      FROM snapshot`,
          [months === "all" ? 1 : months],
        )
      ).rows[0];
      if (!meta) return res.status(202).json({ loading: true });
      const start = from ?? (months === "all" ? meta.earliest : meta.start);
      const end = to ?? meta.latest;
      const where =
        "month BETWEEN $1 AND $2 AND ($3::text IS NULL OR flat_type=$3) AND ($5::numeric IS NULL OR resale_price*0.09290304 < $5*floor_area_sqm) AND ($6::int IS NULL OR split_part(remaining_lease,' ',1)::int >= $6)";
      const values = [
        start,
        end,
        type === "all" ? null : type,
        budget ?? null,
        psf ?? null,
        lease ?? null,
      ];
      if (req.query.scope === "blocks") {
        const blocks = await db.query(
          `
      SELECT postal,block,street_name,lat,lng,count(*)::int total,
        count(*) FILTER(WHERE $4::numeric IS NULL OR resale_price<=$4)::int matched,
        percentile_cont(.5) WITHIN GROUP (ORDER BY resale_price) median
      FROM sales JOIN blocks USING(block,street_name) WHERE ${where}
      GROUP BY postal,block,street_name,lat,lng ORDER BY postal`,
          values,
        );
        return res.json(blocks.rows);
      }
      // Budget affects the numerator and recent sales only, never the medians.
      const result = await db.query<Stats & { month: string | null }>(
        `
      SELECT town,month,count(*)::int AS total,
        count(*) FILTER(WHERE $4::numeric IS NULL OR resale_price<=$4)::int AS matched,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY resale_price) AS median,percentile_cont(.5) WITHIN GROUP(ORDER BY resale_price*0.09290304/floor_area_sqm) AS psf
      FROM sales WHERE ${where}
      GROUP BY GROUPING SETS ((), (town), (town,month))
      ORDER BY town,month`,
        values,
      );
      const summaries = result.rows.filter((r) => !r.month);
      const all = summaries.find((r) => !r.town);
      const towns = summaries.filter((r) => r.town);
      for (const row of towns)
        row.trend = result.rows
          .filter((r) => r.town === row.town && r.month)
          .map((r) => r.median);
      const recent = town
        ? (
            await db.query(
              `
      SELECT month,block,street_name,storey_range,flat_type,remaining_lease,
        floor_area_sqm::float AS area,resale_price::float AS price
      FROM sales WHERE ${where} AND ($4::numeric IS NULL OR resale_price<=$4) AND town=$7
      ORDER BY month DESC,street_name,block,storey_range,resale_price LIMIT 30`,
              [...values, town],
            )
          ).rows
        : [];
      res.json({
        latest: meta.latest,
        earliest: meta.earliest,
        synced: meta.synced,
        from: start,
        to: end,
        all,
        towns,
        recent,
      });
    } catch (e) {
      if ((e as pg.DatabaseError).code === "42P01")
        return res.status(202).json({ loading: true });
      throw e;
    } finally {
      try {
        await db.query("ROLLBACK");
      } finally {
        db.release();
      }
    }
  });
  app.use(
    (
      error: pg.DatabaseError,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (error.code === "42P01")
        return res.status(202).json({ loading: true });
      console.error(error);
      res.status(500).json({ error: "Query failed" });
    },
  );
  return app;
}
if (import.meta.main) {
  const pool = new pg.Pool({
    max: 10,
    statement_timeout: 15000,
    connectionTimeoutMillis: 5000,
  });
  pool.on("error", console.error);
  createApp(pool).listen(3000, "0.0.0.0", () =>
    console.log("HDB Resale Explorer listening on port 3000"),
  );
}
