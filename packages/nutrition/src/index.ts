export type NutrientTotals = {
  energyKcal: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
  fiberG?: number;
  sodiumMg?: number;
  addedSugarG?: number;
};

export type FoodCompositionEntry = {
  basis: "per100g" | "perServing";
  servingGrams?: number;
  energyKcal: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
  fiberG?: number;
  sodiumMg?: number;
  addedSugarG?: number;
};

export type RecipeIngredient = {
  food: FoodCompositionEntry;
  grams: number;
};

export type InfantAgeBand = "under6m" | "6to8m" | "9to11m" | "12to23m" | "2to5y";

const OPTIONAL_NUTRIENTS: Array<keyof NutrientTotals> = [
  "fiberG",
  "sodiumMg",
  "addedSugarG",
];

export function emptyNutrients(): NutrientTotals {
  return {
    energyKcal: 0,
    proteinG: 0,
    carbohydrateG: 0,
    fatG: 0,
  };
}

export function addNutrients(a: NutrientTotals, b: NutrientTotals): NutrientTotals {
  const result: NutrientTotals = {
    energyKcal: a.energyKcal + b.energyKcal,
    proteinG: a.proteinG + b.proteinG,
    carbohydrateG: a.carbohydrateG + b.carbohydrateG,
    fatG: a.fatG + b.fatG,
  };

  for (const key of OPTIONAL_NUTRIENTS) {
    const left = a[key];
    const right = b[key];
    if (left !== undefined || right !== undefined) {
      result[key] = (left ?? 0) + (right ?? 0);
    }
  }

  return result;
}

export function scaleNutrients(nutrients: NutrientTotals, factor: number): NutrientTotals {
  if (!Number.isFinite(factor) || factor < 0) {
    throw new Error("NUTRITION_INVALID_SCALE");
  }

  const result: NutrientTotals = {
    energyKcal: nutrients.energyKcal * factor,
    proteinG: nutrients.proteinG * factor,
    carbohydrateG: nutrients.carbohydrateG * factor,
    fatG: nutrients.fatG * factor,
  };

  for (const key of OPTIONAL_NUTRIENTS) {
    if (nutrients[key] !== undefined) result[key] = nutrients[key]! * factor;
  }
  return result;
}

export function nutrientsForGrams(entry: FoodCompositionEntry, grams: number): NutrientTotals {
  if (!Number.isFinite(grams) || grams <= 0) {
    throw new Error("NUTRITION_INVALID_GRAMS");
  }
  const basisGrams = entry.basis === "per100g" ? 100 : entry.servingGrams;
  if (!basisGrams || basisGrams <= 0) {
    throw new Error("NUTRITION_INVALID_SERVING_BASIS");
  }
  return scaleNutrients(
    {
      energyKcal: entry.energyKcal,
      proteinG: entry.proteinG,
      carbohydrateG: entry.carbohydrateG,
      fatG: entry.fatG,
      fiberG: entry.fiberG,
      sodiumMg: entry.sodiumMg,
      addedSugarG: entry.addedSugarG,
    },
    grams / basisGrams,
  );
}

export function calculateRecipeNutrients(ingredients: RecipeIngredient[]): NutrientTotals {
  return ingredients.reduce(
    (total, ingredient) => addNutrients(total, nutrientsForGrams(ingredient.food, ingredient.grams)),
    emptyNutrients(),
  );
}

export function calculatePerServingNutrients(total: NutrientTotals, servings: number): NutrientTotals {
  if (!Number.isInteger(servings) || servings <= 0) {
    throw new Error("NUTRITION_INVALID_SERVINGS");
  }
  return scaleNutrients(total, 1 / servings);
}

export function getInfantAgeBand(birthDate: string, today = new Date()): InfantAgeBand {
  const birth = parseDateOnly(birthDate);
  const current = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (birth > current) throw new Error("INFANT_INVALID_BIRTH_DATE");

  const months =
    (current.getUTCFullYear() - birth.getUTCFullYear()) * 12 +
    (current.getUTCMonth() - birth.getUTCMonth()) -
    (current.getUTCDate() < birth.getUTCDate() ? 1 : 0);

  if (months < 6) return "under6m";
  if (months < 9) return "6to8m";
  if (months < 12) return "9to11m";
  if (months < 24) return "12to23m";
  return "2to5y";
}

export function parseDateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("NUTRITION_INVALID_DATE");
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error("NUTRITION_INVALID_DATE");
  return date;
}
