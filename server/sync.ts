import pg from "pg";
import { from as copyFrom } from "pg-copy-streams";
import { pipeline } from "node:stream/promises";
import { readFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { official, leaseSource, rentalSource, type Source } from "./source.ts";

export const feeds = {
  sales: { source: official, meta: "snapshot", period: "month" },
  leases: {
    source: leaseSource,
    meta: "lease_snapshot",
    period: "rent_approval_date",
  },
  rents: { source: rentalSource, meta: "rent_snapshot", period: "quarter" },
};
export type Feed = keyof typeof feeds;

export async function migrate(client: pg.Client) {
  for (const file of [
    "001_snapshot.sql",
    "002_rents.sql",
    "003_blocks.sql",
    "004_leases.sql",
  ]) {
    await client.query(
      await readFile(new URL("../migrations/" + file, import.meta.url), "utf8"),
    );
  }
  if (!(await client.query("SELECT 1 FROM blocks LIMIT 1")).rowCount) {
    await pipeline(
      createReadStream(new URL("../migrations/blocks.csv", import.meta.url)),
      client.query(
        copyFrom("COPY blocks FROM STDIN WITH (FORMAT CSV, HEADER MATCH)"),
      ),
    );
  }
}

// Use a dedicated connection. Closing it releases the session lock on every path.
export async function sync(
  source: Source = official,
  config: pg.ClientConfig = {},
  table: Feed = "sales",
) {
  const { meta, period } = feeds[table];
  const client = new pg.Client(config);
  await client.connect();
  try {
    const lock = await client.query(
      "SELECT pg_try_advisory_lock(4310027) AS acquired",
    );
    if (!lock.rows[0].acquired) return "Already syncing";
    await migrate(client);
    const previous = (
      await client.query(
        `SELECT * FROM ${meta} WHERE EXISTS (SELECT FROM ${table})`,
      )
    ).rows[0];
    const updated = await source.updated();
    if (previous && +previous.source_updated === +updated) {
      await client.query(`UPDATE ${meta} SET synced=clock_timestamp()`);
      return `Unchanged, skipped download (${previous.total} ${table} rows)`;
    }
    if (previous && updated < previous.source_updated)
      throw new Error("Source timestamp went backwards");
    console.log("Importing HDB update", table, updated.toISOString());
    const { rows, stream } = await source.csv();
    await client.query("BEGIN");
    try {
      await client.query(
        `CREATE TEMP TABLE stage (LIKE ${table} INCLUDING CONSTRAINTS) ON COMMIT DROP`,
      );
      // PostgreSQL checks exact header names, ordering, field types and constraints.
      await pipeline(
        stream,
        client.query(
          copyFrom("COPY stage FROM STDIN WITH (FORMAT CSV, HEADER MATCH)"),
        ),
      );
      const row = (
        await client.query(
          `SELECT count(*)::int AS n, min(${period}) AS first, max(${period}) AS last FROM stage`,
        )
      ).rows[0];
      if (!rows || row.n !== rows)
        throw new Error(`Expected ${rows} rows, received ${row.n}`);
      if (previous && row.last < previous.latest)
        throw new Error("Latest month went backwards");
      if (+(await source.updated()) !== +updated)
        throw new Error("Source changed during download");
      // DELETE preserves old row versions for in-flight readers.
      await client.query(`DELETE FROM ${table}`);
      await client.query(`INSERT INTO ${table} SELECT * FROM stage`);
      await client.query(`DELETE FROM ${meta}`);
      await client.query(
        `INSERT INTO ${meta}(source_updated,earliest,latest,total) VALUES ($1,$2,$3,$4)`,
        [updated, row.first, row.last, rows],
      );
      await client.query("COMMIT");
      return `Published ${rows} ${table} rows through ${row.last}`;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  } finally {
    await client.end();
  }
}

export async function refresh(tables: Feed[]) {
  const failures = [];
  for (const table of tables) {
    try {
      const result = await sync(feeds[table].source, {}, table);
      console.log(new Date(), result);
    } catch (error) {
      console.error("Failed to sync", table, error);
      failures.push(table);
    }
  }
  if (failures.length) throw Error("Failed feeds: " + failures.join(", "));
}

if (import.meta.main) await refresh(["sales", "rents", "leases"]);
