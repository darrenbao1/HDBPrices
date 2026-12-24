import pg from "pg";
const db = new pg.Client();
await db.connect();
const result = await db.query(
  "SELECT 1 FROM snapshot s CROSS JOIN rent_snapshot r CROSS JOIN lease_snapshot l WHERE least(s.synced,r.synced,l.synced)>now()-interval '26 hours'",
);
await db.end();
if (!result.rowCount) throw new Error("Missing or stale sync");
