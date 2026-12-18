"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { useMemo, useState } from "react";

const audienceOptions = [
  { value: "family", label: "Family" },
  { value: "adult", label: "Adult" },
  { value: "adolescent", label: "Adolescent" },
  { value: "child", label: "Child" },
  { value: "pregnantAdult", label: "Pregnant adult" },
] as const;

const goalOptions = [
  { value: "balanced", label: "Balanced everyday eating" },
  { value: "highFiber", label: "Higher fiber" },
  { value: "lowerSodium", label: "Lower sodium" },
  { value: "lowerAddedSugar", label: "Lower added sugar" },
] as const;

const allergenOptions = [
  { value: "egg", label: "Egg" },
  { value: "nuts", label: "Peanuts and tree nuts" },
  { value: "dairy", label: "Milk and dairy" },
  { value: "sesame", label: "Sesame" },
] as const;

function dateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

function defaultEndDate() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 6);
  return dateOnly(date);
}

export function MealPlanBuilder() {
  const { isSignedIn, isLoaded } = useAuth();
  const generateMealPlan = useMutation(anyApi.nutrition.generateMealPlan);
  const [title, setTitle] = useState("My family meal plan");
  const [startDate, setStartDate] = useState(dateOnly(new Date()));
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [audience, setAudience] = useState<(typeof audienceOptions)[number]["value"]>("family");
  const [goals, setGoals] = useState<string[]>(["balanced"]);
  const [excludedAllergens, setExcludedAllergens] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    planId: string;
    itemCount: number;
    meals: Array<{
      date: string;
      mealType: string;
      title: string;
      nutrientTotals: { energyKcal: number; proteinG: number };
    }>;
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const dateError = useMemo(() => {
    if (!startDate || !endDate) return "Choose a start and end date.";
    if (endDate < startDate) return "The end date must be on or after the start date.";
    return "";
  }, [endDate, startDate]);

  const toggleValue = (value: string, current: string[], setCurrent: (next: string[]) => void) => {
    setCurrent(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!isSignedIn) {
      setError("Sign in before saving a meal plan.");
      return;
    }
    if (dateError) {
      setError(dateError);
      return;
    }
    if (!title.trim()) {
      setError("Give your meal plan a name.");
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await generateMealPlan({
        title: title.trim(),
        language: "en",
        startDate,
        endDate,
        audience,
        goals,
        excludedAllergens,
        excludedFoods: [],
        sourceVersion: "approved-current",
      });
      setResult(generated as {
        planId: string;
        itemCount: number;
        meals: Array<{
          date: string;
          mealType: string;
          title: string;
          nutrientTotals: { energyKcal: number; proteinG: number };
        }>;
      });
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "";
      if (message.includes("NUTRITION_NO_SAFE_RECIPE_MATCH")) {
        setError("There is no approved recipe set that matches every selected meal slot and exclusion. Remove one exclusion or choose another audience.");
      } else if (message.includes("NUTRITION_SIGN_IN_REQUIRED")) {
        setError("Your sign-in session has expired. Sign in again before saving a plan.");
      } else {
        setError("We could not generate this plan. Check your dates and try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#16803f]">Meal planning · የምግብ ዕቅድ</p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#183b2d] sm:text-6xl">Build a plan from reviewed recipes.</h1>
        <p className="mt-6 text-lg leading-8 text-[#53645a]">Choose your dates, audience, goals, and exclusions. The server selects approved recipes and keeps allergen rules separate from AI-generated meal ideas.</p>
      </header>

      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.65fr)]">
        <form onSubmit={submit} className="rounded-3xl border border-[#dce8de] bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="text-sm font-semibold text-[#31543a]">Plan name</span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} className="mt-2 w-full rounded-xl border border-[#d2e0d3] bg-[#fbfdfb] px-4 py-3 text-[#183b2d] outline-none focus:border-[#16803f]" />
            </label>
            <label>
              <span className="text-sm font-semibold text-[#31543a]">Start date</span>
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d2e0d3] bg-[#fbfdfb] px-4 py-3 text-[#183b2d] outline-none focus:border-[#16803f]" />
            </label>
            <label>
              <span className="text-sm font-semibold text-[#31543a]">End date</span>
              <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d2e0d3] bg-[#fbfdfb] px-4 py-3 text-[#183b2d] outline-none focus:border-[#16803f]" />
            </label>
          </div>

          <fieldset className="mt-8">
            <legend className="text-sm font-semibold text-[#31543a]">Who is this plan for?</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {audienceOptions.map((option) => (
                <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e1ebe1] px-4 py-3 text-sm text-[#53645a] has-[:checked]:border-[#16803f] has-[:checked]:bg-[#eff8ef]">
                  <input type="radio" name="audience" value={option.value} checked={audience === option.value} onChange={() => setAudience(option.value)} className="accent-[#16803f]" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-sm font-semibold text-[#31543a]">What should the plan emphasize?</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {goalOptions.map((option) => (
                <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e1ebe1] px-4 py-3 text-sm text-[#53645a] has-[:checked]:border-[#16803f] has-[:checked]:bg-[#eff8ef]">
                  <input type="checkbox" checked={goals.includes(option.value)} onChange={() => toggleValue(option.value, goals, setGoals)} className="accent-[#16803f]" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-8">
            <legend className="text-sm font-semibold text-[#31543a]">Leave out known allergens</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {allergenOptions.map((option) => (
                <label key={option.value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e1ebe1] px-4 py-3 text-sm text-[#53645a] has-[:checked]:border-[#16803f] has-[:checked]:bg-[#eff8ef]">
                  <input type="checkbox" checked={excludedAllergens.includes(option.value)} onChange={() => toggleValue(option.value, excludedAllergens, setExcludedAllergens)} className="accent-[#16803f]" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          {dateError ? <p className="mt-6 text-sm text-[#a25b43]">{dateError}</p> : null}
          {error ? <p role="alert" className="mt-6 rounded-xl bg-[#fff4ef] p-4 text-sm leading-6 text-[#a25b43]">{error}</p> : null}
          {!isLoaded ? <p className="mt-6 text-sm text-[#66756b]">Checking your sign-in status…</p> : null}
          {isLoaded && !isSignedIn ? <p className="mt-6 rounded-xl bg-[#f7f9f6] p-4 text-sm leading-6 text-[#66756b]">Sign in to save a plan. You can still review the planner inputs first.</p> : null}

          <button type="submit" disabled={isGenerating || !isLoaded} className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#16803f] px-5 py-3 font-semibold text-white transition hover:bg-[#106d35] disabled:cursor-not-allowed disabled:opacity-50">
            {isGenerating ? "Selecting reviewed recipes…" : "Generate and save meal plan"}
          </button>
        </form>

        <aside className="h-fit rounded-3xl border border-[#d7e5d8] bg-[#eff8ef] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#16803f]">How selection works</p>
          <ol className="mt-5 space-y-5 text-sm leading-6 text-[#53645a]">
            <li><strong className="text-[#183b2d]">1. Approved only.</strong><br />Draft and unreviewed recipes never enter the candidate set.</li>
            <li><strong className="text-[#183b2d]">2. Safety filters.</strong><br />Allergen and excluded-food rules are enforced on the server.</li>
            <li><strong className="text-[#183b2d]">3. Goal ranking.</strong><br />Recipes tagged for selected goals are preferred.</li>
            <li><strong className="text-[#183b2d]">4. Variety.</strong><br />Repeated recipes receive a penalty across the date range.</li>
          </ol>
          <p className="mt-7 border-t border-[#d7e5d8] pt-5 text-xs leading-5 text-[#66756b]">This first release creates breakfast, lunch, and dinner slots. Nutrition totals will appear after the approved recipe and food-composition records are loaded.</p>
        </aside>
      </div>

      {result ? <section role="status" className="mt-8 rounded-3xl border border-[#b9d9bd] bg-[#eff8ef] p-6 sm:p-8"><p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#16803f]">Plan saved</p><h2 className="mt-2 text-2xl font-semibold text-[#183b2d]">Your reviewed recipe plan is ready.</h2><p className="mt-3 text-[#53645a]">{result.itemCount} meal slots were created. Plan reference: <span className="font-mono text-xs">{result.planId}</span></p><div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-[#d7e5d8] bg-white p-4"><p className="text-sm font-semibold text-[#183b2d]">Selected meals</p><div className="mt-3 space-y-2">{result.meals.map((meal) => <div key={`${meal.date}-${meal.mealType}`} className="flex items-start justify-between gap-3 text-sm"><div><p className="font-semibold capitalize text-[#31543a]">{meal.mealType}</p><p className="text-[#66756b]">{meal.date} · {meal.title}</p></div><p className="shrink-0 text-xs text-[#66756b]">{Math.round(meal.nutrientTotals.energyKcal)} kcal<br />{Math.round(meal.nutrientTotals.proteinG)} g protein</p></div>)}</div></div></div></section> : null}
    </div>
  );
}
