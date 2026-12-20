import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { person, writable, decisions } from "./dashboard";
import { guides, availableGuides } from "../lib/guides";
import { scope } from "./profileFields";
const args = { profileId: scope.fields.profileId, service: v.string() };
export const load = query({
  args,
  handler: async (ctx, { profileId, service }) => {
    const p = await person(ctx, profileId);
    if (
      !Object.prototype.hasOwnProperty.call(guides, service) ||
      !(await decisions(ctx, profileId, "storage").first())?.granted
    )
      return null;
    return {
      revision: p.revision ?? 0,
      entry: p.guided?.find((e) => e.service === service),
    };
  },
});
export const save = mutation({
  args: {
    ...args,
    revision: v.number(),
    answers: v.record(v.string(), v.string()),
  },
  handler: async (ctx, { profileId, revision, answers, service }) => {
    const p = await writable(ctx, profileId, revision);
    if (
      !availableGuides("counselling", p.relationship === "child").includes(
        service,
      )
    )
      throw Error("Unsupported service");
    for (const [key, value] of Object.entries(answers)) {
      const q = guides[service].questions.find((item) => item.key === key);
      if (!q || !Object.prototype.hasOwnProperty.call(q.options, value))
        throw Error("Invalid answer");
    }
    const guided = (p.guided ?? []).filter((e) => e.service !== service);
    const updatedAt = Date.now();
    if (Object.keys(answers).length)
      guided.push({ service, answers, updatedAt });
    await ctx.db.patch("healthProfiles", profileId, {
      guided,
      revision: revision + 1,
      updatedAt,
    });
  },
});
