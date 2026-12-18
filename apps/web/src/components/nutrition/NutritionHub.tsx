"use client";

import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import Link from "next/link";

const ageBands = [
  { id: "under6m", label: "Birth to under 6 months", labelAm: "ከተወለደ እስከ 6 ወር በታች" },
  { id: "6to8m", label: "6–8 months", labelAm: "6–8 ወር" },
  { id: "9to11m", label: "9–11 months", labelAm: "9–11 ወር" },
  { id: "12to23m", label: "12–23 months", labelAm: "12–23 ወር" },
  { id: "2to5y", label: "2–5 years", labelAm: "2–5 ዓመት" },
] as const;

type InfantPlan = {
  _id: string;
  ageBand: (typeof ageBands)[number]["id"];
  title: string;
  titleAm: string;
  summary: string;
  summaryAm: string;
  feedingFrequency: string[];
  feedingFrequencyAm: string[];
  textureGuidance: string[];
  textureGuidanceAm: string[];
  exampleFoods: string[];
  exampleFoodsAm: string[];
  avoidOrLimit: string[];
  avoidOrLimitAm: string[];
  safetyWarnings: string[];
  safetyWarningsAm: string[];
  referralTriggers: string[];
  referralTriggersAm: string[];
  version: string;
};

export function NutritionHub() {
  const plans = useQuery(anyApi.nutrition.listApprovedInfantPlans) as InfantPlan[] | undefined;
  const isLoading = plans === undefined;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-24">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#16803f]">
          Nutrition plans · የአመጋገብ ዕቅዶች
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#183b2d] sm:text-6xl">
          Practical food guidance for growing families.
        </h1>
        <p className="mt-6 text-lg leading-8 text-[#53645a]">
          Explore reviewed infant and young-child feeding guidance by age. Structured meal planning will use approved recipes and a versioned food-composition table so nutrient totals remain traceable.
        </p>
      </header>

      <section className="mt-12 rounded-3xl border border-[#d7e5d8] bg-[#eff8ef] p-7 shadow-sm sm:p-10" aria-labelledby="meal-planning-heading">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#16803f]">Coming online in stages</p>
            <h2 id="meal-planning-heading" className="mt-2 text-2xl font-semibold text-[#183b2d]">Structured meal planning</h2>
            <p className="mt-3 leading-7 text-[#53645a]">
              The meal-plan engine is being connected to reviewed recipes, serving units, allergen rules, and nutrition-source versions. AI meal ideas remain separate from clinical nutrition calculations.
            </p>
          </div>
          <Link href="/nutrition/meal-plans" className="inline-flex w-fit rounded-full bg-[#16803f] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#106d35]">Build a meal plan</Link>
        </div>
      </section>

      <section className="mt-16" aria-labelledby="infant-feeding-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#16803f]">Infant and young-child feeding</p>
            <h2 id="infant-feeding-heading" className="mt-2 text-3xl font-semibold text-[#183b2d]">Choose an age category</h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-[#66756b]">Guidance is educational. Contact a qualified health professional for feeding or growth concerns.</p>
        </div>

        {isLoading ? (
          <div className="mt-8 rounded-2xl border border-[#e2ebe2] bg-white p-8 text-[#66756b]">Loading reviewed guidance…</div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {ageBands.map((band) => {
              const plan = plans.find((item) => item.ageBand === band.id);
              return (
                <article key={band.id} className="rounded-2xl border border-[#e2ebe2] bg-white p-6 shadow-sm">
                  <p className="text-sm font-semibold text-[#16803f]">{band.labelAm}</p>
                  <h3 className="mt-2 text-xl font-semibold text-[#183b2d]">{band.label}</h3>
                  {plan ? (
                    <>
                      <p className="mt-4 leading-7 text-[#53645a]">{plan.summary}</p>
                      <div className="mt-5 space-y-4 text-sm text-[#53645a]">
                        <div><strong className="text-[#183b2d]">Feeding rhythm</strong><p className="mt-1">{plan.feedingFrequency.join(" ")}</p></div>
                        <div><strong className="text-[#183b2d]">Texture</strong><p className="mt-1">{plan.textureGuidance.join(" ")}</p></div>
                        <div><strong className="text-[#183b2d]">Examples</strong><p className="mt-1">{plan.exampleFoods.join(", ")}</p></div>
                        <div className="rounded-xl bg-[#fff8e7] p-4"><strong className="text-[#6b4b14]">Safety</strong><p className="mt-1 text-[#6b5c3c]">{plan.safetyWarnings.join(" ")}</p></div>
                      </div>
                      <p className="mt-5 text-xs text-[#829187]">Reviewed content version {plan.version}</p>
                    </>
                  ) : (
                    <p className="mt-4 rounded-xl bg-[#f7f9f6] p-4 text-sm leading-6 text-[#66756b]">This age category is being prepared for clinical review. Please use the learning library or ask a qualified care professional for personal guidance.</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-12 rounded-2xl border border-[#e2ebe2] bg-white p-6 text-sm leading-6 text-[#53645a] shadow-sm">
        <strong className="text-[#183b2d]">When to seek help:</strong> get care promptly for signs of dehydration, breathing difficulty, a severe allergic reaction, repeated vomiting, poor feeding, or concerns about growth. Ask Opal can explain the published guidance, but it cannot replace clinical assessment.
      </section>
    </div>
  );
}
