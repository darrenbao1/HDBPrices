import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { type AddressInfo } from "node:net";
import pg from "pg";
import { createApp } from "./web.ts";
import { migrate } from "./sync.ts";

test("HTTP filters preserve medians and link quarterly benchmarks, approvals and block history", async () => {
  const db = new pg.Client();
  await db.connect();
  const schema = "api_test_" + process.pid + "_" + Date.now();
  await db.query("CREATE SCHEMA " + schema);
  const pool = new pg.Pool({ options: "-c search_path=" + schema });
  const server = createApp(pool).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const query = async (path: string) => {
      const r = await fetch(base + "/api/" + path);
      assert.equal(r.status, 200, path);
      return r.json();
    };
    await db.query("SET search_path TO " + schema);
    await migrate(db);
    assert.equal((await fetch(base + "/api/results")).status, 202);
    await db.query(`
 INSERT INTO sales SELECT '2025-03','BUKIT MERAH','4 ROOM','46','SENG POH RD','01 TO 03',100,'Improved',2000,term,price
 FROM (VALUES ('74 years',500000),('70 years',700000),('60 years',900000)) a(term,price);
 INSERT INTO snapshot(source_updated,earliest,latest,total) VALUES(now(),'2025-03','2025-03',3);
 INSERT INTO leases VALUES ('2025-03','BUKIT MERAH','46','SENG POH RD','4-ROOM',3200);
 INSERT INTO lease_snapshot(source_updated,earliest,latest,total) VALUES(now(),'2025-03','2025-03',1);
 INSERT INTO rents VALUES ('2025-Q1','BUKIT MERAH','4-RM','3500');
 INSERT INTO rent_snapshot(source_updated,earliest,latest,total) VALUES(now(),'2025-Q1','2025-Q1',1);`);
    const result = await query("results?town=BUKIT%20MERAH&budget=500000");
    assert.equal(result.all.median, 700000);
    assert.equal(result.all.total, 3);
    assert.equal(result.all.matched, 1);
    assert.equal(result.recent.length, 1);
    assert.equal((await query("results?psf=650")).all.total, 1);
    assert.equal((await query("results?lease=70")).all.total, 2);
    const [block] = await query("results?scope=blocks&budget=500000");
    assert.equal(block.postal, "161046");
    assert.equal(block.matched, 1);
    assert.equal(block.median, 700000);
    assert.equal(
      (await query("address?q=161046"))[0].street_name,
      "SENG POH RD",
    );
    const detail = await query("block/161046");
    assert.equal(detail.sales.length, 3);
    assert.equal(detail.leases[0].price, 3200);
    assert.equal(
      (await query("rents?scope=blocks&type=4-RM&quarter=2025-Q1"))[0].median,
      3200,
    );
    const [comparison] = await query("compare?type=4-RM");
    assert.equal(comparison.sale, 700000);
    assert.equal(comparison.rent, 3500);
    assert.equal(comparison.q, "2025-Q1");
    for (const path of [
      "results?lease=-1",
      "results?psf=oops",
      "compare?type=foo",
      "rents?quarter=2025-Q5",
    ])
      assert.equal((await fetch(base + "/api/" + path)).status, 400);
  } finally {
    server.close();
    await pool.end();
    await db.query("DROP SCHEMA " + schema + " CASCADE");
    await db.end();
  }
});
