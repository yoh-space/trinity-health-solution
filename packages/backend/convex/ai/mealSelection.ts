import { v } from "convex/values";
export const selection = {
  foods: v.array(v.id("foodCompositionEntries")),
  recipes: v.array(v.union(v.id("personalRecipes"), v.id("recipes"))),
  excluded: v.array(v.string()),
  goal: v.union(
    v.literal("balanced"),
    v.literal("lowerSodium"),
    v.literal("lowerAddedSugar"),
    v.literal("highFiber"),
  ),
};
