import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const get = async (quarter) =>
    await (await fetch(base + "/api/rents?quarter=" + quarter)).json();
  const historic = await get("2020-Q1");
  const conflict = historic.rows.find(
    (r) =>
      r.quarter === "2020-Q1" && r.type === "4-RM" && r.town === "BUKIT MERAH",
  );
  assert.equal(conflict.conflict, true);
  assert.equal(conflict.median, null);
  const reference = await get("2026-Q3");
  const four = reference.rows.filter(
    (r) => r.type === "4-RM" && r.quarter === "2026-Q3",
  );
  assert.equal(four.length, 26);
  assert.equal(four.filter((r) => r.median !== null).length, 25);
  assert.equal(four.find((r) => r.town === "QUEENSTOWN").median, 4300);
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
      isMobile: width < 500,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e));
    const el = (s) => page.locator(s);
    const choose = async (selector) =>
      width < 500 ? el(selector).tap() : el(selector).click();
    await page.goto(base);
    await el(".metrics").waitFor();
    await choose(".modes button:last-child");
    await el(".rentValue").waitFor();
    await el('[aria-label="Quarter"]').selectOption("2026-Q3");
    await el(".rentValue").filter({ hasText: "25 of 26" }).waitFor();
    assert.match(await el(".rentValue").innerText(), /\$3,000 – \$4,800/);
    assert.equal(await el(".pin.unavailable").count(), 1);
    await choose('.pin[aria-label^="Bukit Merah"]');
    await el(".rentDetail").waitFor();
    assert.match(await el(".rentValue").innerText(), /\$4,000/);
    assert.equal(await el("button.rentLine").count(), 6);
    await choose("button.rentLine:nth-of-type(3)");
    assert.match(await el(".rentValue").innerText(), /\$3,000/);
    await el('[aria-label="Quarter"]').selectOption("2026-Q2");
    await el(".rentDetail").waitFor();
    assert.equal(await el(".rentSummary .badge").innerText(), "Q2 2026");
    await choose(".back");
    await el('[aria-label="Flat type"]').selectOption("1-RM");
    await el('[aria-label="Quarter"]').selectOption("2026-Q3");
    await el(".rentValue")
      .filter({ hasText: "No published medians" })
      .waitFor();
    assert.equal(await el(".pin.unavailable").count(), 26);
    await choose(".rentFilters .reset");
    await el(".rentValue").waitFor();
    await el(".searchBox input").fill("tiong bahru");
    await choose("#place-0");
    await el(".searchPin").waitFor();
    assert.equal(await el(".searchPin").innerText(), "Tiong Bahru");
    await choose(".modes button:first-child");
    await el(".metrics").waitFor();
    assert.equal(await el(".searchPin").innerText(), "Tiong Bahru");
    assert.deepEqual(errors, []);
    console.log("Rent passed", width);
    await page.close();
  }
} finally {
  await browser.close();
}
