"use client";
import { useMutation, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { useContext, useState } from "react";
import Link from "next/link";
import {
  completeTotals,
  scaleNutrients,
  rankPortions,
  type MealType,
  type NutrientTotals,
} from "@trinity/nutrition";
import { NutritionContext } from "./NutritionFrame";
import {
  useCookbook,
  useNutritionLabels,
  amount,
  Totals,
  DeleteEntry,
} from "./Cookbook";
import { Booking } from "../marketing/Guide";

type Meal = { date: string; recipeId: string; portions: number };
type Menu = { title: string; meals: Meal[]; _id: string };
type Reviewed = {
  date: string;
  title: string;
  titleAm: string;
  mealType: MealType;
  nutrientTotals: NutrientTotals;
};
const dateAfter = (date: string, offset: number) =>
  new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
const toggle = (values: string[], v: string) =>
  values.includes(v) ? values.filter((x) => x !== v) : [...values, v];

export function MealPlanBuilder() {
  const { t, language, name, slots, goals } = useNutritionLabels();
  const { isAuthenticated, isLoading, dishes, saved } = useCookbook();
  const { estimate, goal, setGoal } = useContext(NutritionContext);
  const create = useMutation(anyApi.cookbook.saveMenu);
  const generate = useMutation(anyApi.nutrition.generateMealPlan);
  const menus = useQuery(
    anyApi.cookbook.menus,
    isAuthenticated ? {} : "skip",
  ) as Menu[] | undefined;
  const [personal, setPersonal] = useState(true);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [end, setEnd] = useState(start);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [omit, setOmit] = useState<string[]>([]);
  const [audience, setAudience] = useState("family");
  const [meals, setMeals] = useState<Meal[]>([]);
  const [day, setDay] = useState(start);
  const [reviewed, setReviewed] = useState<Reviewed[]>([]);
  const [alert, setAlert] = useState("");
  const [busy, setBusy] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const audiences = {
    family: t("Family", "ቤተሰብ"),
    adult: t("Adult", "አዋቂ"),
    adolescent: t("Adolescent", "ታዳጊ"),
    child: t("Child", "ህፃን"),
    pregnantAdult: t("Pregnant adult", "ነፍሰ ጡር"),
  };
  const allSlots = Object.keys(slots) as MealType[];
  const available = allSlots.filter((s) =>
    dishes.some((d) => d.mealType === s),
  );
  const ingredients = new Map(
    dishes.flatMap((d) =>
      d.ingredients.map((i) => [i.food._id, name(i.food)] as const),
    ),
  );
  const allergens = [
    ...new Set([
      "egg",
      "nuts",
      "dairy",
      "sesame",
      ...dishes.flatMap((d) => d.allergens),
    ]),
  ];
  const labels: Record<string, string> = {
    egg: t("Egg", "እንቁላል"),
    nuts: t("Nuts", "ለውዝ"),
    dairy: t("Dairy", "ወተት"),
    sesame: t("Sesame", "ሰሊጥ"),
  };
  const options = (slot: MealType) =>
    rankPortions(
      dishes.filter((d) => d.mealType === slot),
      goal,
      excluded,
      omit,
    );
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const days = [...new Set((personal ? meals : reviewed).map((m) => m.date))];
  const unavailable = t(
    "One or more recipes are missing, outdated or excluded. Load more recipes or select another plan.",
    "አንዳንድ አሰራሮች አልተገኙም ወይም ተገልለዋል። ተጨማሪ ይጫኑ ወይም ሌላ ዕቅድ ይምረጡ።",
  );
  function reset() {
    setMeals([]);
    setReviewed([]);
    setAlert("");
  }
  function valid(menu: Meal[]) {
    return menu.every((m) => {
      const d = byId.get(m.recipeId);
      return d && options(d.mealType).includes(d);
    });
  }
  const ok = isAuthenticated && valid(meals);
  const resolved = meals.flatMap((m) => {
    const dish = byId.get(m.recipeId);
    return dish
      ? [{ ...m, dish, values: scaleNutrients(dish.totals, m.portions) }]
      : [];
  });
  const shopping = new Map<string, { label: string; grams: number }>();
  for (const { dish, portions } of resolved)
    for (const { food, grams } of dish.ingredients) {
      shopping.set(food._id, {
        label: name(food),
        grams:
          (shopping.get(food._id)?.grams ?? 0) +
          (grams * portions) / dish.servings,
      });
    }
  const noMatch = t(
    "No matching recipes for every selected meal. Keep necessary exclusions and add compatible recipes.",
    "ለተመረጡት ምግቦች ተስማሚ አሰራር አልተገኘም። አስፈላጊ ገደቦችን ጠብቀው ተስማሚ አሰራር ይጨምሩ።",
  );
  async function build() {
    reset();
    const count = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
    if (!Number.isInteger(count) || count < 1 || count > 31) {
      setAlert(t("Choose 1–31 days.", "ከ1–31 ቀን ይምረጡ።"));
      return;
    }
    setDay(start);
    if (personal) {
      const selected = available.filter(
        (s) => !chosen.length || chosen.includes(s),
      );
      if (
        !selected.length ||
        (chosen.length > 0 && selected.length !== chosen.length) ||
        selected.some((s) => !options(s).length)
      ) {
        setAlert(noMatch);
        return;
      }
      setMeals(
        Array.from({ length: count }, (_, i) =>
          selected.map((s) => {
            const choices = options(s);
            const limit =
              goal === "balanced"
                ? choices.length
                : Math.min(2, choices.length);
            return {
              date: dateAfter(start, i),
              recipeId: choices[i % limit].id,
              portions: 1,
            };
          }),
        ).flat(),
      );
      return;
    }
    setBusy(true);
    try {
      const result = await generate({
        title: title.trim(),
        language,
        startDate: start,
        endDate: end,
        audience,
        goals: [goal],
        excludedAllergens: excluded,
        excludedFoods: omit,
        sourceVersion: "approved-current",
      });
      setReviewed(result.meals);
      setAlert(t("Reviewed plan saved.", "የተገመገመ ዕቅድ ተቀምጧል።"));
    } catch (e) {
      setAlert(
        String(e).includes("NO_SAFE_RECIPE")
          ? noMatch
          : t(
              "Could not generate the plan. Check your session or retry.",
              "ዕቅዱ አልተዘጋጀም። መለያዎን ያረጋግጡ።",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      await create({ title: title.trim(), meals });
      setAlert(t("Private plan saved.", "የግል ዕቅድ ተቀምጧል።"));
    } catch {
      setAlert(
        t(
          "Could not save. Check recipe availability.",
          "ዕቅዱ አልተቀመጠም። አሰራሩን ያረጋግጡ።",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  function replace(meal: Meal, patch: Partial<Meal>) {
    setAlert("");
    setMeals(
      meals.map((m) =>
        m.recipeId === meal.recipeId && m.date === meal.date
          ? { ...m, ...patch }
          : m,
      ),
    );
  }
  return (
    <div className="wrap stack print-plan">
      <h1>{t("Plan your meals", "ምግብዎን ያቅዱ")}</h1>
      <div className="no-print stack">
        <p>
          {t(
            "Choose your own recipes or use Trinity’s reviewed collection. Goals guide selection, not medical treatment. Always verify ingredients and allergies.",
            "የግል አሰራር ወይም የተገመገመ ምግብ ይምረጡ። ግቦቹ ለምርጫ እንጂ ለሕክምና አይደሉም። ግብዓትና አለርጂ ያረጋግጡ።",
          )}
        </p>
        <div className="row">
          {[true, false].map((mode) => (
            <button
              key={String(mode)}
              disabled={busy}
              className="chip"
              aria-pressed={personal === mode}
              onClick={() => {
                reset();
                setPersonal(mode);
              }}
            >
              {mode
                ? t("My recipes", "የእኔ አሰራሮች")
                : t("Reviewed recipes", "የተገመገሙ አሰራሮች")}
            </button>
          ))}
          <Link href="/nutrition/recipes" className="more">
            + {t("Add recipe", "አሰራር ጨምር")}
          </Link>
        </div>
        {!isAuthenticated && (
          <p className="notice">
            {isLoading
              ? t("Checking account…", "በማረጋገጥ ላይ…")
              : t(
                  "Sign in above to generate and save plans.",
                  "ዕቅድ ለማዘጋጀትና ለማስቀመጥ ይግቡ።",
                )}
          </p>
        )}
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            void build();
          }}
          onChange={reset}
        >
          <fieldset disabled={busy} className="stack">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="field">
                {t("Plan name", "የዕቅድ ስም")}
                <input
                  required
                  pattern=".*\S.*"
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="field">
                {t("From", "ከ")}
                <input
                  required
                  type="date"
                  value={start}
                  onChange={(e) => {
                    setStart(e.target.value);
                    setEnd(e.target.value);
                  }}
                />
              </label>
              <label className="field">
                {t("Through", "እስከ")}
                <input
                  required
                  type="date"
                  min={start}
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
              <label className="field">
                {t("Preference", "ምርጫ")}
                <select value={goal} onChange={(e) => setGoal(e.target.value)}>
                  {Object.entries(goals).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="row">
              {[1, 3, 7].map((n) => (
                <button
                  type="button"
                  key={n}
                  disabled={!start}
                  className="chip"
                  aria-pressed={!!start && dateAfter(start, n - 1) === end}
                  onClick={() => {
                    reset();
                    setEnd(dateAfter(start, n - 1));
                  }}
                >
                  {n} {t(n === 1 ? "day" : "days", "ቀን")}
                </button>
              ))}
            </div>
            {personal ? (
              <>
                <p className="hint">
                  {t(
                    "Adult planning only. We rotate loaded recipes for the selected slots, or all available slots if none are checked. Nutrient preferences alternate the top two comparable servings and skip missing values.",
                    "ለአዋቂዎች ብቻ። ካልመረጡ የተጫኑትን ሁሉም የምግብ ጊዜዎች እንጠቀማለን። በተመረጠው ይዘት ሁለቱን ቀዳሚ አሰራሮች እናፈራርቃለን።",
                  )}
                </p>
                <div className="row">
                  {available.map((s) => (
                    <label key={s}>
                      <input
                        type="checkbox"
                        checked={chosen.includes(s)}
                        onChange={() => setChosen(toggle(chosen, s))}
                      />{" "}
                      {slots[s]}
                    </label>
                  ))}
                  {!available.length && isAuthenticated && (
                    <Link className="more" href="/nutrition/recipes">
                      {t("Save a recipe to start", "ለመጀመር አሰራር ያስቀምጡ")}
                    </Link>
                  )}
                  {saved.status === "CanLoadMore" && (
                    <button
                      className="more"
                      type="button"
                      onClick={() => saved.loadMore(16)}
                    >
                      {t("Load more recipes", "ተጨማሪ አሰራሮች ያሳዩ")}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <label className="field">
                {t("Planning for", "ዕቅዱ ለማን ነው")}
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                >
                  {Object.entries(audiences).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <details className="fold">
              <summary>
                {t("Exclude allergens and ingredients", "አለርጂና ግብዓት ያግሉ")} (
                {excluded.length + omit.length})
              </summary>
              <div className="row">
                {allergens.map((a) => (
                  <label key={a}>
                    <input
                      type="checkbox"
                      checked={excluded.includes(a)}
                      onChange={() => setExcluded(toggle(excluded, a))}
                    />{" "}
                    {labels[a] ?? a}
                  </label>
                ))}
                {[...ingredients].map(([id, label]) => (
                  <label key={id}>
                    <input
                      type="checkbox"
                      checked={omit.includes(id)}
                      onChange={() => setOmit(toggle(omit, id))}
                    />{" "}
                    {label}
                  </label>
                ))}
              </div>
            </details>
            <button
              disabled={
                !isAuthenticated || busy || (personal && !available.length)
              }
              className="action"
            >
              {busy
                ? t("Working…", "በሂደት ላይ…")
                : personal
                  ? t("Preview my plan", "ዕቅዴን አሳይ")
                  : t(
                      "Generate and save reviewed plan",
                      "የተገመገመ ዕቅድ አዘጋጅና አስቀምጥ",
                    )}
            </button>
          </fieldset>
        </form>
        {personal && menus && menus.length > 0 && (
          <details className="fold">
            <summary>{t("Recent private plans", "የቅርብ ጊዜ ዕቅዶች")}</summary>
            {menus.map((m) => (
              <div key={m._id} className="row justify-between">
                <button
                  className="more"
                  onClick={() => {
                    reset();
                    if (!valid(m.meals)) {
                      setAlert(unavailable);
                      return;
                    }
                    setTitle(m.title);
                    setMeals(m.meals);
                    setStart(m.meals[0].date);
                    setEnd(m.meals[m.meals.length - 1].date);
                    setDay(m.meals[0].date);
                  }}
                >
                  {m.title} · {m.meals[0].date}
                </button>
                <DeleteEntry id={m._id} />
              </div>
            ))}
          </details>
        )}
      </div>
      <p role="status">{!ok && isAuthenticated ? unavailable : alert}</p>
      {ok && days.length > 0 && (
        <>
          <h2>{title}</h2>
          <div className="row no-print">
            {days.map((d) => (
              <button
                className="chip"
                key={d}
                aria-pressed={day === d}
                onClick={() => setDay(d)}
              >
                {d}
              </button>
            ))}
          </div>
          {days.map((d) => {
            const rows = resolved.filter((m) => m.date === d);
            const picked = reviewed.filter((m) => m.date === d);
            const totals = completeTotals([
              ...rows.map((r) => r.values),
              ...picked.map((m) => m.nutrientTotals),
            ]);
            return (
              <section
                className={d === day ? "stack reveal" : "hidden print:block"}
                key={d}
              >
                <h3>
                  {d} · {t("Selected meals only", "የተመረጡ ምግቦች ብቻ")}
                </h3>
                <div className="notice stack">
                  <Totals values={totals} />
                  {personal && estimate && (
                    <p>
                      {t("Adult daily estimate", "የአዋቂ የቀን ግምት")} ·{" "}
                      {estimate.tdee} kcal · {estimate.proteinGrams} g{" "}
                      {t("protein", "ፕሮቲን")}
                    </p>
                  )}
                </div>
                {rows.map((m) => (
                  <div
                    className="row border-b border-marketing-line pb-4"
                    key={m.recipeId}
                  >
                    <label className="field grow">
                      {slots[m.dish.mealType]}
                      <select
                        value={m.recipeId}
                        onChange={(e) =>
                          replace(m, { recipeId: e.target.value })
                        }
                      >
                        {options(m.dish.mealType).map((dish) => (
                          <option key={dish.id} value={dish.id}>
                            {dish.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      {t("Portions", "መጠን")}
                      <select
                        value={m.portions}
                        onChange={(e) =>
                          replace(m, { portions: +e.target.value })
                        }
                      >
                        {[0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(
                          (n) => (
                            <option key={n}>{n}</option>
                          ),
                        )}
                      </select>
                    </label>
                    <span className="hidden print:block">
                      {m.dish.title} × {m.portions}
                    </span>
                    <span>
                      {amount(m.values.energyKcal)} kcal ·{" "}
                      {amount(m.values.proteinG)} g {t("protein", "ፕሮቲን")}
                    </span>
                  </div>
                ))}
                {picked.map((m) => (
                  <p key={m.mealType}>
                    {slots[m.mealType]} · {t(m.title, m.titleAm || m.title)} ·{" "}
                    {amount(m.nutrientTotals.energyKcal)} kcal ·{" "}
                    {t("1 serving", "አንድ መጠን")}
                  </p>
                ))}
              </section>
            );
          })}
          {personal && (
            <div className="panel stack">
              <h3>{t("Shopping list for all days", "የሁሉም ቀናት የግዢ ዝርዝር")}</h3>
              {[...shopping].map(([id, s]) => (
                <p key={id}>
                  {s.label} · {amount(s.grams)} g
                </p>
              ))}
            </div>
          )}
          <div className="row no-print">
            {personal && (
              <button disabled={busy} className="action" onClick={save}>
                {t("Save private plan", "የግል ዕቅድ አስቀምጥ")}
              </button>
            )}
            <button className="chip" onClick={() => window.print()}>
              {t("Print or save PDF", "አትም ወይም PDF አስቀምጥ")}
            </button>
          </div>
        </>
      )}
      <div className="row no-print">
        <Booking />
        <Link className="more" href="/nutrition/ncd">
          {t("Planning with a chronic condition", "ለሥር የሰደደ በሽታ ማቀድ")}
        </Link>
      </div>
    </div>
  );
}
