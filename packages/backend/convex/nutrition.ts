import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import {
  getInfantAgeBand,
  parseDateOnly,
  recipePortion,
} from "@trinity/nutrition";

const ageBandValidator = v.union(
  v.literal("under6m"),
  v.literal("6to8m"),
  v.literal("9to11m"),
  v.literal("12to23m"),
  v.literal("2to5y"),
);
const mealTypeValidator = v.union(
  v.literal("breakfast"),
  v.literal("lunch"),
  v.literal("dinner"),
  v.literal("snack"),
);
const audienceValidator = v.union(
  v.literal("family"),
  v.literal("adult"),
  v.literal("adolescent"),
  v.literal("child"),
  v.literal("pregnantAdult"),
);

function requireUserId(identity: { subject?: string } | null): string {
  if (!identity?.subject) throw new Error("NUTRITION_SIGN_IN_REQUIRED");
  return identity.subject;
}

export const listApprovedRecipes = query({
  args: {
    mealType: v.optional(mealTypeValidator),
    audience: v.optional(audienceValidator),
  },
  handler: async (ctx, args) => {
    const recipes = args.mealType
      ? await ctx.db
          .query("recipes")
          .withIndex("by_reviewStatus_mealType", (q) =>
            q.eq("reviewStatus", "approved").eq("mealType", args.mealType!),
          )
          .collect()
      : await ctx.db
          .query("recipes")
          .withIndex("by_reviewStatus_mealType", (q) =>
            q.eq("reviewStatus", "approved"),
          )
          .collect();

    return args.audience
      ? recipes.filter((recipe) => recipe.suitableFor.includes(args.audience!))
      : recipes;
  },
});

async function approvedFeeding(
  ctx: QueryCtx,
  band: Doc<"infantFeedingPlans">["ageBand"],
) {
  const plans = await ctx.db
    .query("infantFeedingPlans")
    .withIndex("by_ageBand_reviewStatus", (q) =>
      q.eq("ageBand", band).eq("reviewStatus", "approved"),
    )
    .order("desc")
    .take(50);
  const result = [];
  for (const plan of plans) {
    const source = await ctx.db.get(plan.sourceId);
    if (source?.status === "approved") result.push(plan);
  }
  return result.sort((a, b) => b.updatedAt - a.updatedAt);
}

export const listApprovedInfantPlans = query({
  args: { ageBand: v.optional(ageBandValidator) },
  handler: async (ctx, args) => {
    if (args.ageBand) return approvedFeeding(ctx, args.ageBand);
    const bands = ["under6m", "6to8m", "9to11m", "12to23m", "2to5y"] as const;
    return (
      await Promise.all(bands.map((band) => approvedFeeding(ctx, band)))
    ).flat();
  },
});

export const getApprovedInfantPlanForBirthDate = query({
  args: { birthDate: v.string(), today: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const ageBand = getInfantAgeBand(
      args.birthDate,
      args.today ? parseDateOnly(args.today) : new Date(),
    );
    const plans = await approvedFeeding(ctx, ageBand);
    return { ageBand, plan: plans[0] ?? null };
  },
});

// Recheck source and food approval at use time. A recipe can outlive its source.
export async function reviewedPortion(ctx: QueryCtx, recipe: Doc<"recipes">) {
  const source = await ctx.db.get(recipe.sourceId);
  if (
    source?.status !== "approved" ||
    !recipe.ingredients.length ||
    !Number.isInteger(recipe.servings) ||
    recipe.servings < 1
  )
    return null;
  const ingredients = [];
  const allergens = new Set(recipe.allergens);
  for (const item of recipe.ingredients) {
    const food = await ctx.db.get(item.foodId);
    if (
      food?.status !== "approved" ||
      food.sourceId !== source._id ||
      !Number.isFinite(item.grams) ||
      item.grams <= 0
    )
      return null;
    ingredients.push({ food, grams: item.grams });
    for (const allergen of food.allergens) allergens.add(allergen);
  }
  return {
    ...recipe,
    allergens: [...allergens],
    version: source.name + " " + source.version,
    nutrientTotals: recipePortion(ingredients, recipe.servings),
  };
}

export const getMyMealPlan = query({
  args: { planId: v.id("mealPlans") },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    const plan = await ctx.db.get(args.planId);
    if (!plan || plan.userId !== userId)
      throw new Error("NUTRITION_PLAN_NOT_FOUND");
    const items = await ctx.db
      .query("mealPlanItems")
      .withIndex("by_planId_date", (q) => q.eq("planId", args.planId))
      .collect();
    return { plan, items };
  },
});

export const listMyMealPlans = query({
  args: {},
  handler: async (ctx) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    return await ctx.db
      .query("mealPlans")
      .withIndex("by_userId_startDate", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const archiveMealPlan = mutation({
  args: { planId: v.id("mealPlans") },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    const plan = await ctx.db.get(args.planId);
    if (!plan || plan.userId !== userId)
      throw new Error("NUTRITION_PLAN_NOT_FOUND");
    await ctx.db.patch(args.planId, {
      status: "archived",
      updatedAt: Date.now(),
    });
  },
});
