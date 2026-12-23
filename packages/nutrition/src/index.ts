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

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type MealPlanAudience = "family" | "adult" | "adolescent" | "child" | "pregnantAdult";

export type SelectableRecipe = {
  id: string;
  slug: string;
  mealType: MealType;
  suitableFor: string[];
  allergens: string[];
  ncdTags: string[];
  ingredientFoodIds: string[];
};

export type MealPlanSelection = {
  date: string;
  mealType: MealType;
  recipeId: string;
};

export type MealPlanSelectionOptions = {
  startDate: string;
  endDate: string;
  audience: MealPlanAudience;
  goals: string[];
  excludedAllergens: string[];
  excludedFoods: string[];
  mealTypes?: MealType[];
};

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

  if (months >= 60) throw new Error("INFANT_OUTSIDE_AGE_RANGE");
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

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function selectRecipesForMealPlan(
  recipes: SelectableRecipe[],
  options: MealPlanSelectionOptions,
): MealPlanSelection[] {
  const start = parseDateOnly(options.startDate);
  const end = parseDateOnly(options.endDate);
  if (end < start) throw new Error("NUTRITION_INVALID_DATE_RANGE");

  const dayCount = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (dayCount > 31) throw new Error("NUTRITION_DATE_RANGE_TOO_LARGE");

  const mealTypes = options.mealTypes ?? ["breakfast", "lunch", "dinner"];
  const selected: MealPlanSelection[] = [];
  const usage = new Map<string, number>();

  for (let day = 0; day < dayCount; day += 1) {
    const date = formatDateOnly(addDays(start, day));
    for (const mealType of mealTypes) {
      const candidates = recipes
        .filter((recipe) => recipe.mealType === mealType)
        .filter((recipe) => recipe.suitableFor.includes(options.audience))
        .filter((recipe) => !recipe.allergens.some((allergen) => options.excludedAllergens.includes(allergen)))
        .filter((recipe) => !recipe.ingredientFoodIds.some((foodId) => options.excludedFoods.includes(foodId)))
        .map((recipe) => ({
          recipe,
          score:
            recipe.ncdTags.reduce((total, tag) => total + (options.goals.includes(tag) ? 10 : 0), 0) -
            (usage.get(recipe.id) ?? 0) * 4,
        }))
        .sort((left, right) => right.score - left.score || left.recipe.slug.localeCompare(right.recipe.slug));

      const candidate = candidates[0]?.recipe;
      if (!candidate) throw new Error("NUTRITION_NO_SAFE_RECIPE_MATCH");
      selected.push({ date, mealType, recipeId: candidate.id });
      usage.set(candidate.id, (usage.get(candidate.id) ?? 0) + 1);
    }
  }

  return selected;
}

/**
 * Pure validation/normalization for food-composition import rows.
 *
 * Shared by the Convex importer (server authority) and the future admin
 * CSV preview, so a row rejected in preview is rejected identically on
 * import. Values are never invented here: missing Amharic names, unknown
 * allergen/NCD tags, and inconsistent nutrient data reject the row.
 */

export const FOOD_ALLERGENS = [
  "egg",
  "nuts",
  "dairy",
  "sesame",
  "soy",
  "gluten",
  "fish",
  "shellfish",
] as const;

export const FOOD_NCD_TAGS = [
  "balanced",
  "highFiber",
  "lowerSodium",
  "lowerAddedSugar",
] as const;

export type FoodMicronutrients = {
  waterG?: number;
  ashG?: number;
  calciumMg?: number;
  ironMg?: number;
  magnesiumMg?: number;
  phosphorusMg?: number;
  potassiumMg?: number;
  zincMg?: number;
  copperMg?: number;
  manganeseMg?: number;
  seleniumMcg?: number;
  thiaminMg?: number;
  riboflavinMg?: number;
  niacinEquivMg?: number;
  niacinMg?: number;
  vitaminB6Mg?: number;
  folateMcg?: number;
  vitaminB12Mcg?: number;
  vitaminCMg?: number;
  betaCaroteneEquivMcg?: number;
  retinolMcg?: number;
  vitaminAReMcg?: number;
  vitaminARaeMcg?: number;
  vitaminDMcg?: number;
  vitaminEMg?: number;
  alphaTocopherolMg?: number;
  phytateMg?: number;
  cholesterolMg?: number;
  saturatedFatG?: number;
  monounsaturatedFatG?: number;
  polyunsaturatedFatG?: number;
  linoleicAcidG?: number;
  alphaLinolenicAcidG?: number;
};

export type FoodImportRow = {
  canonicalName: string;
  nameAm: string;
  aliases?: string[];
  foodGroup: string;
  basis: "per100g" | "perServing";
  servingLabel?: string;
  servingGrams?: number;
  energyKcal: number;
  proteinG: number;
  carbohydrateG: number;
  fatG: number;
  fiberG?: number;
  sodiumMg?: number;
  addedSugarG?: number;
  allergens?: string[];
  ncdTags?: string[];
  /** Source table code, e.g. EFCT 010001. */
  sourceCode?: string;
  /** Edible portion fraction (1 = 100%). */
  ediblePortion?: number;
  /** Source quality flag: values include non-African data. */
  includesNonAfricanData?: boolean;
  micronutrients?: FoodMicronutrients;
};

export type NormalizedFoodEntry = Required<
  Pick<FoodImportRow, "canonicalName" | "nameAm" | "foodGroup" | "basis">
> &
  Omit<FoodImportRow, "canonicalName" | "nameAm" | "foodGroup" | "basis" | "aliases" | "allergens" | "ncdTags"> & {
    normalizedName: string;
    aliases: string[];
    allergens: string[];
    ncdTags: string[];
  };

export type FoodRowValidation = {
  index: number;
  canonicalName: string;
  ok: boolean;
  errors: string[];
  warnings: string[];
  value?: NormalizedFoodEntry;
};

export function normalizeFoodName(name: string): string {
  return name
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[\u2019']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function cleanList(values: string[] | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values ?? []) {
    const cleaned = value.trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

function checkVocabulary(
  label: string,
  values: string[],
  allowed: readonly string[],
  errors: string[],
): string[] {
  const normalized = values.map((value) => value.trim()).filter(Boolean);
  for (const value of normalized) {
    if (!allowed.includes(value)) {
      errors.push(`unknown ${label}: ${value}`);
    }
  }
  return [...new Set(normalized)];
}

export function validateFoodImportRow(
  row: FoodImportRow,
  index: number,
): FoodRowValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const canonicalName = (row.canonicalName ?? "").trim();
  const nameAm = (row.nameAm ?? "").trim();
  const foodGroup = (row.foodGroup ?? "").trim();

  if (!canonicalName) errors.push("canonicalName is required");
  if (canonicalName.length > 120) errors.push("canonicalName exceeds 120 characters");
  if (!nameAm) errors.push("nameAm is required (Amharic names are never invented)");
  if (!foodGroup) errors.push("foodGroup is required");
  if (row.basis !== "per100g" && row.basis !== "perServing") {
    errors.push("basis must be per100g or perServing");
  }

  const basisGrams = row.basis === "perServing" ? row.servingGrams : 100;
  if (row.basis === "perServing") {
    if (!row.servingGrams || !Number.isFinite(row.servingGrams) || row.servingGrams <= 0) {
      errors.push("perServing rows require servingGrams > 0");
    } else if (row.servingGrams > 2000) {
      errors.push("servingGrams exceeds 2000");
    }
    if (!row.servingLabel?.trim()) {
      warnings.push("perServing row has no servingLabel");
    }
  }
  if (row.basis === "per100g" && row.servingGrams !== undefined) {
    warnings.push("servingGrams ignored for per100g rows");
  }

  const nutrients: Array<[string, number | undefined, boolean]> = [
    ["energyKcal", row.energyKcal, true],
    ["proteinG", row.proteinG, true],
    ["carbohydrateG", row.carbohydrateG, true],
    ["fatG", row.fatG, true],
    ["fiberG", row.fiberG, false],
    ["sodiumMg", row.sodiumMg, false],
    ["addedSugarG", row.addedSugarG, false],
  ];
  for (const [label, value, required] of nutrients) {
    if (value === undefined) {
      if (required) errors.push(`${label} is required`);
      continue;
    }
    if (!Number.isFinite(value) || value < 0) {
      errors.push(`${label} must be a finite number >= 0`);
    }
  }

  if (basisGrams && basisGrams > 0 && errors.length === 0) {
    const macroCap = basisGrams;
    for (const [label, value] of [
      ["proteinG", row.proteinG],
      ["carbohydrateG", row.carbohydrateG],
      ["fatG", row.fatG],
      ["fiberG", row.fiberG],
      ["addedSugarG", row.addedSugarG],
    ] as Array<[string, number | undefined]>) {
      if (value !== undefined && value > macroCap) {
        errors.push(`${label} exceeds the ${basisGrams}g basis weight`);
      }
    }
    if (row.energyKcal > 9 * basisGrams) {
      errors.push(`energyKcal exceeds the ${basisGrams}g basis maximum`);
    }
    if (
      row.addedSugarG !== undefined &&
      row.addedSugarG > row.carbohydrateG + 0.1
    ) {
      errors.push("addedSugarG exceeds carbohydrateG");
    }
    const atwater =
      4 * row.proteinG + 4 * row.carbohydrateG + 9 * row.fatG + 2 * (row.fiberG ?? 0);
    if (
      Math.abs(row.energyKcal - atwater) > Math.max(30, 0.35 * Math.max(row.energyKcal, atwater))
    ) {
      warnings.push(
        `energyKcal ${row.energyKcal} differs from Atwater estimate ${Math.round(atwater)}`,
      );
    }
  }

  const micronutrients: FoodMicronutrients = {};
  for (const [key, value] of Object.entries(row.micronutrients ?? {})) {
    if (value === undefined) continue;
    if (!Number.isFinite(value) || value < 0) {
      errors.push(`micronutrients.${key} must be a number >= 0`);
    } else {
      micronutrients[key as keyof FoodMicronutrients] = value;
    }
  }
  if (
    row.ediblePortion !== undefined &&
    (!Number.isFinite(row.ediblePortion) ||
      row.ediblePortion <= 0 ||
      row.ediblePortion > 1)
  ) {
    errors.push("ediblePortion must be a fraction in (0, 1]");
  }

  const allergens = checkVocabulary(
    "allergen",
    row.allergens ?? [],
    FOOD_ALLERGENS,
    errors,
  );
  const ncdTags = checkVocabulary("ncdTag", row.ncdTags ?? [], FOOD_NCD_TAGS, errors);
  const normalizedName = normalizeFoodName(canonicalName);
  const aliases = cleanList(row.aliases).filter(
    (alias) => normalizeFoodName(alias) !== normalizedName,
  );

  const ok = errors.length === 0;
  return {
    index,
    canonicalName,
    ok,
    errors,
    warnings,
    value: ok
      ? {
          canonicalName,
          normalizedName,
          nameAm,
          aliases,
          foodGroup,
          basis: row.basis,
          servingLabel: row.servingLabel?.trim() || undefined,
          servingGrams: row.basis === "perServing" ? row.servingGrams : undefined,
          energyKcal: row.energyKcal,
          proteinG: row.proteinG,
          carbohydrateG: row.carbohydrateG,
          fatG: row.fatG,
          fiberG: row.fiberG,
          sodiumMg: row.sodiumMg,
          addedSugarG: row.addedSugarG,
          allergens,
          ncdTags,
          sourceCode: row.sourceCode?.trim() || undefined,
          ediblePortion: row.ediblePortion,
          includesNonAfricanData: row.includesNonAfricanData,
          micronutrients:
            Object.keys(micronutrients).length > 0 ? micronutrients : undefined,
        }
      : undefined,
  };
}

export function validateFoodImportBatch(rows: FoodImportRow[]): {
  results: FoodRowValidation[];
  valid: number;
  rejected: number;
} {
  const results = rows.map((row, index) => validateFoodImportRow(row, index));
  const seen = new Map<string, number>();
  for (const result of results) {
    if (!result.value) continue;
    const first = seen.get(result.value.normalizedName);
    if (first !== undefined) {
      result.ok = false;
      result.errors.push(
        `duplicate canonicalName in batch (first at row ${first})`,
      );
      result.value = undefined;
    } else {
      seen.set(result.value.normalizedName, result.index);
    }
  }
  const valid = results.filter((result) => result.ok).length;
  return { results, valid, rejected: results.length - valid };
}

/** Field-for-field equality used for idempotent re-import detection. */
export function foodEntriesEqual(
  a: NormalizedFoodEntry,
  b: Partial<NormalizedFoodEntry>,
): boolean {
  const scalarKeys = [
    "canonicalName",
    "normalizedName",
    "nameAm",
    "foodGroup",
    "basis",
    "servingLabel",
    "servingGrams",
    "energyKcal",
    "proteinG",
    "carbohydrateG",
    "fatG",
    "fiberG",
    "sodiumMg",
    "addedSugarG",
    "sourceCode",
    "ediblePortion",
    "includesNonAfricanData",
  ] as const;
  for (const key of scalarKeys) {
    if (a[key] !== b[key]) return false;
  }
  const microKeys = new Set([
    ...Object.keys(a.micronutrients ?? {}),
    ...Object.keys(b.micronutrients ?? {}),
  ]);
  for (const key of microKeys) {
    if (
      a.micronutrients?.[key as keyof FoodMicronutrients] !==
      b.micronutrients?.[key as keyof FoodMicronutrients]
    ) {
      return false;
    }
  }
  for (const key of ["aliases", "allergens", "ncdTags"] as const) {
    const left = [...(a[key] ?? [])].sort();
    const right = [...(b[key] ?? [])].sort();
    if (JSON.stringify(left) !== JSON.stringify(right)) return false;
  }
  return true;
}

/**
 * Pure CSV parser for the food-composition contract
 * (docs/food-composition-import.md). Shared by admin preview; the
 * Convex importer re-validates every row server-side.
 */

export const FOOD_CSV_COLUMNS = [
  "canonicalName",
  "nameAm",
  "aliases",
  "foodGroup",
  "basis",
  "servingLabel",
  "servingGrams",
  "energyKcal",
  "proteinG",
  "carbohydrateG",
  "fatG",
  "fiberG",
  "sodiumMg",
  "addedSugarG",
  "allergens",
  "ncdTags",
  "sourceCode",
  "ediblePortion",
  "includesNonAfricanData",
  "waterG",
  "ashG",
  "calciumMg",
  "ironMg",
  "magnesiumMg",
  "phosphorusMg",
  "potassiumMg",
  "zincMg",
  "copperMg",
  "manganeseMg",
  "seleniumMcg",
  "thiaminMg",
  "riboflavinMg",
  "niacinEquivMg",
  "niacinMg",
  "vitaminB6Mg",
  "folateMcg",
  "vitaminB12Mcg",
  "vitaminCMg",
  "betaCaroteneEquivMcg",
  "retinolMcg",
  "vitaminAReMcg",
  "vitaminARaeMcg",
  "vitaminDMcg",
  "vitaminEMg",
  "alphaTocopherolMg",
  "phytateMg",
  "cholesterolMg",
  "saturatedFatG",
  "monounsaturatedFatG",
  "polyunsaturatedFatG",
  "linoleicAcidG",
  "alphaLinolenicAcidG",
] as const;

const MICRONUTRIENT_CSV_COLUMNS = [
  "waterG",
  "ashG",
  "calciumMg",
  "ironMg",
  "magnesiumMg",
  "phosphorusMg",
  "potassiumMg",
  "zincMg",
  "copperMg",
  "manganeseMg",
  "seleniumMcg",
  "thiaminMg",
  "riboflavinMg",
  "niacinEquivMg",
  "niacinMg",
  "vitaminB6Mg",
  "folateMcg",
  "vitaminB12Mcg",
  "vitaminCMg",
  "betaCaroteneEquivMcg",
  "retinolMcg",
  "vitaminAReMcg",
  "vitaminARaeMcg",
  "vitaminDMcg",
  "vitaminEMg",
  "alphaTocopherolMg",
  "phytateMg",
  "cholesterolMg",
  "saturatedFatG",
  "monounsaturatedFatG",
  "polyunsaturatedFatG",
  "linoleicAcidG",
  "alphaLinolenicAcidG",
] as const;

const REQUIRED_CSV_COLUMNS = [
  "canonicalName",
  "nameAm",
  "foodGroup",
  "basis",
  "energyKcal",
  "proteinG",
  "carbohydrateG",
  "fatG",
] as const;

const NUMERIC_CSV_COLUMNS = new Set([
  "ediblePortion",
  "waterG",
  "ashG",
  "calciumMg",
  "ironMg",
  "magnesiumMg",
  "phosphorusMg",
  "potassiumMg",
  "zincMg",
  "copperMg",
  "manganeseMg",
  "seleniumMcg",
  "thiaminMg",
  "riboflavinMg",
  "niacinEquivMg",
  "niacinMg",
  "vitaminB6Mg",
  "folateMcg",
  "vitaminB12Mcg",
  "vitaminCMg",
  "betaCaroteneEquivMcg",
  "retinolMcg",
  "vitaminAReMcg",
  "vitaminARaeMcg",
  "vitaminDMcg",
  "vitaminEMg",
  "alphaTocopherolMg",
  "phytateMg",
  "cholesterolMg",
  "saturatedFatG",
  "monounsaturatedFatG",
  "polyunsaturatedFatG",
  "linoleicAcidG",
  "alphaLinolenicAcidG",
  "servingGrams",
  "energyKcal",
  "proteinG",
  "carbohydrateG",
  "fatG",
  "fiberG",
  "sodiumMg",
  "addedSugarG",
]);

export type FoodCsvParseResult = {
  entries: Array<{ line: number; row: FoodImportRow }>;
  errors: Array<{ line: number; message: string }>;
};

function splitCsvRecords(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field === "") {
      inQuotes = true;
    } else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      record.push(field);
      field = "";
      records.push(record);
      record = [];
    } else {
      field += char;
    }
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records.filter(
    (row) => !(row.length === 1 && row[0].trim() === ""),
  );
}

export function parseFoodCompositionCsv(text: string): FoodCsvParseResult {
  const records = splitCsvRecords(text);
  const errors: FoodCsvParseResult["errors"] = [];
  if (records.length === 0) {
    return { entries: [], errors: [{ line: 1, message: "CSV file is empty" }] };
  }
  const headers = records[0].map((header) => header.trim());
  for (const header of headers) {
    if (!(FOOD_CSV_COLUMNS as readonly string[]).includes(header)) {
      errors.push({ line: 1, message: `unknown column: ${header}` });
    }
  }
  for (const required of REQUIRED_CSV_COLUMNS) {
    if (!headers.includes(required)) {
      errors.push({ line: 1, message: `missing required column: ${required}` });
    }
  }
  if (errors.length > 0) return { entries: [], errors };

  const entries: FoodCsvParseResult["entries"] = [];
  for (let r = 1; r < records.length; r += 1) {
    const line = r + 1;
    const cells = records[r];
    if (cells.length !== headers.length) {
      errors.push({
        line,
        message: `expected ${headers.length} columns, found ${cells.length}`,
      });
      continue;
    }
    const raw: Record<string, string> = {};
    headers.forEach((header, i) => {
      raw[header] = cells[i].trim();
    });
    const numeric: Record<string, number | undefined> = {};
    let rowOk = true;
    for (const column of NUMERIC_CSV_COLUMNS) {
      const value = raw[column];
      if (value === undefined || value === "") {
        numeric[column] = undefined;
        continue;
      }
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) {
        errors.push({ line, message: `${column} is not a number: ${value}` });
        rowOk = false;
      } else {
        numeric[column] = parsed;
      }
    }
    if (!rowOk) continue;
    const list = (value: string | undefined) =>
      (value ?? "")
        .split("|")
        .map((item) => item.trim())
        .filter(Boolean);
    entries.push({
      line,
      row: {
        canonicalName: raw.canonicalName ?? "",
        nameAm: raw.nameAm ?? "",
        aliases: list(raw.aliases),
        foodGroup: raw.foodGroup ?? "",
        basis: raw.basis as FoodImportRow["basis"],
        servingLabel: raw.servingLabel || undefined,
        servingGrams: numeric.servingGrams,
        energyKcal: numeric.energyKcal as number,
        proteinG: numeric.proteinG as number,
        carbohydrateG: numeric.carbohydrateG as number,
        fatG: numeric.fatG as number,
        fiberG: numeric.fiberG,
        sodiumMg: numeric.sodiumMg,
        addedSugarG: numeric.addedSugarG,
        allergens: list(raw.allergens),
        ncdTags: list(raw.ncdTags),
        sourceCode: raw.sourceCode || undefined,
        ediblePortion: numeric.ediblePortion,
        includesNonAfricanData:
          raw.includesNonAfricanData === undefined ||
          raw.includesNonAfricanData === ""
            ? undefined
            : raw.includesNonAfricanData.toLowerCase() === "true" ||
              raw.includesNonAfricanData.toLowerCase() === "yes",
        micronutrients: Object.fromEntries(
          MICRONUTRIENT_CSV_COLUMNS.filter(
            (column) => numeric[column] !== undefined,
          ).map((column) => [column, numeric[column]]),
        ),
      },
    });
  }
  return { entries, errors };
}

// A partial micronutrient sum must never be presented as a complete recipe or day.
export function completeTotals(rows: NutrientTotals[]): NutrientTotals {
  if (!rows.length) throw new Error("EMPTY_NUTRITION_TOTAL");
  for (const row of rows) {
    if (
      [
        row.energyKcal,
        row.proteinG,
        row.carbohydrateG,
        row.fatG,
        ...OPTIONAL_NUTRIENTS.map((key) => row[key] ?? 0),
      ].some((n) => !Number.isFinite(n) || n < 0)
    )
      throw new Error("INVALID_NUTRIENT");
  }
  const total = rows.reduce(addNutrients, emptyNutrients());
  for (const key of OPTIONAL_NUTRIENTS)
    if (rows.some((row) => row[key] === undefined)) delete total[key];
  return total;
}
export function recipePortion(
  ingredients: RecipeIngredient[],
  servings: number,
) {
  return calculatePerServingNutrients(
    completeTotals(ingredients.map((i) => nutrientsForGrams(i.food, i.grams))),
    servings,
  );
}

export const nutrientGoals = {
  lowerSodium: "sodiumMg",
  lowerAddedSugar: "addedSugarG",
  highFiber: "fiberG",
} as const;
export function rankPortions<
  T extends { totals: NutrientTotals; allergens: string[]; foodIds: string[] },
>(rows: T[], goal: string, excluded: string[], excludedFoods: string[]) {
  const key = Object.prototype.hasOwnProperty.call(nutrientGoals, goal)
    ? nutrientGoals[goal as keyof typeof nutrientGoals]
    : undefined;
  const matches = rows.filter(
    (row) =>
      !row.allergens.some((a) => excluded.includes(a)) &&
      !row.foodIds.some((id) => excludedFoods.includes(id)) &&
      (!key || row.totals[key] !== undefined),
  );
  if (key)
    matches.sort(
      (a, b) => (a.totals[key]! - b.totals[key]!) * (key === "fiberG" ? -1 : 1),
    );
  return matches;
}

export type FormulaSex = "male" | "female";

export type ActivityLevel =
  | "sedentaryConfined"
  | "verySedentary"
  | "sedentary"
  | "light"
  | "lightModerate"
  | "moderate"
  | "heavy"
  | "veryHeavy";

export type EnergyEstimateInput = {
  age: number;
  sex: FormulaSex;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
};

export type BmiCategory =
  | "underweight"
  | "healthy"
  | "overweight"
  | "obesity";

export type EnergyEstimate = {
  bmr: number;
  tdee: number;
  /** Adult BMI (kg/m²), rounded to one decimal. */
  bmi: number;
  bmiCategory: BmiCategory;
  proteinGrams: number;
  fatGrams: { min: number; max: number };
  carbohydrateGrams: { min: number; max: number };
};

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentaryConfined: 1.2,
  verySedentary: 1.4,
  sedentary: 1.5,
  light: 1.6,
  lightModerate: 1.7,
  moderate: 1.8,
  heavy: 2,
  veryHeavy: 2.2,
};

export function calculateEnergyEstimate(
  input: EnergyEstimateInput,
): EnergyEstimate | null {
  const { age, sex, heightCm, weightKg, activity } = input;
  if (
    (sex !== "male" && sex !== "female") ||
    !Number.isInteger(age) ||
    age < 18 ||
    age > 100 ||
    !Object.prototype.hasOwnProperty.call(ACTIVITY_FACTORS, activity) ||
    !Number.isFinite(heightCm) ||
    heightCm < 100 ||
    heightCm > 250 ||
    !Number.isFinite(weightKg) ||
    weightKg < 25 ||
    weightKg > 300
  ) {
    return null;
  }

  const bmr =
    10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
  const tdee = bmr * ACTIVITY_FACTORS[activity];
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  const bmiCategory: BmiCategory =
    bmi < 18.5
      ? "underweight"
      : bmi < 25
        ? "healthy"
        : bmi < 30
          ? "overweight"
          : "obesity";

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    bmi,
    bmiCategory,
    proteinGrams: Math.round(weightKg * 0.8),
    fatGrams: {
      min: Math.round((tdee * 0.2 * 10) / 9) / 10,
      max: Math.round((tdee * 0.35 * 10) / 9) / 10,
    },
    carbohydrateGrams: {
      min: Math.round((tdee * 0.45) / 4),
      max: Math.round((tdee * 0.65) / 4),
    },
  };
}
