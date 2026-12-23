import assert from "node:assert/strict";
import test from "node:test";
import {
  foodEntriesEqual,
  normalizeFoodName,
  validateFoodImportBatch,
  validateFoodImportRow,
  type FoodImportRow,
} from "../src/index.ts";

// Synthetic fixture only — never production data, never approved.
const validRow: FoodImportRow = {
  canonicalName: "Test Lentils, dry",
  nameAm: "የሙከራ ምስር",
  aliases: ["test lentil"],
  foodGroup: "legumes",
  basis: "per100g",
  energyKcal: 352,
  proteinG: 24.6,
  carbohydrateG: 60.1,
  fatG: 1.1,
  fiberG: 10.7,
  sodiumMg: 6,
  allergens: [],
  ncdTags: ["highFiber", "balanced"],
};

test("accepts a valid row and normalizes identity", () => {
  const result = validateFoodImportRow(validRow, 0);
  assert.equal(result.ok, true, result.errors.join("; "));
  assert.equal(result.value?.normalizedName, "test lentils dry");
  assert.equal(normalizeFoodName("  Test  Lentils, Dry "), "test lentils dry");
});

test("rejects missing Amharic name instead of inventing one", () => {
  const result = validateFoodImportRow({ ...validRow, nameAm: " " }, 0);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /nameAm is required/);
});

test("rejects unknown allergen and NCD tags", () => {
  const result = validateFoodImportRow(
    { ...validRow, allergens: ["peanut"], ncdTags: ["keto"] },
    0,
  );
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /unknown allergen: peanut/);
  assert.match(result.errors.join(" "), /unknown ncdTag: keto/);
});

test("rejects perServing without servingGrams and impossible nutrients", () => {
  const noServing = validateFoodImportRow(
    { ...validRow, basis: "perServing", servingGrams: undefined },
    0,
  );
  assert.equal(noServing.ok, false);
  const impossible = validateFoodImportRow({ ...validRow, proteinG: 140 }, 0);
  assert.equal(impossible.ok, false);
  const sugar = validateFoodImportRow(
    { ...validRow, carbohydrateG: 10, addedSugarG: 20 },
    0,
  );
  assert.equal(sugar.ok, false);
});

test("warns on Atwater energy mismatch without rejecting", () => {
  const result = validateFoodImportRow({ ...validRow, energyKcal: 900 }, 0);
  assert.equal(result.ok, true);
  assert.match(result.warnings.join(" "), /Atwater/);
});

test("batch rejects duplicate normalized names", () => {
  const batch = validateFoodImportBatch([
    validRow,
    { ...validRow, canonicalName: "test lentils dry" },
  ]);
  assert.equal(batch.valid, 1);
  assert.equal(batch.rejected, 1);
  assert.match(batch.results[1].errors.join(" "), /duplicate canonicalName/);
});

test("equality drives idempotent re-import", () => {
  const value = validateFoodImportRow(validRow, 0).value!;
  assert.equal(foodEntriesEqual(value, { ...value }), true);
  assert.equal(foodEntriesEqual(value, { ...value, proteinG: 1 }), false);
  assert.equal(
    foodEntriesEqual(value, { ...value, ncdTags: ["balanced", "highFiber"] }),
    true,
  );
});

test("micronutrients validate, normalize and compare for idempotency", async () => {
  const { validateFoodImportRow, foodEntriesEqual } = await import(
    "../src/index.ts"
  );
  const row = {
    canonicalName: "Test Teff",
    nameAm: "ጤፍ",
    foodGroup: "Cereals",
    basis: "per100g" as const,
    energyKcal: 367,
    proteinG: 13.3,
    carbohydrateG: 73.1,
    fatG: 2.4,
    sourceCode: "010100",
    ediblePortion: 1,
    includesNonAfricanData: false,
    micronutrients: { ironMg: 7.6, calciumMg: 180 },
  };
  const ok = validateFoodImportRow(row, 0);
  assert.equal(ok.ok, true);
  assert.equal(ok.value?.micronutrients?.ironMg, 7.6);
  assert.equal(foodEntriesEqual(ok.value!, { ...ok.value }), true);
  assert.equal(
    foodEntriesEqual(ok.value!, {
      ...ok.value,
      micronutrients: { ironMg: 1 },
    }),
    false,
  );
  const bad = validateFoodImportRow(
    { ...row, micronutrients: { ironMg: -1 } },
    0,
  );
  assert.equal(bad.ok, false);
});
