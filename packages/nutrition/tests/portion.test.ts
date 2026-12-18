import { test } from "node:test";
import assert from "node:assert/strict";
import { completeTotals, rankPortions, recipePortion } from "../src/index.ts";
const food = {
  basis: "perServing" as const,
  servingGrams: 50,
  energyKcal: 100,
  proteinG: 4,
  fatG: 2,
  carbohydrateG: 10,
  sodiumMg: 0,
};
test("portion respects food basis, recipe yield and unknown nutrients", () => {
  const portion = recipePortion([{ food, grams: 200 }], 2);
  assert.equal(portion.energyKcal, 200);
  assert.equal(portion.sodiumMg, 0);
  assert.equal(
    completeTotals([portion, { ...portion, sodiumMg: undefined }]).sodiumMg,
    undefined,
  );
  assert.throws(() => recipePortion([], 1));
  assert.throws(() => recipePortion([{ food, grams: 10 }], 0));
  assert.throws(() =>
    recipePortion(
      [{ food: { ...food, servingGrams: undefined }, grams: 10 }],
      1,
    ),
  );
});
test("rank comparable servings only and preserve exclusions", () => {
  const a = { totals: food, foodIds: ["x"], allergens: ["egg"] };
  const b = {
    totals: { ...food, sodiumMg: 10 },
    foodIds: ["y"],
    allergens: [],
  };
  const c = { ...b, totals: { ...food, sodiumMg: undefined } };
  assert.deepEqual(rankPortions([b, c, a], "lowerSodium", [], []), [a, b]);
  assert.deepEqual(rankPortions([a, b, c], "lowerSodium", ["egg"], ["y"]), []);
  assert.deepEqual(rankPortions([a, b, c], "highFiber", [], []), []);
});
