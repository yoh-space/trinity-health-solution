"use client";
import { useState } from "react";
import { useMutation, usePaginatedQuery } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";
import {
  nutrientsForGrams,
  recipePortion,
  type NutrientTotals,
} from "@trinity/nutrition";
import {
  amount,
  DeleteEntry,
  type Food,
  Totals,
  useCookbook,
  useNutritionLabels,
} from "./Cookbook";

type Item = { id: string; quantity: string; units: boolean };
export function FoodLibrary({ recipes = false }: { recipes?: boolean }) {
  const { name, t, slots, nutrients } = useNutritionLabels();
  const page = usePaginatedQuery(
    anyApi.cookbook.foods,
    {},
    { initialNumItems: 80 },
  );
  const foods = page.results as Food[];
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  const [grams, setGrams] = useState("100");
  const [items, setItems] = useState<Item[]>([]);
  const [compare, setCompare] = useState(false);
  const [servings, setServings] = useState("1");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const create = useMutation(anyApi.cookbook.saveRecipe);
  const { isAuthenticated, entries, saved } = useCookbook();
  const editing = recipes || items.length > 0;
  const visible = foods.filter(
    (f) =>
      (!compare || items.some((i) => i.id === f._id)) &&
      (!group || f.foodGroup === group) &&
      [f.canonicalName, f.nameAm, ...f.aliases]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const ingredients = items.flatMap((item) => {
    const food = foods.find((f) => f._id === item.id);
    return food
      ? [
          {
            food,
            grams:
              Number(item.quantity) *
              (item.units ? (food.servingGrams ?? 0) : 1),
          },
        ]
      : [];
  });
  const valid =
    ingredients.length > 0 &&
    ingredients.length === items.length &&
    ingredients.every((i) => i.grams > 0 && i.grams <= 100000) &&
    Number.isInteger(+servings) &&
    +servings >= 1 &&
    +servings <= 100;
  const portion = valid ? recipePortion(ingredients, +servings) : null;
  function change(id: string, patch: Partial<Item>) {
    setItems(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }
  function toggle(id: string) {
    setMessage("");
    const selected = items.some((i) => i.id === id);
    if (selected && items.length === 1) setCompare(false);
    setItems(
      selected
        ? items.filter((i) => i.id !== id)
        : [
            ...items,
            {
              id,
              quantity: +grams > 0 && +grams <= 100000 ? grams : "100",
              units: false,
            },
          ],
    );
  }
  return (
    <div className="wrap stack">
      <h1>
        {recipes
          ? t("My recipes", "የምግብ አሰራሮቼ")
          : t("Food composition", "የምግብ ይዘት")}
      </h1>
      <p>
        {t(
          "Select foods to compare or combine in a recipe. Match the preparation state and use the weight of the edible part. A dash means a value is unknown.",
          "ለማወዳደር ወይም ምግብ ለማዘጋጀት ግብዓቶችን ይምረጡ። አዘገጃጀቱን ያረጋግጡና የሚበላውን ክፍል ይመዝኑ። ሰረዝ መረጃ አለመኖሩን ያሳያል።",
        )}
      </p>
      <div className="row items-end">
        <label className="field grow">
          {t("Search names or aliases", "በስም ይፈልጉ")}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="field">
          {t("Food group", "የምግብ ዓይነት")}
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">{t("All", "ሁሉም")}</option>
            {[...new Set(foods.map((f) => f.foodGroup))].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label className="field w-36">
          {t("Compare (g)", "መጠን (ግ)")}
          <input
            type="number"
            value={grams}
            min={1}
            max={100000}
            onChange={(e) => setGrams(e.target.value)}
          />
        </label>
        <button
          disabled={!items.length}
          aria-pressed={compare}
          className="chip"
          onClick={() => {
            setCompare(!compare);
            setGroup("");
            setSearch("");
          }}
        >
          {t("Selected", "የተመረጡ")} ({items.length})
        </button>
      </div>
      {visible.length ? (
        <div className="scroll max-h-96" tabIndex={0}>
          <table>
            <thead className="sticky top-0 bg-marketing-sage">
              <tr>
                <th>{t("Food", "ምግብ")}</th>
                {Object.values(nutrients).map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => {
                const values =
                  Number(grams) > 0 && +grams <= 100000
                    ? nutrientsForGrams(f, +grams)
                    : undefined;
                const selected = items.some((i) => i.id === f._id);
                return (
                  <tr key={f._id}>
                    <td className="min-w-52">
                      <button
                        aria-pressed={selected}
                        className="chip"
                        disabled={!selected && items.length === 20}
                        onClick={() => toggle(f._id)}
                      >
                        {selected ? "✓" : "+"} {name(f)}
                      </button>
                      <small className="block">
                        {f.source} · {f.version} {f.allergens.join(", ")}
                      </small>
                    </td>
                    {(Object.keys(nutrients) as (keyof NutrientTotals)[]).map(
                      (key) => (
                        <td key={key}>{amount(values?.[key])}</td>
                      ),
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="notice" role="status">
          {page.status === "LoadingFirstPage"
            ? t("Loading…", "በመጫን ላይ…")
            : foods.length
              ? t("No matches in the loaded foods.", "ከተጫኑት ምግቦች ውስጥ አልተገኘም።")
              : t(
                  "No approved foods loaded. Calculations require an approved composition table.",
                  "የተረጋገጠ የምግብ ይዘት ሰንጠረዥ ያስፈልጋል።",
                )}
        </p>
      )}
      {page.status === "CanLoadMore" && (
        <button className="more" onClick={() => page.loadMore(80)}>
          {t("Load more foods", "ተጨማሪ ምግቦችን አሳይ")}
        </button>
      )}
      {editing && (
        <form
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!portion || !isAuthenticated || busy) return;
            const form = e.currentTarget;
            const fields = new FormData(form);
            setBusy(true);
            try {
              await create({
                title: fields.get("title"),
                mealType: fields.get("mealType"),
                servings: +servings,
                ingredients: ingredients.map(({ food, grams }) => ({
                  foodId: food._id,
                  grams,
                  version: food.version,
                  updatedAt: food.updatedAt,
                })),
              });
              setItems([]);
              setCompare(false);
              setServings("1");
              form.reset();
              setMessage(t("Private recipe saved.", "የግል አሰራርዎ ተቀምጧል።"));
            } catch {
              setMessage(
                t(
                  "Could not save. Check the ingredients and sign-in status.",
                  "መቆጠብ አልተቻለም። ግብዓቶችንና መለያዎን ያረጋግጡ።",
                ),
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>{t("Build a recipe", "የምግብ አሰራር ያዘጋጁ")}</h2>
          <div className="row">
            <label className="field grow">
              {t("Recipe name", "የምግብ ስም")}
              <input name="title" required maxLength={100} />
            </label>
            <label className="field">
              {t("Meal", "ምግብ")}
              <select name="mealType">
                {Object.entries(slots).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="field w-36">
              {t("Servings", "የሰዎች ብዛት")}
              <input
                type="number"
                min={1}
                max={100}
                required
                value={servings}
                onChange={(e) => setServings(e.target.value)}
              />
            </label>
          </div>
          {!items.length && (
            <p>
              {t(
                "Add up to 20 ingredients from the table above.",
                "ከላይ ካለው ሰንጠረዥ እስከ 20 ግብዓቶች ይምረጡ።",
              )}
            </p>
          )}
          {items.map((i) => {
            const f = foods.find((food) => food._id === i.id);
            return (
              <div
                className="row border-t border-marketing-line pt-3"
                key={i.id}
              >
                <strong className="grow">
                  {f ? name(f) : t("Unavailable", "አልተገኘም")}
                </strong>
                <label className="field w-32">
                  {t("Quantity", "መጠን")}
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    required
                    value={i.quantity}
                    onChange={(e) => change(i.id, { quantity: e.target.value })}
                  />
                </label>
                <label className="field">
                  {t("Unit", "መለኪያ")}
                  <select
                    value={i.units ? "serving" : "g"}
                    onChange={(e) =>
                      change(i.id, {
                        units: e.target.value === "serving",
                        quantity: e.target.value === "serving" ? "1" : "100",
                      })
                    }
                  >
                    <option value="g">g</option>
                    {!!f?.servingGrams && (
                      <option value="serving">
                        {f.servingLabel || t("Serving", "የምግብ መጠን")} (
                        {f.servingGrams} g)
                      </option>
                    )}
                  </select>
                </label>
                <button
                  type="button"
                  className="more"
                  onClick={() => toggle(i.id)}
                >
                  {t("Remove", "አስወግድ")}
                </button>
              </div>
            );
          })}
          {portion && (
            <div className="stack notice">
              <h3>{t("Per serving", "በአንድ መጠን")}</h3>
              <Totals values={portion} />
              <p>
                {t("Reported allergens", "የተመዘገቡ አለርጂዎች")} ·{" "}
                {[
                  ...new Set(ingredients.flatMap((i) => i.food.allergens)),
                ].join(", ") || "—"}
              </p>
            </div>
          )}
          <small>
            {t(
              "Estimates use entered weights without adjusting for cooking losses. Check labels for allergens. Personal recipes are not clinically reviewed.",
              "ግምቱ የሚሰላው በገባው ክብደት ነው። በማብሰል የሚጠፋውን አያካትትም። የአለርጂ መረጃን ያረጋግጡ። የግል አሰራር በባለሙያ አልተገመገመም።",
            )}
          </small>
          <button
            disabled={!portion || !isAuthenticated || busy}
            className="action"
          >
            {isAuthenticated
              ? t("Save private recipe", "የግል አሰራር አስቀምጥ")
              : t("Sign in above to save", "ለማስቀመጥ ይግቡ")}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
      {entries.map(({ recipe, id, title }) => (
        <details className="fold" key={id}>
          <summary>{title}</summary>
          <div className="stack">
            {recipe ? (
              <>
                <small>
                  {slots[recipe.mealType]} · {recipe.servings}{" "}
                  {t("servings", "መጠን")}
                </small>
                {recipe.ingredients.map(({ food, grams }) => (
                  <p key={food._id}>
                    {name(food)} · {amount(grams)} g · {food.source}{" "}
                    {food.version}
                  </p>
                ))}
                <Totals values={recipe.totals} />
              </>
            ) : (
              <p>
                {t(
                  "Source data changed. Recreate this recipe before planning.",
                  "መረጃው ተቀይሯል። አሰራሩን እንደገና ያዘጋጁ።",
                )}
              </p>
            )}
            <DeleteEntry id={id} />
          </div>
        </details>
      ))}
      {saved.status === "CanLoadMore" && (
        <button className="more" onClick={() => saved.loadMore(16)}>
          {t("More recipes", "ተጨማሪ አሰራሮች")}
        </button>
      )}
      <Link className="more" href="/nutrition/meal-plans">
        {t("Build a meal plan", "የምግብ ዕቅድ ያዘጋጁ")} →
      </Link>
    </div>
  );
}
