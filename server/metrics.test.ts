import {test} from "node:test";
import assert from "node:assert/strict";
import {psf,qualifies} from "../src/metrics.ts";
test("PSF uses exact area conversion, lease years are inclusive",()=>{
 assert.ok(Math.abs(psf(800000,100)-743.22432)<1e-6);
 const s={price:800000,area:100,remaining_lease:"75 years 03 months"};
 assert.ok(qualifies(s,"850","75"));
 assert.ok(!qualifies(s,"700","75"));
 assert.ok(!qualifies(s,"","76"));
});
