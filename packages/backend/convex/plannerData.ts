import { allergenConflict } from "../lib/mealPlan";
import { clientIdentity } from "./auth";
import { v } from "convex/values";
import { ConvexError } from "convex/values";
import {
  internalQuery,
  internalMutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { published, readRecipe } from "./cookbook";
import { reviewedPortion } from "./nutrition";
import {
  recipePortion,
  nutrientGoals,
  scaleNutrients,
} from "@trinity/nutrition";

import { scope } from "./profileFields";
import { person, permitted } from "./dashboard";
import { selection } from "./ai/mealSelection";
export const options = internalQuery({
  args: selection,
  handler: async (ctx, args) => {
    const who = await clientIdentity(ctx);
    if (!who) throw new ConvexError("SIGN_IN");
    if (
      (!args.foods.length && !args.recipes.length) ||
      args.foods.length > 30 ||
      args.recipes.length > 8 ||
      args.excluded.length > 40
    )
      throw new ConvexError("SELECTION");
    const choices = [];
    for (const id of args.foods) {
      const row = await ctx.db.get(id);
      const food = row && (await published(ctx, row));
      if (!food) throw new ConvexError("SELECTION");
      choices.push({
        slot: "any",
        title: "",
        ingredients: [{ food, grams: 100 }],
        allergens: food.allergens,
      });
    }
    for (const id of args.recipes) {
      const record = await ctx.db.get(id);
      if (!record) throw new ConvexError("SELECTION");
      if ("owner" in record) {
        if (record.owner !== who.tokenIdentifier)
          throw new ConvexError("SELECTION");
        const dish = await readRecipe(ctx, record);
        if (!dish) throw new ConvexError("SELECTION");
        choices.push({
          slot: dish.mealType,
          title: dish.title,
          ingredients: dish.ingredients.map((i) => ({
            ...i,
            grams: i.grams / dish.servings,
          })),
          allergens: dish.allergens,
        });
      } else {
        if (
          record.reviewStatus !== "approved" ||
          !record.suitableFor.includes("adult") ||
          record.ingredients.length > 20
        )
          throw new ConvexError("SELECTION");
        const dish = await reviewedPortion(ctx, record);
        if (!dish) throw new ConvexError("SELECTION");
        const ingredients = [];
        for (const i of dish.ingredients) {
          const row = await ctx.db.get(i.foodId);
          const food = row && (await published(ctx, row));
          if (!food) throw new ConvexError("SELECTION");
          ingredients.push({ food, grams: i.grams / dish.servings });
        }
        choices.push({
          slot: dish.mealType,
          title: dish.title,
          ingredients,
          allergens: dish.allergens,
        });
      }
    }
    return choices.map((choice) => {
      const totals = recipePortion(choice.ingredients, 1);
      if (
        allergenConflict(
          [
            ...choice.allergens,
            ...choice.ingredients.flatMap((i) => i.food.allergens),
          ],
          args.excluded,
        ) ||
        Object.values(totals).some(
          (n) => n !== undefined && (!Number.isFinite(n) || n < 0),
        ) ||
        (args.goal !== "balanced" &&
          totals[nutrientGoals[args.goal]] === undefined)
      )
        throw new ConvexError("SELECTION");
      return { ...choice, totals };
    });
  },
});

type Schedule = NonNullable<Doc<"personalMenus">["schedule"]>;
async function hydrate(ctx: QueryCtx, schedule: Schedule) {
  const cache = new Map<
    string,
    NonNullable<Awaited<ReturnType<typeof published>>>
  >();
  const meals = [];
  for (const meal of schedule) {
    const ingredients = [];
    for (const i of meal.ingredients) {
      let food = cache.get(i.foodId);
      if (!food) {
        const row = await ctx.db.get(i.foodId);
        const value = row && (await published(ctx, row));
        if (!value) throw new ConvexError("SELECTION");
        food = value;
        cache.set(i.foodId, food);
      }
      if (food.version !== i.version || food.updatedAt !== i.updatedAt)
        throw new ConvexError("SELECTION");
      ingredients.push({ food, grams: i.grams });
    }
    meals.push({
      date: meal.date,
      slot: meal.slot,
      recipes: meal.recipes,
      ingredients,
      totals: recipePortion(ingredients, 1),
    });
  }
  return meals;
}
export const store = internalMutation({
  args: {
    profile: v.optional(scope),
    documents: v.array(v.string()),
    schedule: v.array(
      v.object({
        date: v.string(),
        slot: v.string(),
        recipes: v.array(v.string()),
        ingredients: v.array(
          v.object({
            foodId: v.id("foodCompositionEntries"),
            grams: v.number(),
            version: v.string(),
            updatedAt: v.number(),
          }),
        ),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const who = await clientIdentity(ctx);
    if (!who) throw new ConvexError("SIGN_IN");
    const { profile, ...menu } = args;
    if (profile) {
      const p = await person(ctx, profile.profileId);
      if (
        p.revision !== profile.revision ||
        !(await permitted(ctx, p._id, "opal"))
      )
        throw new ConvexError("PROFILE");
    }
    await hydrate(ctx, args.schedule);
    return ctx.db.insert("personalMenus", {
      owner: who.tokenIdentifier,
      title:
        args.schedule[0].date +
        " – " +
        args.schedule[args.schedule.length - 1].date,
      meals: [],
      ...menu,
      ...(profile ? { profileId: profile.profileId } : {}),
    });
  },
});
export const open = query({
  args: { id: v.id("personalMenus") },
  handler: async (ctx, { id }) => {
    const who = await clientIdentity(ctx);
    const menu = await ctx.db.get(id);
    if (!who || !menu || menu.owner !== who.tokenIdentifier) return null;
    try {
      if (menu.schedule)
        return {
          meals: await hydrate(ctx, menu.schedule),
          documents: menu.documents ?? [],
        };
      const meals = [];
      for (const item of menu.meals) {
        const row = await ctx.db.get(item.recipeId);
        const dish =
          row?.owner === who.tokenIdentifier && (await readRecipe(ctx, row));
        if (!dish) return null;
        meals.push({
          date: item.date,
          slot: dish.mealType,
          title: dish.title,
          ingredients: dish.ingredients.map((i) => ({
            ...i,
            grams: (i.grams * item.portions) / dish.servings,
          })),
          totals: scaleNutrients(dish.totals, item.portions),
        });
      }
      return { meals, documents: [] };
    } catch (error) {
      if (error instanceof ConvexError && error.data === "SELECTION")
        return null;
      throw error;
    }
  },
});
