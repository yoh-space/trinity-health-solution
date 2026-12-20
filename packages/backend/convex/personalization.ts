import { getInfantAgeBand, parseDateOnly } from "@trinity/nutrition";
import { guides, availableGuides } from "../lib/guides";
import { v, type Infer } from "convex/values";
import {
  internalQuery,
  query,
  mutation,
  type QueryCtx,
} from "./_generated/server";
import {
  ageAt,
  person,
  permitted,
  decisions,
  writable,
  measurements,
} from "./dashboard";
import { intake, scope, sharedFields } from "./profileFields";
import { allergens, choices } from "../lib/profileOptions";
import { requireClient, staffAccess } from "./auth";
import type { Id } from "./_generated/dataModel";
import { count } from "./serviceMetrics";
import { getOpalAgeBand } from "./onboarding";
import { published } from "./cookbook";

const target = { profileId: v.id("healthProfiles") };
function draft(ctx: QueryCtx, id: Id<"healthProfiles">) {
  return ctx.db
    .query("intakeDrafts")
    .withIndex("by_profileId", (q) => q.eq("profileId", id))
    .unique();
}
export function validateAnswers(a: Infer<typeof intake>, child: boolean) {
  for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
    if (
      a[key] !== undefined &&
      (!Object.prototype.hasOwnProperty.call(choices[key], a[key]) ||
        (child
          ? ["activity", "sex", "health"].includes(key)
          : key === "feeding"))
    )
      throw Error("Invalid selection");
  }
  if (
    a.allergens.some(
      (x) => !Object.prototype.hasOwnProperty.call(allergens, x),
    ) ||
    new Set(a.allergens).size !== a.allergens.length ||
    (a.allergens.includes("none") && a.allergens.length > 1)
  )
    throw Error("Check allergies");
}
export const progress = query({
  args: target,
  handler: async (ctx, { profileId }) => {
    const p = await person(ctx, profileId);
    if (!(await decisions(ctx, p._id, "storage").first())?.granted) return null;
    const pending = await draft(ctx, profileId);
    const revision = p.revision ?? 0;
    return {
      revision,
      child: p.relationship === "child",
      saved: p.nutrition,
      draft: pending?.answers,
      version: pending?.version ?? 0,
    };
  },
});
export const saveIntake = mutation({
  args: {
    ...scope.fields,
    answers: intake,
    version: v.number(),
    finish: v.boolean(),
  },
  handler: async (ctx, { profileId, revision, answers, version, finish }) => {
    const p = await writable(ctx, profileId, revision);
    validateAnswers(answers, p.relationship === "child");
    const pending = await draft(ctx, profileId);
    if ((pending?.version ?? 0) !== version) throw Error("Draft changed");
    const updatedAt = Date.now();
    await count(ctx, finish ? "intakeSaved" : "draftSaved");
    if (finish) {
      await ctx.db.patch("healthProfiles", profileId, {
        nutrition: answers,
        revision: revision + 1,
        updatedAt,
        needsReview: true,
      });
      if (pending) await ctx.db.delete("intakeDrafts", pending._id);
    } else {
      const row = {
        profileId,
        revision,
        answers,
        version: version + 1,
        updatedAt,
      };
      if (pending) await ctx.db.replace("intakeDrafts", pending._id, row);
      else await ctx.db.insert("intakeDrafts", row);
    }
  },
});
export const savePantry = mutation({
  args: { ...scope.fields, foods: v.array(v.id("foodCompositionEntries")) },
  handler: async (ctx, { foods, revision, profileId }) => {
    const current = await writable(ctx, profileId, revision);
    if (current.kind !== "self") throw Error("Self profile required");
    if (foods.length > 30 || new Set(foods).size !== foods.length)
      throw Error("Invalid pantry");
    for (const id of foods) {
      const row = await ctx.db.get("foodCompositionEntries", id);
      if (!row || !(await published(ctx, row))) throw Error("Unavailable food");
    }
    await ctx.db.patch("healthProfiles", profileId, {
      pantry: foods,
      updatedAt: Date.now(),
      revision: revision + 1,
    });
  },
});
export const opalContext = internalQuery({
  args: {
    ...scope.fields,
    today: v.string(),
    nutrition: v.boolean(),
    feeding: v.optional(v.boolean()),
  },
  handler: async (ctx, { profileId, revision, today, nutrition, feeding }) => {
    const p = await person(ctx, profileId);
    if (
      (p.revision ?? 0) !== revision ||
      !(await permitted(ctx, profileId, "opal"))
    )
      return null;
    const age = p.birthDate ? ageAt(p.birthDate, today) : undefined;
    const ageBand =
      age === undefined
        ? getOpalAgeBand(p.ageBand ?? "")
        : age < 5
          ? "under5"
          : age < 18
            ? "age5to17"
            : age < 40
              ? "age18to39"
              : age < 60
                ? "age40to59"
                : "age60plus";
    const audience =
      p.kind === "self"
        ? "myself"
        : p.relationship === "child"
          ? "child"
          : "caregiver";
    const goals = nutrition
      ? (["healthyEating", "familyMeals"] as const).filter((g) =>
          p.goals?.includes(g),
        )
      : [];
    // Only enumerated values can enter the model. Never include free text or exact dates.
    const child = p.relationship === "child";
    const n = nutrition && (!feeding || child) ? p.nutrition : undefined;
    const feedingStage =
      feeding &&
      child &&
      p.birthDate &&
      age !== undefined &&
      age >= 0 &&
      age < 5
        ? getInfantAgeBand(p.birthDate, parseDateOnly(today))
        : undefined;
    return {
      audience,
      feedingStage,
      ageBand,
      goals,
      ...(n
        ? {
            health: n.health,
            diet: n.diet,
            feeding: n.feeding,
            allergies: n.allergens,
          }
        : {}),
    } as const;
  },
});
export const mealContext = internalQuery({
  args: scope.fields,
  handler: async (ctx, args) => {
    const p = await person(ctx, args.profileId);
    if (
      p.kind !== "self" ||
      p.revision !== args.revision ||
      !(await permitted(ctx, p._id, "opal"))
    )
      throw Error("Review your profile permissions");
    return { answers: p.nutrition, birthDate: p.birthDate };
  },
});

const requestType = v.union(v.literal("clinical"), v.literal("counselling"));
export const approval = v.object({
  ...scope.fields,
  service: v.optional(v.string()),
  fields: sharedFields,
});
export async function preview(
  ctx: QueryCtx,
  profileId: Id<"healthProfiles">,
  type: "clinical" | "counselling",
  service?: string,
) {
  const p = await person(ctx, profileId);
  if (!(await permitted(ctx, p._id, "consultation"))) return null;
  const fields: { label: string; value: string }[] = [];
  function add(label: string, value?: string) {
    if (value) fields.push({ label, value });
  }
  add("Relationship", p.relationship ?? p.kind);
  add("Preferred language", p.language);
  if (type === "clinical") {
    const last = await measurements(ctx, profileId).first();
    add("Birth date", p.birthDate);
    if (last) {
      add("Height", last.heightCm + " cm");
      add("Weight", last.weightKg + " kg");
      add("Recorded", new Date(last.recordedAt).toISOString().slice(0, 10));
    }
    const n = p.nutrition;
    const describe = (map: Record<string, string[]>, value?: string) =>
      value ? map[value]?.[0] : undefined;
    add("Reported health", describe(choices.health, n?.health));
    add(
      "Reported allergies",
      n?.allergens.map((a) => describe(allergens, a)).join(", "),
    );
    add("Feeding", describe(choices.feeding, n?.feeding));
  }
  if (service !== undefined) {
    if (!availableGuides(type, p.relationship === "child").includes(service))
      return null;
    const entry = p.guided?.find((e) => e.service === service);
    if (!entry) return null;
    const guide = guides[service];
    add("Service", guide.name[0]);
    add("Answers saved", new Date(entry.updatedAt).toISOString().slice(0, 10));
    for (const q of guide.questions) {
      const label = q.options[entry.answers[q.key]];
      if (!label) return null;
      add(q.title[0], label[0]);
    }
  }
  return { profileId, revision: p.revision ?? 0, fields };
}
export const previewRequest = query({
  args: { ...target, requestType, service: v.optional(v.string()) },
  handler: (ctx, a) => preview(ctx, a.profileId, a.requestType, a.service),
});
async function assigned(ctx: QueryCtx, requestId: Id<"careRequests">) {
  const user = await requireClient(ctx);
  const r = await ctx.db.get("careRequests", requestId);
  const role = (await staffAccess(ctx, user)).role;
  if (
    !r ||
    r.status === "closed" ||
    r.assignedTo !== user.subject ||
    role !== (r.requestType === "clinical" ? "clinician" : "counselor")
  )
    return null;
  return user.tokenIdentifier;
}
export const openSnapshot = mutation({
  args: { requestId: v.id("careRequests") },
  handler: async (ctx, { requestId }) => {
    const staff = await assigned(ctx, requestId);
    if (!staff) throw Error("Assigned practitioner required");
    return ctx.db.insert("snapshotAccess", {
      staff,
      requestId,
      openedAt: Date.now(),
    });
  },
});
export const readSnapshot = query({
  args: { accessId: v.id("snapshotAccess") },
  handler: async (ctx, { accessId }) => {
    const event = await ctx.db.get("snapshotAccess", accessId);
    if (!event || (await assigned(ctx, event.requestId)) !== event.staff)
      return null;
    const s = await ctx.db
      .query("careSnapshots")
      .withIndex("by_requestId", (q) => q.eq("requestId", event.requestId))
      .unique();
    return s ? { fields: s.fields, approvedAt: s.approvedAt } : null;
  },
});
