"use client";
import { useState } from "react";
import {
  useConvexAuth,
  useMutation,
  useQuery,
  usePaginatedQuery,
} from "convex/react";
import { anyApi } from "convex/server";
import {
  type FoodCompositionEntry,
  type NutrientTotals,
  type MealType,
} from "@trinity/nutrition";
import { useMarketingLanguage } from "../marketing/MarketingLanguageContext";

export type Food = FoodCompositionEntry & {
  _id: string;
  canonicalName: string;
  nameAm: string;
  aliases: string[];
  foodGroup: string;
  servingLabel?: string;
  version: string;
  source: string;
  updatedAt: number;
  allergens: string[];
};
export function useFoodPicker() {
  const page = usePaginatedQuery(
    anyApi.cookbook.foods,
    {},
    { initialNumItems: 80 },
  );
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  function matches(food: Food) {
    return [food.canonicalName, food.nameAm, ...food.aliases]
      .join(" ")
      .toLowerCase()
      .includes(term);
  }
  return { page, search, setSearch, matches };
}
export type Dish = {
  id: string;
  title: string;
  mealType: MealType;
  servings: number;
  ingredients: { food: Food; grams: number }[];
  totals: NutrientTotals;
  allergens: string[];
  foodIds: string[];
};
export function useCookbook() {
  const { isAuthenticated: signedIn, isLoading: connecting } = useConvexAuth();
  const verified = useQuery(
    anyApi.onboarding.canUseCare,
    signedIn ? {} : "skip",
  );
  const isAuthenticated = signedIn && verified === true;
  const isLoading = connecting || (signedIn && verified === undefined);
  const saved = usePaginatedQuery(
    anyApi.cookbook.recipes,
    isAuthenticated ? {} : "skip",
    { initialNumItems: 16 },
  );
  const entries = saved.results as Array<{
    id: string;
    title: string;
    recipe: Dish | null;
  }>;
  return {
    entries,
    dishes: entries.flatMap((entry) => (entry.recipe ? [entry.recipe] : [])),
    isAuthenticated,
    isLoading,
    saved,
  };
}
export function useNutritionLabels() {
  const { t, language } = useMarketingLanguage();
  return {
    t,
    language,
    name: (f: Food) => t(f.canonicalName, f.nameAm || f.canonicalName),
    slots: {
      breakfast: t("Breakfast", "ቁርስ"),
      lunch: t("Lunch", "ምሳ"),
      dinner: t("Dinner", "እራት"),
      snack: t("Snack", "መክሰስ"),
    },
    goals: {
      balanced: t("Variety", "ልዩ ልዩ ምግቦች"),
      lowerSodium: t("Lower sodium", "አነስተኛ ሶዲየም"),
      highFiber: t("Higher fiber", "ተጨማሪ ፋይበር"),
      lowerAddedSugar: t("Less added sugar", "አነስተኛ ተጨማሪ ስኳር"),
    },
    nutrients: {
      energyKcal: t("Energy (kcal)", "ኃይል (ኪ.ካሎሪ)"),
      proteinG: t("Protein (g)", "ፕሮቲን (ግ)"),
      carbohydrateG: t("Carbs (g)", "ካርቦሃይድሬት (ግ)"),
      fatG: t("Fat (g)", "ስብ (ግ)"),
      fiberG: t("Fiber (g)", "ፋይበር (ግ)"),
      sodiumMg: t("Sodium (mg)", "ሶዲየም (ሚግ)"),
      addedSugarG: t("Added sugar (g)", "ተጨማሪ ስኳር (ግ)"),
    },
  };
}
export const amount = (n?: number) =>
  n === undefined ? "—" : Number(n.toFixed(2)).toLocaleString("en");
export function Totals({ values }: { values: NutrientTotals }) {
  const { nutrients, t } = useNutritionLabels();
  return (
    <div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {(Object.keys(nutrients) as (keyof NutrientTotals)[]).map((k) => (
          <div key={k}>
            <dt className="hint">{nutrients[k]}</dt>
            <dd className="text-xl font-semibold tabular-nums">
              {amount(values[k])}
            </dd>
          </div>
        ))}
      </dl>
      <small>— {t("Incomplete data", "ያልተሟላ መረጃ")}</small>
    </div>
  );
}
export function DeleteEntry({ id }: { id: string }) {
  const remove = useMutation(anyApi.cookbook.remove);
  const { t } = useMarketingLanguage();
  return (
    <button
      type="button"
      className="more no-print"
      onClick={async () => {
        if (
          confirm(
            t(
              "Delete this item? Plans using a deleted recipe will become unavailable.",
              "ይሰረዝ? የተሰረዘ አሰራርን የያዘ ዕቅድ አይገኝም።",
            ),
          )
        )
          try {
            await remove({ id });
          } catch {
            alert(t("Could not delete.", "መሰረዝ አልተቻለም።"));
          }
      }}
    >
      {t("Delete", "ሰርዝ")}
    </button>
  );
}
