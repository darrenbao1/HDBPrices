import { chromium } from "playwright";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import express from "express";

const app = express();
const worker = await readFile("dist/sw.js", "utf8");
let update = false;
app.get("/sw.js", (_, res) =>
  res
    .type("js")
    .send(
      update
        ? worker.replace(/const revision="[^"]+"/, 'const revision="next"')
        : worker,
    ),
);
app.use(express.static("dist"));
app.get("/health", (_, res) => res.sendStatus(200));
let median = 650000;
app.get("/api/results", (_, res) => {
  const row = {
    median,
    total: 15,
    matched: 15,
    psf: 650,
    trend: [620000, median],
  };
  res.json({
    latest: "2025-03",
    earliest: "2025-01",
    synced: "2025-04-01T00:00:00Z",
    from: "2024-04",
    to: "2025-03",
    all: row,
    towns: [{ ...row, town: "BEDOK" }],
    recent: [],
  });
});
app.get("/api/rents", (_, res) =>
  res.json({
    latest: "2025-Q1",
    synced: "2025-04-01T00:00:00Z",
    quarter: "2025-Q1",
    quarters: ["2025-Q1"],
    rows: [
      {
        quarter: "2025-Q1",
        town: "BEDOK",
        median: 3200,
        type: "4-RM",
        conflict: false,
      },
    ],
  }),
);
app.get("/api/address", (_, res) => res.json([]));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const context = await chromium.launchPersistentContext("", {
  channel: process.env.BROWSER_CHANNEL || "chrome",
  colorScheme: "light",
});
try {
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.route("https://www.onemap.gov.sg/**", (route) => route.abort());
  await page.goto(base);
  const find = (s) => page.locator(s);
  const price = (value) =>
    find(".metrics strong").first().filter({ hasText: value }).waitFor();
  await price("$650,000");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const manifest = await (await fetch(base + "/manifest.webmanifest")).json();
  assert.equal(manifest.display, "standalone");
  for (const icon of [
    ...manifest.icons,
    { src: "/apple-touch-icon.png", sizes: "180x180" },
  ]) {
    const png = Buffer.from(await (await fetch(base + icon.src)).arrayBuffer());
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), icon.sizes);
  }
  const cdp = await context.newCDPSession(page);
  const { installabilityErrors: issues } = await cdp.send(
    "Page.getInstallabilityErrors",
  );
  assert.deepEqual(issues, []);
  await find(".about").click();
  await find(".installCard").waitFor();
  await find(".close").click();
  const dark = () =>
    page.evaluate(() => document.documentElement.classList.contains("dark"));
  assert.equal(await dark(), false);
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await find('img.leaflet-tile[src*="/Night/"]')
    .first()
    .waitFor({ state: "attached" });
  assert.match(
    await find('img.leaflet-tile[src*="/Night/"]').first().getAttribute("src"),
    /\/Night\/\d+\//,
  );
  assert.equal(await dark(), true);
  await page.reload();
  await price("$650,000");
  assert.equal(await dark(), true);
  await page.setViewportSize({ width: 390, height: 844 });
  await find(".about").click();
  await page.getByRole("button", { name: "Light", exact: true }).click();
  assert.equal(await dark(), false);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("button", { name: "System", exact: true }).click();
  await page.waitForSelector("html.dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForSelector("html:not(.dark)");
  await find(".close").click();
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.waitForFunction(
    async () =>
      (await (await caches.open("hdb-explorer-results-v1")).keys()).length >= 2,
  );
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await find(".connection").waitFor();
  await price("$650,000");
  await find(".modes button:last-child").click();
  await find(".rentValue").filter({ hasText: "3,200" }).waitFor();
  await find(".modes button:first-child").click();
  await find('[aria-label="Flat type"]').selectOption("5 ROOM");
  await find(".notice").filter({ hasText: "No saved results" }).waitFor();
  median = 675000;
  await context.setOffline(false);
  await price("$675,000");
  assert.equal(await find(".connection").count(), 0);
  update = true;
  await page.evaluate(async () => {
    await (await navigator.serviceWorker.ready).update();
  });
  await find(".updateNotice").waitFor();
  await Promise.all([
    page.waitForEvent("domcontentloaded"),
    find(".updateNotice button").first().click(),
  ]);
  await price("$675,000");
  const shells = await page.evaluate(async () =>
    (await caches.keys()).filter((n) => n.startsWith("hdb-explorer-shell-")),
  );
  assert.deepEqual(shells, ["hdb-explorer-shell-next"]);
  assert.deepEqual(errors, []);
  console.log(
    "Passed installability, icons, themes, offline reload, reconnect and worker upgrade.",
  );
} finally {
  await context.close();
  server.close();
}
