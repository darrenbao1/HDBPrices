import { test } from "node:test";
import assert from "node:assert/strict";
test("straight line distance in metres", () => {
  const a = { lat: 1.3, lng: 103.8 };
  assert.equal(distance(a, a), 0);
  assert.ok(Math.abs(distance(a, { ...a, lat: 1.31 }) - 1111.95) < 0.1);
});
import { psf, qualifies, distance } from "../src/metrics.ts";
test("PSF uses exact area conversion, lease years are inclusive", () => {
  assert.ok(Math.abs(psf(800000, 100) - 743.22432) < 1e-6);
  const s = { price: 800000, area: 100, remaining_lease: "75 years 03 months" };
  assert.ok(qualifies(s, "850", "75"));
  assert.ok(!qualifies(s, "700", "75"));
  assert.ok(!qualifies(s, "", "76"));
});
