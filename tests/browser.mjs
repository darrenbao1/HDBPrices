// Smoke-test the running stack against its current snapshot.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const base = process.env.BASE_URL || "http://localhost:3000";
const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
page.setDefaultTimeout(10000);
const errors = [];
page.on("pageerror", (e) => errors.push(e));
const el = (s) => page.locator(s);
const click = (s) => el(s).click();
const search = page.getByRole("combobox", { name: "Search Singapore places" });
async function checkLocation(label, lat, lng, zoom) {
  await page.waitForFunction(
    ({ label, lat, lng, zoom }) => {
      const marker = document.querySelector(".searchPin");
      if (!marker || marker.textContent !== label) return false;
      const point = marker.getBoundingClientRect();
      const canvas = document.querySelector(".canvas").getBoundingClientRect();
      if (
        Math.abs(point.x + point.width / 2 - canvas.x - canvas.width / 2) > 2 ||
        Math.abs(point.y + point.height / 2 - canvas.y - canvas.height / 2) > 2
      )
        return false;
      // Check the actual OneMap tile covering the target, independently of the label.
      const n = 2 ** (zoom + 1);
      const x = Math.floor(((lng + 180) / 360) * n);
      const y = Math.floor(
        ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * n) / 2,
      );
      return !!document.querySelector(
        '.leaflet-tile-loaded[src$="/' +
          (zoom + 1) +
          "/" +
          x +
          "/" +
          y +
          '.png"]',
      );
    },
    { label, lat, lng, zoom },
  );
}
async function change(action) {
  const promise = page.waitForResponse((r) =>
    r.url().includes("/api/results?"),
  );
  await action();
  const result = await (await promise).json();
  await el(".summary [role=status]").waitFor({ state: "hidden" });
  return result;
}
try {
  await page.goto(base);
  await el(".row").first().waitFor();
  await el(".leaflet-tile-loaded").first().waitFor();
  const initial = await (await fetch(base + "/api/results")).json();
  assert.equal(await el(".pin").count(), initial.towns.length);
  assert.equal(await el(".row").count(), initial.towns.length);
  await search.fill("  tiOng   bahru ");
  assert.equal(await el("[role=option] b").first().innerText(), "Tiong Bahru");
  await search.press("Enter");
  await checkLocation("Tiong Bahru", 1.283235, 103.832544, 15);
  await search.fill("tiong bahru");
  await search.press("ArrowDown");
  await search.press("Enter");
  await checkLocation("Tiong Bahru MRT", 1.286061, 103.827244, 16);
  await search.fill("nonexistent-place-999");
  await el(".suggestions [role=status]").waitFor();
  await search.press("Escape");
  assert.equal(await search.inputValue(), "Tiong Bahru MRT");
  await click('[aria-label="Clear place search"]');
  assert.equal(await el(".searchPin").count(), 0);
  assert.equal(await search.inputValue(), "");
  const detail = await change(() => click('.pin[aria-label^="Tampines"]'));
  await el(".sale").first().waitFor();
  const median = await el(".metrics strong").first().innerText();
  await page.getByText("Max budget").click();
  const result = await change(() =>
    page.getByRole("button", { name: "$600,000", exact: true }).click(),
  );
  const t = result.towns.find((t) => t.town === "TAMPINES");
  await el(".match").waitFor();
  assert.equal(await el(".metrics strong").first().innerText(), median);
  assert.deepEqual(
    detail.towns.map((t) => t.median),
    result.towns.map((t) => t.median),
  );
  assert.equal(t.total, detail.towns.find((t) => t.town === "TAMPINES").total);
  assert.ok(
    t.matched > 0 &&
      t.matched < t.total &&
      result.recent.every((s) => s.price <= 600000),
  );
  console.log("Tampines", median, await el(".match").innerText());
  await page.getByText("Max budget").click();
  await el("input[name=amount]").fill("100");
  await change(() => click(".pop .apply"));
  await el(".list .notice").waitFor();
  await change(() => click(".reset"));
  await change(() => el('[aria-label="Flat type"]').selectOption("1 ROOM"));
  await page.getByText("Date range").click();
  const dates = el("input[type=month]");
  await dates.first().fill("2025-10");
  await dates.last().fill("2025-10");
  await change(() => click(".pop .apply"));
  await el(".warn").waitFor();
  await page.getByText("Date range").click();
  await dates.first().fill("2025-09");
  await dates.last().fill("2025-09");
  await change(() => click(".pop .apply"));
  await el(".notice").getByText("No sales match", { exact: false }).waitFor();
  await change(() => click(".reset"));
  await click('[aria-label="Zoom in"]');
  await click('[aria-label="Fit all towns"]');
  await page.setViewportSize({ width: 390, height: 844 });
  await click(".mobileFilters");
  await change(() => el('[aria-label="Flat type"]').selectOption("3 ROOM"));
  await click(".done");
  await search.fill("AMK");
  await el("[role=option]").first().click();
  await checkLocation("Ang Mo Kio", 1.37, 103.848, 14);
  assert.equal(await el('[aria-label="Flat type"]').inputValue(), "3 ROOM");
  await click('[aria-label="Fit all towns"]');
  assert.equal(await search.inputValue(), "");
  await click('.pin[aria-label^="Bedok"]');
  await el(".sale").first().waitFor();
  await click('[aria-label="Collapse results"]');
  await click('[aria-label="Expand results"]');
  await change(() => click(".back"));
  await el(".row").first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Passed desktop and mobile filters, budget, sales, empty and small samples, map and results panel.",
  );
} finally {
  await browser.close();
}
