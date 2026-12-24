import { chromium } from "playwright";
import assert from "node:assert/strict";
const stage = Number(process.argv[2]);
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const page = await browser.newPage({ viewport: { width: 1366, height: 830 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e));
page.setDefaultTimeout(8500);
const el = (s) => page.locator(s);
const click = (s) => el(s).click();
const search = el(".searchBox input");
const get = async (s) => {
  let r = await fetch(base + s);
  assert.ok(r.ok, s);
  return r.json();
};
async function home() {
  await page.goto(base);
  await el(".metrics").waitFor();
}
try {
  if (stage === 1 || !stage) {
    await home();
    const blocks = await get("/api/results?scope=blocks");
    assert.ok(blocks.length > 2500);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForFunction(() => {
      const pins = [...document.querySelectorAll(".pin")];
      return (
        pins.length > 0 &&
        pins.every((pin) => {
          const r = pin.getBoundingClientRect();
          return (
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) ===
            pin
          );
        })
      );
    });
    await page.setViewportSize({ width: 1366, height: 830 });
    await search.fill("161046");
    await search.press("Enter");
    await el(".blockSummary").waitFor();
    await el(".sale").first().waitFor();
    assert.equal(
      await el(".sale").count(),
      (await get("/api/block/161046")).sales.length,
    );
    assert.ok((await el(".sale").count()) >= 5);
    await el(".blockPin").first().waitFor();
    await click('[aria-label="Fit all towns"]');
    await el(".pin").first().waitFor();
    await search.fill("Ang Mo Kio MRT");
    await click("#place-0");
    await el(".blockPin:not(.dot)").first().waitFor();
    await page.waitForTimeout(900);
    await el(".blockPin:not(.dot)").first().click();
    await el(".sale").first().waitFor();
    console.log("Stage 1 passed");
  }
  if (stage === 2 || !stage) {
    await home();
    await search.fill("161046");
    await click("#place-0");
    await click(".historyTabs button:last-child");
    await el(".rentals .rentLine").first().waitFor();
    assert.equal(
      await el(".rentals .rentLine").count(),
      (await get("/api/block/161046")).leases.length,
    );
    assert.match(await el(".benchmark").innerText(), /Bukit Merah/);
    await click(".modes button:last-child");
    await el('[aria-label="Flat type"]').selectOption("3-RM");
    await el(".benchmark").filter({ hasText: "3-RM" }).waitFor();
    assert.ok(
      (await get("/api/rents?scope=blocks&type=4-RM&quarter=2026-Q3")).length >
        500,
    );
    await click(".historyTabs button:first-child");
    await el(".sale").first().waitFor();
    console.log("Stage 2 passed");
  }
  if (stage === 3 || !stage) {
    await home();
    const before = await get("/api/results");
    await el('[aria-label="Maximum PSF"]').selectOption("850");
    const loaded = page.waitForResponse(
      (r) => r.url().includes("lease=85") && r.ok(),
    );
    await el('[aria-label="Remaining lease"]').selectOption("85");
    const after = await (await loaded).json();
    assert.ok(after.all.total > 0 && after.all.total < before.all.total);
    const town = await get("/api/results?psf=850&lease=85&town=TAMPINES");
    assert.ok(
      town.recent.length &&
        town.recent.every(
          (s) =>
            (s.price * 0.09290304) / s.area < 850 &&
            parseInt(s.remaining_lease) >= 85,
        ),
    );
    const groups = await get("/api/results?scope=blocks&psf=850&lease=85");
    assert.equal(
      groups.reduce((a, b) => a + b.total, 0),
      after.all.total,
    );
    await el(".metrics")
      .filter({ hasText: after.all.total.toLocaleString("en-SG") })
      .waitFor();
    console.log("Stage 3 passed");
  }
  if (stage === 4 || !stage) {
    await home();
    for (const key of ["rail", "school", "food", "park"]) {
      await click(".layerChoice." + key);
      await el(".poi." + key)
        .first()
        .waitFor();
      assert.ok((await el(".poi." + key).count()) > 15);
      await click(".layerChoice." + key);
      assert.equal(await el(".poi." + key).count(), 0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await click(".layersToggle");
    await click(".layerChoice.school");
    await click(".layersToggle");
    await search.fill("Admiralty Primary School");
    await click("#place-0");
    await el(".searchPin")
      .filter({ hasText: "Admiralty Primary School" })
      .waitFor();
    await el(".poi.school").first().waitFor();
    await page.setViewportSize({ width: 1366, height: 830 });
    console.log("Stage 4 passed");
  }
  if (stage === 5 || !stage) {
    await home();
    await search.fill("Tiong Bahru MRT");
    await click("#place-0");
    let previous = 0;
    for (const r of [500, 1000, 2000, 3000]) {
      await page
        .locator(".radii")
        .getByText(r === 500 ? "500 m" : r / 1000 + " km", { exact: true })
        .click();
      await el(".radiusRing").waitFor();
      await el(".nearRow").first().waitFor();
      const distances = await el(".nearRow small").allTextContents();
      assert.ok(distances.length > previous);
      previous = distances.length;
      assert.ok(
        distances.every(
          (x, i) =>
            parseInt(x) <= r &&
            (!i || parseInt(x) >= parseInt(distances[i - 1])),
        ),
      );
      console.log(r, previous);
    }
    await el(".nearRow").first().click();
    await click(".back");
    await click(".modes button:last-child");
    await el(".nearRow").first().waitFor();
    await el(".nearRow small")
      .first()
      .filter({ hasText: "approvals" })
      .waitFor();
    await click('[aria-label="Clear radius"]');
    assert.equal(await el(".nearRow").count(), 0);
    console.log("Stage 5 passed");
  }
  if (stage === 6 || !stage) {
    await home();
    await click(".workTabs button:nth-child(2)");
    await el(".chart").waitFor();
    assert.equal(await el(".analysisPane tbody tr").count(), 3);
    await el('[aria-label="Town 1"]').selectOption("YISHUN");
    const row = (await get("/api/compare?type=4-RM")).find(
      (r) => r.q === "2026-Q3" && r.town === "YISHUN",
    );
    const sale = await get("/api/results?from=2026-07&to=2026-09&town=YISHUN");
    const y = sale.towns.find((t) => t.town === "YISHUN");
    assert.equal(row.sale, y.median);
    assert.equal(row.n, y.total);
    assert.equal(row.rent, 3100);
    await el('[aria-label="Chart period"]').selectOption("5");
    await click(".analysisPane .historyTabs button:last-child");
    await el('[aria-label="Comparison quarter"]').fill("1");
    await el('[aria-label="Comparison flat type"]').selectOption("5-RM");
    await el(".chart").waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await el("table").waitFor();
    assert.ok(
      await el(".analysisPane").evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await page.setViewportSize({ width: 1366, height: 830 });
    console.log("Stage 6 passed");
  }
  if (stage === 7 || !stage) {
    await home();
    await click(".workTabs button:last-child");
    await el(".calculator .benchmark").waitFor();
    await el('[aria-label="Benchmark town"]').selectOption("YISHUN");
    const fields = el(".calculator input");
    assert.ok(+(await fields.nth(0).inputValue()) > 100000);
    for (const [i, v] of [800000, 3500, 25, 3.5, 20, 200, 20000].entries())
      await fields.nth(i).fill(String(v));
    assert.equal(await el(".benchmark strong").innerText(), "5.25%");
    assert.equal(
      await el(".calculator .rentLine b").first().innerText(),
      "$3,480",
    );
    await fields.nth(3).fill("0");
    await fields.nth(4).fill("2");
    assert.equal(
      await el(".calculator .rentLine b").nth(5).innerText(),
      "$600,000",
    );
    await fields.nth(4).fill("0");
    await el(".calculator .notice").waitFor();
    await click(".calculator .reset");
    await el(".benchmark").waitFor();
    await click(".workTabs button:nth-child(2)");
    await el("td").first().waitFor();
    assert.match(
      await el("tbody tr:first-child td:last-child").innerText(),
      /%/,
    );
    await home();
    await search.fill("161046");
    await click("#place-0");
    await click(".workTabs button:last-child");
    await el(".calculator input").first().waitFor();
    assert.equal(
      await el('[aria-label="Benchmark town"]').inputValue(),
      "block",
    );
    await page.setViewportSize({ width: 320, height: 640 });
    assert.ok(
      await el(".analysisPane").evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    console.log("Stage 7 passed");
  }
  // more
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
