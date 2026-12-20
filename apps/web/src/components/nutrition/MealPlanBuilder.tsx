"use client";
import { useFoodPicker } from "./Cookbook";
import { CatalogStatus } from "./CatalogStatus";
import { allergenConflict } from "../../../../../packages/backend/lib/mealPlan";
import { useInputs } from "./ProfileService";
import Link from "next/link";
import { useContext, useState } from "react";
import {
  useAction,
  useMutation,
  useConvexAuth,
  usePaginatedQuery,
  useQuery,
} from "convex/react";
import { anyApi } from "convex/server";
import { ConvexError } from "convex/values";
import {
  type MealType,
  completeTotals,
  type NutrientTotals,
} from "@trinity/nutrition";
import { NutritionContext } from "./NutritionFrame";
import {
  useCookbook,
  useNutritionLabels,
  amount,
  Totals,
  DeleteEntry,
  type Food,
} from "./Cookbook";

type Profile = { age: number; weightKg: number; health: string };
type Menu = { created: number; _id: string; title: string; ai: boolean };
type Recipe = {
  _id: string;
  title: string;
  titleAm: string;
  mealType: MealType;
  allergens: string[];
  ingredients: { foodId: string }[];
};
type Plan = {
  documents: string[];
  meals: {
    date: string;
    slot: MealType;
    recipes?: string[];
    ingredients: { food: Food; grams: number }[];
    totals: NutrientTotals;
  }[];
};
const toggle = (list: string[], item: string) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
const request = "/portal/consultations/new?topic=meal-planning";

export function MealPlanBuilder() {
  const { t } = useNutritionLabels();
  const { isLoading, isAuthenticated } = useConvexAuth();
  return (
    <div className="wrap stack print-plan">
      <div className="stack no-print">
        <h1>{t("Meals from what you have", "ባሉዎት ግብዓቶች የምግብ ዕቅድ")}</h1>
        <p className="max-w-2xl text-lg">
          {t(
            "Opal uses AI to combine the foods and recipes you choose with guidance from Trinity’s nutrition library. These adult meal ideas are for education. Review medical needs with your care team.",
            "ኦፓል በሰው ሰራሽ ብልህነት የመረጧቸውን ግብዓቶችና የምግብ አሰራሮች ከትሪኒቲ የአመጋገብ መመሪያዎች ጋር ያጣምራል። ይህ ለአዋቂዎች የትምህርት ምክር ነው። ለሕክምና ባለሙያ ያማክሩ።",
          )}
        </p>
        <div className="row">
          <Link className="chip" href={request}>
            {t(
              "Request a plan from the Trinity team",
              "ከትሪኒቲ ቡድን የምግብ ዕቅድ ይጠይቁ",
            )}
          </Link>
        </div>
      </div>
      {isLoading ? (
        <p>{t("Loading…", "በመጫን ላይ…")}</p>
      ) : isAuthenticated ? (
        <Planner />
      ) : (
        <p className="notice">
          {t(
            "Sign in above to plan with Opal and see saved meals.",
            "ከኦፓል ጋር ለማቀድና ዕቅዶችን ለማየት ይግቡ።",
          )}
        </p>
      )}
    </div>
  );
}

function useDraft() {
  const { draft, update } = useContext(NutritionContext);
  const scope = useInputs().scope ?? "manual";
  const values = draft.scope === scope ? draft.values : {};
  return {
    values,
    change: (patch: typeof draft.values) => update({ scope, values: patch }),
  };
}
function Planner() {
  const saved = useInputs();
  const { t } = useNutritionLabels();

  const [id, setId] = useState(saved.menu ?? "");
  const menus = usePaginatedQuery(
    anyApi.cookbook.menuHistory,
    {},
    { initialNumItems: 20 },
  );
  function show(next: string) {
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("menu", next);
    else url.searchParams.delete("menu");
    window.history.replaceState(null, "", url);
    setId(next);
  }
  const { values, change } = useDraft();
  const { setEstimate } = useContext(NutritionContext);
  const health = saved.nutrition?.health ?? values.health ?? "";
  const [history, setHistory] = useState(false);
  const age = String(saved.age ?? values.age ?? "");
  const weight = String(saved.weightKg ?? values.weight ?? "");
  const refer =
    health === "care" ||
    saved.nutrition?.allergens.includes("other") ||
    (age !== "" && (+age < 18 || +age > 100)) ||
    (weight !== "" && (+weight < 30 || +weight > 300));
  const profile =
    values.ready && !refer && age && weight && health
      ? { age: +age, weightKg: +weight, health }
      : undefined;
  if (id)
    return (
      <Result
        id={id}
        back={() => show("")}
        revise={(plan) => {
          const foods = Array.from(
            new Set(
              plan.meals.flatMap((m) => m.ingredients.map((i) => i.food._id)),
            ),
          );
          change({
            ready: false,
            foods: foods.length <= 30 ? foods : [],
            recipes: [],
            selected: Array.from(new Set(plan.meals.map((m) => m.slot))),
            days: String(new Set(plan.meals.map((m) => m.date)).size),
            start: new Date().toLocaleDateString("sv-SE"),
          });
          show("");
        }}
      />
    );
  return (
    <>
      {!profile ? (
        <form
          className="panel stack max-w-3xl"
          onSubmit={(e) => {
            e.preventDefault();
            if (!refer)
              change({
                ready: true,
                start: values.start ?? new Date().toLocaleDateString("sv-SE"),
              });
          }}
        >
          <h2>{t("1. About you", "1. ስለ እርስዎ")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field">
              {t("Age in years", "ዕድሜ በዓመት")}
              <input
                type="number"
                required
                readOnly={saved.age !== undefined}
                value={age}
                onChange={(e) => {
                  setEstimate(null);
                  change({ age: e.target.value });
                }}
              />
            </label>
            <label className="field">
              {t("Weight in kg", "ክብደት በኪሎ ግራም")}
              <input
                type="number"
                step="0.1"
                required
                value={weight}
                onChange={(e) => {
                  setEstimate(null);
                  change({ weight: e.target.value });
                }}
              />
            </label>
          </div>
          <label className="field">
            {t("Health status", "የጤና ሁኔታ")}
            <select
              required
              disabled={!!saved.nutrition?.health}
              value={health}
              onChange={(e) => {
                setEstimate(null);
                change({ health: e.target.value });
              }}
            >
              <option value="">
                {t("Select your situation", "ሁኔታዎን ይምረጡ")}
              </option>
              <option value="general">
                {t("No known condition", "የታወቀ ሕመም የለኝም")}
              </option>
              <option value="diabetes">{t("Diabetes", "የስኳር በሽታ")}</option>
              <option value="hypertension">
                {t("High blood pressure", "የደም ግፊት")}
              </option>
              <option value="cholesterol">
                {t("High cholesterol", "ከፍተኛ ኮሌስትሮል")}
              </option>
              <option value="care">
                {t(
                  "Other or multiple conditions, prescribed diet, pregnancy or breastfeeding",
                  "ሌላ ወይም ተደራራቢ ሕመም፣ የሕክምና አመጋገብ፣ እርግዝና ወይም ጡት ማጥባት",
                )}
              </option>
            </select>
          </label>
          <div className="row">
            {refer ? (
              <Link className="more" href={request}>
                {t(
                  "Please request individual guidance from Trinity",
                  "እባክዎ ከትሪኒቲ የግል ምክር ይጠይቁ",
                )}
              </Link>
            ) : (
              <button className="action">
                {t("Choose available foods", "ያሉዎትን ግብዓቶች ይምረጡ")}
              </button>
            )}
          </div>
        </form>
      ) : (
        <Pantry
          profile={profile}
          edit={() => change({ ready: false })}
          show={show}
        />
      )}
      <button
        className="more justify-self-start"
        aria-expanded={history}
        onClick={() => setHistory(!history)}
      >
        {t("Saved plans", "የተቀመጡ ዕቅዶች")}
      </button>
      {history && <History show={show} page={menus} />}
    </>
  );
}

function History({
  show,
  page,
}: {
  show: (id: string) => void;
  page: { results: unknown[]; status: string; loadMore: (n: number) => void };
}) {
  const { t } = useNutritionLabels();
  const menus = page.results as Menu[];
  if (page.status === "LoadingFirstPage")
    return <p>{t("Loading…", "በመጫን ላይ…")}</p>;
  return menus.length ? (
    <>
      {menus.map((m) => (
        <div key={m._id} className="row">
          <button className="chip" onClick={() => show(m._id)}>
            {m.ai ? "Opal · " : ""}
            {m.title} · {new Date(m.created).toLocaleDateString()}
          </button>
          <DeleteEntry id={m._id} />
        </div>
      ))}
      {page.status === "CanLoadMore" && (
        <button className="more" onClick={() => page.loadMore(20)}>
          {t("Older plans", "የቆዩ ዕቅዶች")}
        </button>
      )}
    </>
  ) : (
    <p>{t("No plans saved yet.", "የተቀመጠ ዕቅድ የለም።")}</p>
  );
}

function Pantry({
  profile,
  edit,
  show,
}: {
  profile: Profile;
  edit: () => void;
  show: (id: string) => void;
}) {
  const { t, slots, goals, name } = useNutritionLabels();
  const { goal: preference, setGoal } = useContext(NutritionContext);
  const { dishes, saved: recipePage } = useCookbook();
  const { page, search, setSearch, matches } = useFoodPicker();
  const reviewed = useQuery(anyApi.nutrition.listApprovedRecipes, {
    audience: "adult",
  }) as Recipe[] | undefined;
  const generate = useAction(anyApi.mealPlanner.generate);
  const saved = useInputs();
  const savePantry = useMutation(anyApi.personalization.savePantry);
  const { values, change } = useDraft();
  const scope = saved.scope ?? "manual";
  const goal =
    !preference.scope || preference.scope === scope
      ? preference.value
      : "balanced";
  const foods = values.foods ?? saved.pantry ?? [];
  const recipes = values.recipes ?? [];

  const locked = saved.nutrition?.allergens.filter((a) => a !== "none") ?? [];
  const excluded = Array.from(new Set([...locked, ...(values.excluded ?? [])]));
  const [allergyReview, confirmAllergies] = useState(false);
  const selected = values.selected ?? ["breakfast", "lunch", "dinner"];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const rows = page.results as Food[];
  const unseen = foods.some((id) => !rows.some((f) => f._id === id));
  const options = [
    ...dishes.map((d) => ({
      id: d.id,
      label: d.title,
      slot: d.mealType,
      allergens: d.allergens,
      items: d.ingredients.map((i) => name(i.food)),
    })),
    ...(reviewed ?? []).map((r) => ({
      id: r._id,
      label: t(r.title, r.titleAm || r.title),
      slot: r.mealType,
      allergens: r.allergens,
      items: r.ingredients
        .map((i) => rows.find((f) => f._id === i.foodId))
        .map((f) => (f ? name(f) : "…")),
    })),
  ];
  const allergens = [
    ...new Set([
      "egg",
      "nuts",
      "dairy",
      "sesame",
      "wheat",
      "soy",
      "fish",
      ...rows.flatMap((r) => r.allergens),
      ...options.flatMap((o) => o.allergens),
    ]),
  ];
  const matched = rows.filter((f) => matches(f) || foods.includes(f._id));
  const active = Object.keys(slots).filter((s) => selected.includes(s));
  const conflict = (list: string[]) => allergenConflict(list, excluded);
  const missingRecipe = recipes.some((id) => !options.some((o) => o.id === id));
  const invalid =
    missingRecipe ||
    rows.some((f) => foods.includes(f._id) && conflict(f.allergens)) ||
    options.some(
      (o) =>
        recipes.includes(o.id) &&
        (!selected.includes(o.slot) || conflict(o.allergens)),
    );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      busy ||
      invalid ||
      unseen ||
      !active.length ||
      (!foods.length && !recipes.length)
    )
      return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const id = await generate({
        ...profile,
        profile: saved.profile,
        consent: form.has("consent"),
        foods,
        recipes,
        goal,
        excluded,
        slots: active,
        start: form.get("start"),
        days: Number(form.get("days")),
      });
      show(id);
    } catch (err) {
      setMessage(
        !(err instanceof ConvexError)
          ? t(
              "Could not confirm the save. Check Saved plans before trying again.",
              "መቀመጡን ማረጋገጥ አልተቻለም። የተቀመጡ ዕቅዶችን ይፈትሹ።",
            )
          : err.data === "PROFILE"
            ? t(
                "Review your health profile, dates and meal times.",
                "የጤና መረጃዎን፣ ቀኑንና የምግብ ሰዓቱን ያረጋግጡ።",
              )
            : err.data === "SELECTION"
              ? t(
                  "Check your exclusions and ingredient approvals. Your goal may require missing nutrient data.",
                  "የተከለከሉ ግብዓቶችንና የምግብ መረጃ ይፈትሹ።",
                )
              : t(
                  "Opal couldn’t verify a plan against Trinity’s documents and your foods. Try later or ask the team.",
                  "ኦፓል በትሪኒቲ ሰነዶችና በግብዓቶችዎ ዕቅድ ማረጋገጥ አልቻለም። ቆይተው ይሞክሩ ወይም ቡድኑን ይጠይቁ።",
                ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <fieldset
        disabled={busy}
        aria-busy={busy}
        className="grid min-w-0 gap-8 lg:grid-cols-[1.35fr_1fr]"
      >
        <div className="stack">
          <div className="row justify-between">
            <h2>{t("2. Your ingredients", "2. ግብዓቶች ወይም እህሎች")}</h2>
            <button className="more" type="button" onClick={edit}>
              {t("Edit profile", "መረጃ ያስተካክሉ")}
            </button>
          </div>
          <p role="status">
            {profile.age} · {profile.weightKg} kg · {foods.length}{" "}
            {t("foods", "ግብዓቶች")} · {recipes.length} {t("recipes", "አሰራሮች")}
          </p>
          {unseen && (
            <p role="alert">
              {t(
                "Load more to review all saved ingredients or clear the selection.",
                "ሁሉንም ግብዓቶች ይመልከቱ ወይም ምርጫውን ያጽዱ።",
              )}{" "}
              <button type="button" onClick={() => change({ foods: [] })}>
                {t("Clear", "አጽዳ")}
              </button>
            </p>
          )}
          {saved.profile && (
            <div className="row">
              <button
                type="button"
                className="chip"
                onClick={async () => {
                  try {
                    await savePantry({ ...saved.profile, foods });
                    setMessage(t("Pantry saved", "ግብዓቶች ተቀምጠዋል"));
                  } catch {
                    setMessage(t("Review foods and try again", "ግብዓቶችን ያረጋግጡ"));
                  }
                }}
              >
                {t("Save My Pantry", "ያሉኝን ግብዓቶች አስቀምጥ")}
              </button>
              <button
                type="button"
                className="more"
                onClick={() => change({ foods: [] })}
              >
                {t("Clear selection", "ምርጫውን አጽዳ")}
              </button>
            </div>
          )}
          <label className="field">
            {t("Search loaded foods and grains", "የተጫኑ ግብዓቶችንና እህሎችን ይፈልጉ")} (
            {foods.length}/30)
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Teff, lentils…", "ጤፍ፣ ምስር…")}
            />
          </label>
          <div className="row max-h-72 overflow-auto p-1">
            {matched.map((f) => (
              <button
                type="button"
                key={f._id}
                className="chip"
                aria-pressed={foods.includes(f._id)}
                disabled={
                  !foods.includes(f._id) &&
                  (foods.length >= 30 || conflict(f.allergens))
                }
                onClick={() => change({ foods: toggle(foods, f._id) })}
              >
                {name(f)}
              </button>
            ))}
          </div>
          {!matched.length && (
            <CatalogStatus
              status={page.status}
              empty={!rows.length}
              reset={() => {
                setSearch("");
              }}
            />
          )}
          {page.status === "CanLoadMore" && (
            <button
              className="more"
              type="button"
              onClick={() => page.loadMore(80)}
            >
              {t("Load more foods", "ተጨማሪ ምግቦች")}
            </button>
          )}
          <h3>
            {t("Include recipes you can make", "ማዘጋጀት የሚችሉትን ይምረጡ")} (
            {recipes.length}/8)
          </h3>
          {options.map((o) => (
            <label key={o.id} className="row">
              <input
                type="checkbox"
                checked={recipes.includes(o.id)}
                disabled={
                  !recipes.includes(o.id) &&
                  (recipes.length >= 8 ||
                    conflict(o.allergens) ||
                    o.items.includes("…"))
                }
                onChange={() => change({ recipes: toggle(recipes, o.id) })}
              />
              <span>
                {o.label} · {slots[o.slot]}
                <br />
                <small>{o.items.join(", ")}</small>
              </span>
            </label>
          ))}
          <div className="row">
            {recipePage.status === "CanLoadMore" && (
              <button
                className="more"
                type="button"
                onClick={() => recipePage.loadMore(16)}
              >
                {t("Load more recipes", "ተጨማሪ አሰራሮች")}
              </button>
            )}
            <Link className="more" href="/nutrition/recipes">
              {t("Add a recipe", "የምግብ አሰራር ያክሉ")}
            </Link>
          </div>
          <h3>{t("Exclude allergens", "አለርጂ የሚያስከትሉ ግብዓቶችን ያስወግዱ")}</h3>
          <div className="row">
            {allergens.map((a) => (
              <button
                className="chip"
                type="button"
                key={a}
                disabled={locked.includes(a)}
                aria-pressed={excluded.includes(a)}
                onClick={() => change({ excluded: toggle(excluded, a) })}
              >
                {a}
              </button>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              required
              checked={allergyReview}
              onChange={(e) => confirmAllergies(e.target.checked)}
            />{" "}
            {t(
              "I reviewed allergies and exclusions, including ingredients in recipes.",
              "አለርጂና የምግብ ግብዓቶችን አረጋግጫለሁ።",
            )}
          </label>
          <small>
            {t(
              "Check labels and cross-contact risks. Ingredient records can be incomplete.",
              "የምግብ መለያዎችንና የመቀላቀል አደጋን ያረጋግጡ። መረጃው ላይሟላ ይችላል።",
            )}
          </small>
        </div>
        <div className="panel stack self-start">
          <h2>{t("3. Your schedule", "3. የጊዜ ሰሌዳ")}</h2>
          <label className="field">
            {t("First day", "መጀመሪያ ቀን")}
            <input
              required
              type="date"
              name="start"
              value={values.start ?? new Date().toLocaleDateString("sv-SE")}
              onChange={(e) => change({ start: e.target.value })}
            />
          </label>
          <label className="field">
            {t("Number of days", "የቀናት ብዛት")}
            <input
              required
              type="number"
              name="days"
              min={1}
              max={31}
              value={values.days ?? "1"}
              onChange={(e) => change({ days: e.target.value })}
            />
          </label>
          <div className="row">
            {Object.entries(slots).map(([key, label]) => (
              <button
                type="button"
                className="chip"
                key={key}
                aria-pressed={selected.includes(key)}
                onClick={() => change({ selected: toggle(selected, key) })}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="field">
            {t("Preference", "ምርጫ")}
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value, scope)}
            >
              {Object.entries(goals).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <p className="notice">
            {values.days ?? 1} {t("days", "ቀናት")} ·{" "}
            {selected.map((k) => slots[k as MealType]).join(", ")} ·{" "}
            {excluded.join(", ")}
          </p>
          <label>
            <input
              key={JSON.stringify([
                foods,
                recipes,
                excluded,
                selected,
                goal,
                values.start,
                values.days,
              ])}
              type="checkbox"
              required
              name="consent"
            />{" "}
            {t(
              "I agree to share my age, weight, health status, goal, diet, budget preference and selected food details with Google Gemini for this plan. Save the meals and source titles to my account.",
              "ዕድሜዬን፣ ክብደቴን፣ የጤና ሁኔታዬን፣ በጀቴንና የምግብ ምርጫዬን፣ ግቤንና የምግብ ምርጫዬን ለዚህ ዕቅድ ለGoogle Gemini ለማጋራት እስማማለሁ። ምግቦችና የምንጭ ስሞች በመለያዬ ይቀመጡ።",
            )}
          </label>
          {!foods.length && !recipes.length && (
            <p>
              {t(
                "Choose at least one food or recipe.",
                "ቢያንስ አንድ ምግብ ወይም አሰራር ይምረጡ።",
              )}
            </p>
          )}
          {!active.length && (
            <p role="alert">{t("Choose a meal time.", "የምግብ ሰዓት ይምረጡ።")}</p>
          )}
          {missingRecipe && (
            <button
              type="button"
              className="more"
              onClick={() =>
                change({
                  recipes: recipes.filter((id) =>
                    options.some((o) => o.id === id),
                  ),
                })
              }
            >
              {t(
                "Load more recipes above or remove unavailable selections",
                "ተጨማሪ አሰራሮችን ይጫኑ ወይም የማይገኙትን ያስወግዱ",
              )}
            </button>
          )}
          {invalid && !missingRecipe && (
            <p role="alert">
              {t(
                "Remove excluded items or enable the selected recipe’s meal time.",
                "የተከለከሉ ግብዓቶችን ያስወግዱ ወይም የምግብ ሰዓቱን ይምረጡ።",
              )}
            </p>
          )}
          <button
            className="action"
            aria-live="polite"
            disabled={
              busy ||
              invalid ||
              !active.length ||
              unseen ||
              (!foods.length && !recipes.length)
            }
          >
            {busy
              ? t("Checking Trinity resources…", "የትሪኒቲ ሰነዶችን በማረጋገጥ ላይ…")
              : t("Create my plan with Opal", "ከኦፓል ጋር ዕቅዴን አዘጋጅ")}
          </button>

          {message && (
            <div role="alert" className="notice">
              {message}
              <br />
              <Link className="more" href={request}>
                {t("Ask Trinity", "ትሪኒቲን ይጠይቁ")}
              </Link>
            </div>
          )}
        </div>
      </fieldset>
    </form>
  );
}

function Result({
  id,
  back,
  revise,
}: {
  id: string;
  back: () => void;
  revise: (plan: Plan) => void;
}) {
  const plan = useQuery(anyApi.plannerData.open, { id }) as
    | Plan
    | null
    | undefined;
  const { slots, t, name } = useNutritionLabels();
  const { estimate: previous } = useContext(NutritionContext);
  const scope = useInputs().scope ?? "manual";
  const estimate = previous?.scope === scope ? previous.value : null;
  const shopping = new Map<string, number>();
  for (const meal of plan?.meals ?? [])
    for (const { food, grams } of meal.ingredients)
      shopping.set(name(food), (shopping.get(name(food)) ?? 0) + grams);
  return (
    <div className="stack">
      <div className="row">
        <button className="more" onClick={back}>
          {t("Back to planner", "ወደ ዕቅድ ተመለስ")}
        </button>
        {plan && (
          <details>
            <summary className="more">
              {t("Saved · Create a revised plan", "ተቀምጧል · አዲስ ዕቅድ ይፍጠሩ")}
            </summary>
            <p>
              {t(
                "Replace your draft with these meal times and up to 30 ingredients. If there are more, choose foods again. Review preferences and reselect recipes. The original stays saved.",
                "የምግብ ሰዓቶችንና እስከ 30 ግብዓቶችን በአዲስ ዕቅድ ይጠቀሙ። አሰራሮችን እንደገና ይምረጡ። ነባሩ ዕቅድ ይቆያል።",
              )}
            </p>
            <button className="action" onClick={() => revise(plan)}>
              {t("Review new draft", "አዲስ ዕቅድ ይመልከቱ")}
            </button>
          </details>
        )}
        {plan && (
          <button className="chip" onClick={() => window.print()}>
            {t("Print or save PDF", "ያትሙ ወይም PDF ያስቀምጡ")}
          </button>
        )}
      </div>
      {plan === undefined ? (
        <p>{t("Loading…", "በመጫን ላይ…")}</p>
      ) : !plan ? (
        <p role="alert">
          {t(
            "This plan or one of its food records is no longer available.",
            "ዕቅዱ ወይም የምግብ መረጃው አይገኝም።",
          )}
        </p>
      ) : (
        <>
          <h2>
            {plan.documents.length
              ? t("Your Opal meal plan", "የኦፓል የምግብ ዕቅድ")
              : t("Saved plan", "የተቀመጠ ዕቅድ")}
          </h2>
          <p>
            {t(
              "These meal ideas are educational. Verify portions, safe preparation and allergens with your care team.",
              "ይህ የምግብ ምክር ነው። መጠንን፣ ደህንነትንና አለርጂን ከባለሙያ ጋር ያረጋግጡ።",
            )}
          </p>
          {[...new Set(plan.meals.map((m) => m.date))].map((day) => {
            const meals = plan.meals.filter((m) => m.date === day);
            return (
              <section className="panel stack break-inside-avoid" key={day}>
                <h3>{day}</h3>
                {meals.map((m) => (
                  <div
                    className="grid gap-2 sm:grid-cols-[8rem_1fr]"
                    key={m.slot}
                  >
                    <strong>{slots[m.slot]}</strong>
                    <div>
                      {m.recipes?.length ? (
                        <p className="font-semibold">{m.recipes.join(", ")}</p>
                      ) : null}
                      {m.ingredients
                        .map(
                          (i) => name(i.food) + " · " + amount(i.grams) + " g",
                        )
                        .join(", ")}
                      <br />
                      <small>
                        {amount(m.totals.energyKcal)} kcal ·{" "}
                        {amount(m.totals.proteinG)} g {t("protein", "ፕሮቲን")}
                      </small>
                    </div>
                  </div>
                ))}
                <div className="notice stack">
                  <strong>{t("Selected meals only", "የተመረጡ ምግቦች ብቻ")}</strong>
                  <Totals values={completeTotals(meals.map((m) => m.totals))} />
                  {estimate && (
                    <p>
                      {t("Calculator estimate per day", "የቀን ግምት")} ·{" "}
                      {estimate.tdee} kcal · {estimate.proteinGrams} g{" "}
                      {t("protein", "ፕሮቲን")}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
          <h3>{t("Shopping list", "የግዢ ዝርዝር")}</h3>
          <ul>
            {[...shopping].map(([label, g]) => (
              <li key={label}>
                {label} · {amount(g)} g
              </li>
            ))}
          </ul>
          {plan.documents.length > 0 && (
            <div>
              <h3>{t("Trinity resources consulted", "የትሪኒቲ ዋቢ ሰነዶች")}</h3>
              {plan.documents.map((title) => (
                <p key={title}>{title}</p>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
