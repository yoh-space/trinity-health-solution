import assert from "node:assert/strict";
import test from "node:test";
import {
  calculatePerServingNutrients,
  calculateEnergyEstimate,
  calculateRecipeNutrients,
  getInfantAgeBand,
  selectRecipesForMealPlan,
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

test("selects safe recipes and prefers matching goals", () => {
  const selections = selectRecipesForMealPlan(
    [
      {
        id: "breakfast-high-fiber",
        slug: "breakfast-high-fiber",
        mealType: "breakfast",
        suitableFor: ["family"],
        allergens: [],
        ncdTags: ["highFiber"],
        ingredientFoodIds: [],
      },
      {
        id: "breakfast-egg",
        slug: "breakfast-egg",
        mealType: "breakfast",
        suitableFor: ["family"],
        allergens: ["egg"],
        ncdTags: [],
        ingredientFoodIds: [],
      },
      {
        id: "lunch",
        slug: "lunch",
        mealType: "lunch",
        suitableFor: ["family"],
        allergens: [],
        ncdTags: [],
        ingredientFoodIds: [],
      },
      {
        id: "dinner",
        slug: "dinner",
        mealType: "dinner",
        suitableFor: ["family"],
        allergens: [],
        ncdTags: [],
        ingredientFoodIds: [],
      },
    ],
    {
      startDate: "2026-12-18",
      endDate: "2026-12-18",
      audience: "family",
      goals: ["highFiber"],
      excludedAllergens: ["egg"],
      excludedFoods: [],
    },
  );

  assert.deepEqual(selections, [
    {
      date: "2026-12-18",
      mealType: "breakfast",
      recipeId: "breakfast-high-fiber",
    },
    { date: "2026-12-18", mealType: "lunch", recipeId: "lunch" },
    { date: "2026-12-18", mealType: "dinner", recipeId: "dinner" },
  ]);
});

test("rejects a plan when a meal slot has no safe recipe", () => {
  assert.throws(
    () =>
      selectRecipesForMealPlan(
        [
          {
            id: "egg-breakfast",
            slug: "egg-breakfast",
            mealType: "breakfast",
            suitableFor: ["family"],
            allergens: ["egg"],
            ncdTags: [],
            ingredientFoodIds: [],
          },
        ],
        {
          startDate: "2026-12-18",
          endDate: "2026-12-18",
          audience: "family",
          goals: [],
          excludedAllergens: ["egg"],
          excludedFoods: [],
          mealTypes: ["breakfast"],
        },
      ),
    /NUTRITION_NO_SAFE_RECIPE_MATCH/,
  );
});

test("adult estimates share a reference case and reject out-of-range inputs", () => {
  const input = {
    age: 40,
    weightKg: 80,
    heightCm: 200,
    sex: "male",
    activity: "sedentary",
  } as const;
  const result = calculateEnergyEstimate(input);
  assert.equal(result?.bmi, 20);
  assert.equal(result?.tdee, 2783);
  assert.equal(result?.proteinGrams, 64);
  for (const age of [17, 101, 40.5])
    assert.equal(calculateEnergyEstimate({ ...input, age }), null);
  assert.equal(calculateEnergyEstimate({ ...input, weightKg: NaN }), null);
});
test("feeding stages change at completed months and stop at five years", () => {
  for (const [month, band] of [
    [0, "under6m"],
    [5, "under6m"],
    [6, "6to8m"],
    [8, "6to8m"],
    [9, "9to11m"],
    [11, "9to11m"],
    [12, "12to23m"],
    [23, "12to23m"],
    [24, "2to5y"],
    [59, "2to5y"],
  ] as const) {
    assert.equal(
      getInfantAgeBand("2020-01-15", new Date(Date.UTC(2020, month, 15))),
      band,
    );
  }
  assert.throws(() => getInfantAgeBand("2020-01-15", new Date("2025-01-15")));
});
