import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { parseDateOnly, recipePortion } from "@trinity/nutrition";
import { query, mutation, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

async function ownerId(ctx: Pick<QueryCtx, "auth">) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw Error("NUTRITION_SIGN_IN_REQUIRED");
  return identity.tokenIdentifier;
}

async function published(ctx: QueryCtx, food: Doc<"foodCompositionEntries">) {
  if (food.status !== "approved") return null;
  const source = await ctx.db.get(food.sourceId);
  if (!source || source.status !== "approved") return null;
  const {
    _id,
    canonicalName,
    nameAm,
    aliases,
    foodGroup,
    basis,
    servingLabel,
    servingGrams,
    energyKcal,
    proteinG,
    carbohydrateG,
    fatG,
    fiberG,
    sodiumMg,
    addedSugarG,
    allergens,
    updatedAt,
  } = food;
  if (basis === "perServing" && !(servingGrams && servingGrams > 0))
    return null;
  return {
    _id,
    canonicalName,
    nameAm,
    aliases,
    foodGroup,
    basis,
    servingLabel,
    servingGrams,
    energyKcal,
    proteinG,
    carbohydrateG,
    fatG,
    fiberG,
    sodiumMg,
    addedSugarG,
    allergens,
    updatedAt,
    version: source.version,
    source: source.name,
  };
}
export const foods = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const result = await ctx.db
      .query("foodCompositionEntries")
      .withIndex("by_status_foodGroup", (q) => q.eq("status", "approved"))
      .paginate(args.paginationOpts);
    const rows = await Promise.all(
      result.page.map((food) => published(ctx, food)),
    );
    return { ...result, page: rows.filter((row) => row !== null) };
  },
});

type Ingredient = Doc<"personalRecipes">["ingredients"][number];
async function resolveIngredients(ctx: QueryCtx, items: Ingredient[]) {
  const rows = await Promise.all(
    items.map(async (item) => {
      const entry = await ctx.db.get(item.foodId);
      const food = entry && (await published(ctx, entry));
      if (
        !food ||
        food.updatedAt !== item.updatedAt ||
        food.version !== item.version
      )
        return null;
      return { food, grams: item.grams };
    }),
  );
  return rows.filter((row) => row !== null);
}

export const saveRecipe = mutation({
  args: {
    title: v.string(),
    servings: v.number(),
    mealType: v.union(
      v.literal("breakfast"),
      v.literal("lunch"),
      v.literal("dinner"),
      v.literal("snack"),
    ),
    ingredients: v.array(
      v.object({
        foodId: v.id("foodCompositionEntries"),
        grams: v.number(),
        version: v.string(),
        updatedAt: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const owner = await ownerId(ctx);
    const { title, ingredients, servings } = args;
    if (
      !title.trim() ||
      title.length > 100 ||
      !ingredients.length ||
      ingredients.length > 20 ||
      !(servings >= 1 && servings <= 100) ||
      ingredients.some((item) => !(item.grams > 0 && item.grams <= 100000))
    )
      throw Error("INVALID_RECIPE");
    const rows = await resolveIngredients(ctx, ingredients);
    if (rows.length !== ingredients.length) throw Error("FOOD_REVIEW_CHANGED");
    recipePortion(rows, servings);
    return ctx.db.insert("personalRecipes", {
      ...args,
      owner,
      title: title.trim(),
    });
  },
});

async function readRecipe(ctx: QueryCtx, recipe: Doc<"personalRecipes">) {
  const ingredients = await resolveIngredients(ctx, recipe.ingredients);
  if (ingredients.length !== recipe.ingredients.length) return null;
  return {
    id: recipe._id,
    title: recipe.title,
    mealType: recipe.mealType,
    servings: recipe.servings,
    ingredients,
    totals: recipePortion(ingredients, recipe.servings),
    foodIds: ingredients.map((i) => i.food._id),
    allergens: [...new Set(ingredients.flatMap((i) => i.food.allergens))],
  };
}
export const recipes = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const owner = await ownerId(ctx);
    const result = await ctx.db
      .query("personalRecipes")
      .withIndex("by_owner", (q) => q.eq("owner", owner))
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...result,
      page: await Promise.all(
        result.page.map(async (recipe) => ({
          id: recipe._id,
          title: recipe.title,
          recipe: await readRecipe(ctx, recipe),
        })),
      ),
    };
  },
});
export const saveMenu = mutation({
  args: {
    title: v.string(),
    meals: v.array(
      v.object({
        date: v.string(),
        recipeId: v.id("personalRecipes"),
        portions: v.number(),
      }),
    ),
  },
  handler: async (ctx, { title, meals }) => {
    const owner = await ownerId(ctx);
    if (
      !title.trim() ||
      title.length > 100 ||
      !meals.length ||
      meals.length > 124
    )
      throw Error("INVALID_MENU");
    const recipes = new Map<Id<"personalRecipes">, Doc<"personalRecipes">>();
    const slots = new Set<string>();
    for (const meal of meals) {
      parseDateOnly(meal.date);
      if (!(meal.portions > 0 && meal.portions <= 100))
        throw Error("INVALID_PORTION");
      let recipe = recipes.get(meal.recipeId);
      if (!recipe) {
        const record = await ctx.db.get(meal.recipeId);
        if (
          !record ||
          record.owner !== owner ||
          !(await readRecipe(ctx, record))
        )
          throw Error("RECIPE_UNAVAILABLE");
        recipes.set(meal.recipeId, record);
        recipe = record;
      }
      const slot = meal.date + recipe.mealType;
      if (slots.has(slot)) throw Error("DUPLICATE_SLOT");
      slots.add(slot);
    }
    return ctx.db.insert("personalMenus", {
      owner,
      title: title.trim(),
      meals,
    });
  },
});
export const menus = query({
  args: {},
  handler: async (ctx) => {
    const owner = await ownerId(ctx);
    return ctx.db
      .query("personalMenus")
      .withIndex("by_owner", (q) => q.eq("owner", owner))
      .order("desc")
      .take(20);
  },
});
export const remove = mutation({
  args: { id: v.union(v.id("personalRecipes"), v.id("personalMenus")) },
  handler: async (ctx, { id }) => {
    const owner = await ownerId(ctx);
    const item = await ctx.db.get(id);
    if (!item || item.owner !== owner) throw Error("NOT_FOUND");
    await ctx.db.delete(id);
  },
});
