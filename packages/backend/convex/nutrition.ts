import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  getInfantAgeBand,
  parseDateOnly,
  selectRecipesForMealPlan,
} from "@trinity/nutrition";

const languageValidator = v.union(v.literal("en"), v.literal("am"));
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

function assertDateRange(startDate: string, endDate: string) {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (end < start) throw new Error("NUTRITION_INVALID_DATE_RANGE");
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (days > 31) throw new Error("NUTRITION_DATE_RANGE_TOO_LARGE");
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
          .withIndex("by_reviewStatus_mealType", (q) => q.eq("reviewStatus", "approved"))
          .collect();

    return args.audience
      ? recipes.filter((recipe) => recipe.suitableFor.includes(args.audience!))
      : recipes;
  },
});

export const listApprovedInfantPlans = query({
  args: { ageBand: v.optional(ageBandValidator) },
  handler: async (ctx, args) => {
    if (args.ageBand) {
      return await ctx.db
        .query("infantFeedingPlans")
        .withIndex("by_ageBand_reviewStatus", (q) =>
          q.eq("ageBand", args.ageBand!).eq("reviewStatus", "approved"),
        )
        .collect();
    }

    return await ctx.db
      .query("infantFeedingPlans")
      .filter((q) => q.eq(q.field("reviewStatus"), "approved"))
      .collect();
  },
});

export const getApprovedInfantPlanForBirthDate = query({
  args: { birthDate: v.string(), today: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const ageBand = getInfantAgeBand(
      args.birthDate,
      args.today ? parseDateOnly(args.today) : new Date(),
    );
    const plans = await ctx.db
      .query("infantFeedingPlans")
      .withIndex("by_ageBand_reviewStatus", (q) =>
        q.eq("ageBand", ageBand).eq("reviewStatus", "approved"),
      )
      .collect();
    return { ageBand, plan: plans[0] ?? null };
  },
});

export const createMealPlan = mutation({
  args: {
    title: v.string(),
    language: languageValidator,
    startDate: v.string(),
    endDate: v.string(),
    audience: audienceValidator,
    goals: v.array(v.string()),
    excludedAllergens: v.array(v.string()),
    excludedFoods: v.array(v.string()),
    sourceVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    assertDateRange(args.startDate, args.endDate);
    if (!args.title.trim() || args.title.length > 120) {
      throw new Error("NUTRITION_INVALID_PLAN_TITLE");
    }
    if (args.goals.length > 8 || args.excludedAllergens.length > 12 || args.excludedFoods.length > 30) {
      throw new Error("NUTRITION_INVALID_PLAN_FILTERS");
    }

    const now = Date.now();
    return await ctx.db.insert("mealPlans", {
      userId,
      title: args.title.trim(),
      language: args.language,
      startDate: args.startDate,
      endDate: args.endDate,
      audience: args.audience,
      goals: args.goals,
      excludedAllergens: args.excludedAllergens,
      excludedFoods: args.excludedFoods,
      sourceVersion: args.sourceVersion,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const generateMealPlan = mutation({
  args: {
    title: v.string(),
    language: languageValidator,
    startDate: v.string(),
    endDate: v.string(),
    audience: audienceValidator,
    goals: v.array(v.string()),
    excludedAllergens: v.array(v.string()),
    excludedFoods: v.array(v.string()),
    sourceVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    assertDateRange(args.startDate, args.endDate);
    if (!args.title.trim() || args.title.length > 120) {
      throw new Error("NUTRITION_INVALID_PLAN_TITLE");
    }
    if (args.goals.length > 8 || args.excludedAllergens.length > 12 || args.excludedFoods.length > 30) {
      throw new Error("NUTRITION_INVALID_PLAN_FILTERS");
    }

    const recipes = await ctx.db
      .query("recipes")
      .withIndex("by_reviewStatus_mealType", (q) => q.eq("reviewStatus", "approved"))
      .collect();
    const selections = selectRecipesForMealPlan(
      recipes.map((recipe) => ({
        id: recipe._id,
        slug: recipe.slug,
        mealType: recipe.mealType,
        suitableFor: recipe.suitableFor,
        allergens: recipe.allergens,
        ncdTags: recipe.ncdTags,
        ingredientFoodIds: recipe.ingredients.map((ingredient) => ingredient.foodId),
      })),
      {
        startDate: args.startDate,
        endDate: args.endDate,
        audience: args.audience,
        goals: args.goals,
        excludedAllergens: args.excludedAllergens,
        excludedFoods: args.excludedFoods,
      },
    );

    const recipeById = new Map<string, (typeof recipes)[number]>(
      recipes.map((recipe) => [recipe._id, recipe]),
    );
    const now = Date.now();
    const planId = await ctx.db.insert("mealPlans", {
      userId,
      title: args.title.trim(),
      language: args.language,
      startDate: args.startDate,
      endDate: args.endDate,
      audience: args.audience,
      goals: args.goals,
      excludedAllergens: args.excludedAllergens,
      excludedFoods: args.excludedFoods,
      sourceVersion: args.sourceVersion,
      status: "saved",
      createdAt: now,
      updatedAt: now,
    });

    const generatedMeals = selections.map((selection) => {
      const recipe = recipeById.get(selection.recipeId);
      if (!recipe) throw new Error("NUTRITION_RECIPE_NOT_FOUND");
      return { selection, recipe };
    });

    for (const { selection, recipe } of generatedMeals) {
      await ctx.db.insert("mealPlanItems", {
        planId,
        date: selection.date,
        mealType: selection.mealType,
        recipeId: recipe._id,
        servings: recipe.servings,
        substitutions: [],
        nutrientTotals: recipe.nutrientTotals,
        createdAt: now,
        updatedAt: now,
      });
    }

    return {
      planId,
      itemCount: generatedMeals.length,
      meals: generatedMeals.map(({ selection, recipe }) => ({
        date: selection.date,
        mealType: selection.mealType,
        title: recipe.title,
        titleAm: recipe.titleAm,
        nutrientTotals: recipe.nutrientTotals,
      })),
    };
  },
});

export const getMyMealPlan = query({
  args: { planId: v.id("mealPlans") },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    const plan = await ctx.db.get(args.planId);
    if (!plan || plan.userId !== userId) throw new Error("NUTRITION_PLAN_NOT_FOUND");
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
    if (!plan || plan.userId !== userId) throw new Error("NUTRITION_PLAN_NOT_FOUND");
    await ctx.db.patch(args.planId, { status: "archived", updatedAt: Date.now() });
  },
});

export const replaceMealPlanItem = mutation({
  args: {
    itemId: v.id("mealPlanItems"),
    recipeId: v.id("recipes"),
    servings: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = requireUserId(await ctx.auth.getUserIdentity());
    if (!Number.isInteger(args.servings) || args.servings <= 0 || args.servings > 20) {
      throw new Error("NUTRITION_INVALID_SERVINGS");
    }
    const item = await ctx.db.get(args.itemId);
    const recipe = await ctx.db.get(args.recipeId);
    if (!item || !recipe || recipe.reviewStatus !== "approved") {
      throw new Error("NUTRITION_RECIPE_NOT_FOUND");
    }
    const plan = await ctx.db.get(item.planId);
    if (!plan || plan.userId !== userId || plan.status === "archived") {
      throw new Error("NUTRITION_PLAN_NOT_FOUND");
    }
    if (recipe.allergens.some((allergen) => plan.excludedAllergens.includes(allergen))) {
      throw new Error("NUTRITION_ALLERGEN_CONFLICT");
    }
    if (recipe.ingredients.some((ingredient) => plan.excludedFoods.includes(ingredient.foodId))) {
      throw new Error("NUTRITION_FOOD_CONFLICT");
    }

    const factor = args.servings / recipe.servings;
    const nutrientTotals = Object.fromEntries(
      Object.entries(recipe.nutrientTotals).map(([key, value]) => [key, value === undefined ? undefined : value * factor]),
    ) as typeof recipe.nutrientTotals;
    await ctx.db.patch(args.itemId, {
      recipeId: args.recipeId,
      servings: args.servings,
      nutrientTotals,
      substitutions: [],
      updatedAt: Date.now(),
    });
  },
});
