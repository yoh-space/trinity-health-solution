import { v } from "convex/values";
export const intake = v.object({
  health: v.optional(v.string()),
  diet: v.optional(v.string()),
  budget: v.optional(v.string()),
  feeding: v.optional(v.string()),
  sex: v.optional(v.string()),
  activity: v.optional(v.string()),
  allergens: v.array(v.string()),
});
export const scope = v.object({
  profileId: v.id("healthProfiles"),
  revision: v.number(),
});
export const sharedFields = v.array(
  v.object({ label: v.string(), value: v.string() }),
);
