import assert from "node:assert/strict";
import test from "node:test";
import {
  validateMenu,
  documentNames,
  allergenConflict,
} from "../lib/mealPlan.ts";
const pantry = [
  { slot: "any", totals: { energyKcal: 100 }, ingredients: [{ grams: 100 }] },
  { slot: "lunch", totals: { energyKcal: 250 }, ingredients: [{ grams: 200 }] },
];
const slots = ["breakfast", "lunch"];
test("honors the requested slot order and preserves recipe portions", () => {
  assert.deepEqual(validateMenu("[[[0,1]],[[1,0.5]]]", pantry, slots, 1), [
    [{ id: 0, units: 1 }],
    [{ id: 1, units: 0.5 }],
  ]);
});
test("rejects invented food IDs, missing recipes, unsafe amounts, duplicate foods and partial days", () => {
  for (const first of [
    [[99, 1]],
    [[0, 0]],
    [[0, 500]],
    [
      [0, 1],
      [0, 2],
    ],
    [[1, 1]],
    [[0, "1"]],
    [],
  ]) {
    assert.throws(() =>
      validateMenu(JSON.stringify([first, [[1, 1]]]), pantry, slots, 1),
    );
  }
  assert.throws(() => validateMenu("[[[0,1]],[[0,1]]]", pantry, slots, 1));
  assert.throws(() => validateMenu("[[[0,1]],[[1,1]]]", pantry, slots, 2));
});
test("only use titled file search evidence containing text", () => {
  const evidence = {
    retrievedContext: { text: "retrieved section", title: "Guideline" },
  };
  assert.deepEqual(documentNames(), []);
  assert.deepEqual(
    documentNames([
      {},
      { retrievedContext: { title: "unverified" } },
      evidence,
      evidence,
    ]),
    ["Guideline"],
  );
});
test("ingredient tags respect exclusions regardless of common aliases", () => {
  assert.equal(allergenConflict([" MILK "], ["dairy"]), true);
  assert.equal(allergenConflict(["peanut"], ["nuts"]), true);
  assert.equal(allergenConflict(["ወተት"], ["milk"]), true);
  assert.equal(allergenConflict(["fish"], ["egg"]), false);
});
