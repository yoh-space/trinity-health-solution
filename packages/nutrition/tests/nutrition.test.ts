import assert from "node:assert/strict";
import test from "node:test";
import {
  calculatePerServingNutrients,
  calculateRecipeNutrients,
  getInfantAgeBand,
} from "../src/index.ts";

test("calculates recipe nutrients from per-100g entries", () => {
  const total = calculateRecipeNutrients([
    {
      grams: 200,
      food: {
        basis: "per100g",
        energyKcal: 100,
        proteinG: 8,
        carbohydrateG: 12,
        fatG: 2,
        fiberG: 4,
      },
    },
    {
      grams: 50,
      food: {
        basis: "per100g",
        energyKcal: 300,
        proteinG: 10,
        carbohydrateG: 20,
        fatG: 5,
      },
    },
  ]);

  assert.deepEqual(total, {
    energyKcal: 350,
    proteinG: 21,
    carbohydrateG: 34,
    fatG: 6.5,
    fiberG: 8,
  });
  assert.equal(calculatePerServingNutrients(total, 2).energyKcal, 175);
});

test("uses date-only age-band boundaries", () => {
  const today = new Date("2026-12-18T12:00:00.000Z");
  assert.equal(getInfantAgeBand("2026-06-18", today), "6to8m");
  assert.equal(getInfantAgeBand("2026-03-18", today), "9to11m");
  assert.equal(getInfantAgeBand("2024-12-18", today), "2to5y");
});
