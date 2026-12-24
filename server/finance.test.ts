import { test } from "node:test";
import assert from "node:assert/strict";
import { estimate, grossYield } from "../src/finance.ts";
const input = {
  price: 800000,
  rent: 3500,
  down: 25,
  rate: 3.5,
  years: 20,
  expenses: 200,
  upfront: 20000,
};
test("monthly amortization, fees and annual gross yield", () => {
  const a = estimate(input)!;
  assert.equal(Math.round(a.payment), 3480);
  assert.equal(a.gross, 5.25);
  assert.ok(Math.abs(a.interest + a.principal - 60 * a.payment) < 0.01);
  assert.equal(a.buyerCost, a.interest + 32000);
  assert.equal(a.rentCost, 210000);
});
test("no loan, no interest and early payoff", () => {
  assert.equal(estimate({ ...input, down: 100 })!.payment, 0);
  const a = estimate({ ...input, rate: 0, years: 2 })!;
  assert.equal(a.payment, 25000);
  assert.equal(a.principal, 600000);
  assert.equal(a.interest, 0);
  assert.equal(a.buyerCost, 32000);
  assert.equal(grossYield(0, 100), null);
  for (const bad of [
    { rate: -1 },
    { years: 0 },
    { years: 5.3 },
    { down: 101 },
    { price: NaN },
    { rent: -5 },
  ])
    assert.equal(estimate({ ...input, ...bad }), null);
});
