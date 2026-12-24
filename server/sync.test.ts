import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import pg from "pg";
import { sync } from "./sync.ts";

test("snapshot import, overlap, repeat, rollback and replacement", async () => {
  const client = new pg.Client();
  await client.connect();
  const schema = "test_" + Date.now();
  await client.query("CREATE SCHEMA " + schema);
  const config = { options: "-c search_path=" + schema };
  try {
    await client.query("SET search_path TO " + schema);
    const header =
      "month,town,flat_type,block,street_name,storey_range,floor_area_sqm,flat_model,lease_commence_date,remaining_lease,resale_price";
    const record =
      "2025-01,BEDOK,4 ROOM,1,TEST ST,01 TO 03,94,Improved,1980,54 years,600000";
    let body = [header, record, record].join("\n");
    let downloads = 0;
    let timestamp = 1;
    const source = {
      updated: async () => new Date(timestamp * 1000),
      csv: async () => {
        downloads++;
        return { rows: 2, stream: Readable.from([body]) };
      },
    };
    const read = async () =>
      (
        await client.query(
          "SELECT *, (SELECT json_agg(sales) FROM sales) AS data FROM snapshot",
        )
      ).rows[0];
    await sync(source, config);
    assert.equal((await read()).data.length, 2);
    assert.match(await sync(source, config), /Unchanged/);
    assert.equal(downloads, 1);
    const previous = await read();
    assert.equal(previous.data.length, 2);
    timestamp++;
    const original = body;
    for (const invalid of [
      header + "\n" + record,
      original.replace("month", "date"),
      original.replace("BEDOK", ""),
      original.replace("600000", "-2"),
    ]) {
      body = invalid;
      await assert.rejects(sync(source, config));
      assert.deepEqual(await read(), previous);
    }
    body = original.replaceAll("600000", "620000");
    await client.query("SELECT pg_advisory_lock(4310027)");
    assert.match(await sync(source, config), /Already/);
    await client.query("SELECT pg_advisory_unlock(4310027)");
    // Force a failure after deleting live rows to exercise rollback.
    await client.query(
      "ALTER TABLE snapshot ADD CONSTRAINT test_limit CHECK(source_updated < to_timestamp(2))",
    );
    await assert.rejects(sync(source, config));
    assert.deepEqual(await read(), previous);
    await client.query("ALTER TABLE snapshot DROP CONSTRAINT test_limit");
    await sync(source, config);
    assert.deepEqual(
      (await read()).data.map((s: { resale_price: number }) => s.resale_price),
      [620000, 620000],
    );
    const sales = await read();
    body =
      "quarter,town,flat_type,median_rent\n2026-Q3,BEDOK,4-RM,3400\n2026-Q3,BEDOK,1-RM,na";
    await sync(source, config, "rents");
    assert.match(await sync(source, config, "rents"), /Unchanged/);
    timestamp++;
    body = body.replace("3400", "-100");
    await assert.rejects(sync(source, config, "rents"));
    assert.deepEqual(
      (await client.query("SELECT median_rent FROM rents ORDER BY flat_type"))
        .rows,
      [{ median_rent: "na" }, { median_rent: "3400" }],
    );
    assert.deepEqual(await read(), sales);
    body =
      "rent_approval_date,town,block,street_name,flat_type,monthly_rent\n2025-03,BEDOK,1,TEST ST,4-ROOM,3200\n2025-03,BEDOK,1,TEST ST,3-ROOM,2800";
    await sync(source, config, "leases");
    assert.match(await sync(source, config, "leases"), /Unchanged/);
    timestamp++;
    body = body.replace("3200", "0");
    await assert.rejects(sync(source, config, "leases"));
    assert.deepEqual(
      (
        await client.query(
          "SELECT monthly_rent FROM leases ORDER BY monthly_rent",
        )
      ).rows,
      [{ monthly_rent: 2800 }, { monthly_rent: 3200 }],
    );
  } finally {
    await client.query("DROP SCHEMA " + schema + " CASCADE");
    await client.end();
  }
});
