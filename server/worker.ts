import pg from "pg";
import { setTimeout as sleep } from "node:timers/promises";
import { refresh, migrate, feeds, type Feed } from "./sync.ts";

const db = new pg.Client();
await db.connect();
await migrate(db);
await db.end();

// A missed daily check is caught up after a restart.
async function due() {
  const c = new pg.Client();
  await c.connect();
  try {
    const pending: Feed[] = [];
    for (const table of Object.keys(feeds) as Feed[]) {
      const result = (
        await c.query(`SELECT NOT EXISTS (
      SELECT 1 FROM ${feeds[table].meta} WHERE EXISTS (SELECT FROM ${table}) AND synced >=
      (date_trunc('day',now() AT TIME ZONE 'Asia/Singapore' - interval '4 hours')
       + interval '4 hours') AT TIME ZONE 'Asia/Singapore'
    ) AS due`)
      ).rows[0].due;
      if (result) pending.push(table);
    }
    return pending;
  } finally {
    await c.end();
  }
}

console.log("Worker ready. Daily check at 04:00 Asia/Singapore");
let failures = 0;
while (true) {
  try {
    await refresh(await due());
    failures = 0;
  } catch (err) {
    failures = Math.min(failures + 1, 6);
    console.error(new Date(), "Sync failed, retaining previous snapshot", err);
  }
  await sleep(60000 * 2 ** failures);
}
