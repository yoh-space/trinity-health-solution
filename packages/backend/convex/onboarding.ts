import { profiles, decisions, permitted, validateBirth } from "./dashboard";
import { internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { clientIdentity, requireClient } from "./auth";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

const serviceRequirementCatalog = [
  {
    service: "opal",
    version: "personalization-v2",
    title: "Ask Opal",
    fields: ["selectedPerson", "language", "opalConsent"],
    optionalFields: ["goals"],
    declineBehavior:
      "You can still browse learning content and request professional care.",
  },
  {
    service: "adultNutrition",
    version: "personalization-v2",
    title: "Nutrition calculator",
    fields: [
      "selectedPerson",
      "heightCm",
      "weightKg",
      "ageYears",
      "activity",
      "formulaSex",
    ],
    optionalFields: ["goals"],
    declineBehavior:
      "Without enough information, Trinity will not show a personalized estimate.",
  },
  {
    service: "mealPlanning",
    version: "personalization-v2",
    title: "Meal planning",
    fields: [
      "selectedPerson",
      "ageYears",
      "weightKg",
      "health",
      "goals",
      "allergies",
      "availableIngredients",
    ],
    optionalFields: ["budget", "recipes", "mealSlots"],
    declineBehavior:
      "You can use general recipes or request a plan from Trinity.",
  },
  {
    service: "infantFeeding",
    version: "personalization-v2",
    title: "Infant feeding",
    fields: ["selectedPerson", "birthDate", "feedingMethod"],
    optionalFields: ["feedingDifficulties", "allergies"],
    declineBehavior:
      "Unsafe or complex cases are directed to a qualified professional.",
  },
  {
    service: "counselling",
    version: "personalization-v2",
    title: "Counselling",
    fields: ["selectedPerson", "supportNeeded", "contactPreference"],
    optionalFields: ["wellbeingContext"],
    declineBehavior:
      "You can request direct support without sharing unrelated health details.",
  },
] as const;

export const serviceRequirements = query({
  args: {},
  returns: v.array(
    v.object({
      service: v.string(),
      version: v.string(),
      title: v.string(),
      fields: v.array(v.string()),
      optionalFields: v.array(v.string()),
      declineBehavior: v.string(),
    }),
  ),
  handler: async () =>
    serviceRequirementCatalog.map((requirement) => ({
      ...requirement,
      fields: [...requirement.fields],
      optionalFields: [...requirement.optionalFields],
    })),
});

function selfProfile(ctx: QueryCtx, owner: string) {
  return ctx.db
    .query("healthProfiles")
    .withIndex("by_owner_and_kind", (q) =>
      q.eq("owner", owner).eq("kind", "self"),
    )
    .unique();
}

function legacyProfile(ctx: QueryCtx, userId: string) {
  return ctx.db
    .query("onboardingProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
}

// Lazy migration runs in the same transaction as a legacy save. Never infer
// a birth date, diagnosis, child identity or permission to share with AI.
async function syncSelf(
  ctx: MutationCtx,
  owner: string,
  legacy: Doc<"onboardingProfiles"> | null,
  fromSave = false,
) {
  const existing = await selfProfile(ctx, owner);
  if (existing && (!fromSave || !legacy)) return existing._id;
  const now = Date.now();
  const profileId =
    existing?._id ??
    (await ctx.db.insert("healthProfiles", {
      owner,
      kind: "self",
      createdAt: now,
      updatedAt: now,
      needsReview: !!legacy,
    }));
  if (
    !legacy ||
    legacy.audience !== "myself" ||
    !Number.isFinite(legacy.consentedAt) ||
    legacy.consentedAt <= 0 ||
    !Number.isFinite(legacy.updatedAt) ||
    legacy.updatedAt <= 0
  )
    return profileId;
  const { ageYears, heightCm, weightKg, updatedAt, formulaSex } = legacy;
  const ageBand = getOpalAgeBand(legacy.age);
  const adult =
    ageBand &&
    ["age18to39", "age40to59", "age60plus"].includes(ageBand) &&
    !legacy.support.includes("pregnancy");
  const validAge =
    adult &&
    ageYears !== undefined &&
    Number.isInteger(ageYears) &&
    ageYears >= 18 &&
    ageYears <= 100 &&
    ageBand ===
      (ageYears < 40 ? "age18to39" : ageYears < 60 ? "age40to59" : "age60plus");
  await ctx.db.patch("healthProfiles", profileId, {
    revision: (existing?.revision ?? 0) + 1,
    legacySource: legacy._id,
    sourceUpdatedAt: updatedAt,
    updatedAt: now,
    needsReview: true,
    reportedAge: validAge ? ageYears : undefined,
    ageBand,
    formulaSex: adult ? formulaSex : undefined,
    activity: legacy.activity,
    // Once edited in the dashboard, older clients cannot restore stale preferences.
    goals: existing?.preferencesEdited ? existing.goals : legacy.goals,
    eatingPatterns: existing?.preferencesEdited
      ? existing.eatingPatterns
      : legacy.eatingPatterns,
  });
  if (
    adult &&
    heightCm !== undefined &&
    weightKg !== undefined &&
    heightCm >= 100 &&
    heightCm <= 250 &&
    weightKg >= 25 &&
    weightKg <= 300
  ) {
    const last = await ctx.db
      .query("healthMeasurements")
      .withIndex("by_profileId_and_recordedAt", (q) =>
        q.eq("profileId", profileId),
      )
      .order("desc")
      .first();
    if (
      last?.source !== "client" &&
      (last?.heightCm !== heightCm || last.weightKg !== weightKg)
    ) {
      await ctx.db.insert("healthMeasurements", {
        profileId,
        recordedAt: updatedAt,
        heightCm,
        weightKg,
        source: "onboarding",
      });
    }
  }
  await ctx.db.insert("consentRecords", {
    profileId,
    actor: owner,
    purpose: "storage",
    granted: true,
    recordedAt: legacy.consentedAt,
    version: "onboarding-v1",
  });
  return profileId;
}

export const ensureHealthProfile = mutation({
  args: {},
  returns: v.id("healthProfiles"),
  handler: async (ctx) => {
    const user = await requireClient(ctx);
    return syncSelf(
      ctx,
      user.tokenIdentifier,
      await legacyProfile(ctx, user.subject),
    );
  },
});

export const myHealthProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireClient(ctx);
    const profile = await selfProfile(ctx, user.tokenIdentifier);
    if (!profile) return null;
    const latestMeasurement = await ctx.db
      .query("healthMeasurements")
      .withIndex("by_profileId_and_recordedAt", (q) =>
        q.eq("profileId", profile._id),
      )
      .order("desc")
      .first();
    const { guided: _privateIntake, ...legacyView } = profile;
    return { profile: legacyView, latestMeasurement };
  },
});

const dependentRelationshipValidator = v.union(
  v.literal("child"),
  v.literal("adultDependent"),
  v.literal("caregiver"),
);

export const myCareProfiles = query({
  args: {},
  returns: v.array(
    v.object({
      id: v.id("healthProfiles"),
      kind: v.union(v.literal("self"), v.literal("dependent")),
      displayName: v.optional(v.string()),
      relationship: v.optional(v.string()),
      birthDate: v.optional(v.string()),
      authorizationStatus: v.optional(v.string()),
      updatedAt: v.number(),
    }),
  ),
  handler: profiles,
});

export const createDependent = mutation({
  args: {
    displayName: v.string(),
    relationship: dependentRelationshipValidator,
    birthDate: v.optional(v.string()),
    authorizationConfirmed: v.literal(true),
  },
  returns: v.id("healthProfiles"),
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    const displayName = args.displayName.trim();
    if (displayName.length < 2 || displayName.length > 80) {
      throw new Error("Enter a name between 2 and 80 characters.");
    }
    if (args.relationship === "child" && !args.birthDate) {
      throw new Error("A child's birth date is required.");
    }
    if (args.birthDate) validateBirth(args.birthDate, args.relationship);
    const dependents = await ctx.db
      .query("healthProfiles")
      .withIndex("by_owner_and_kind", (q) =>
        q.eq("owner", user.tokenIdentifier).eq("kind", "dependent"),
      )
      .take(100);
    if (dependents.length >= 100) throw Error("Family limit reached");
    const now = Date.now();
    return ctx.db.insert("healthProfiles", {
      owner: user.tokenIdentifier,
      kind: "dependent",
      displayName,
      relationship: args.relationship,
      authorizationStatus:
        args.relationship === "child" ? "guardianConfirmed" : "adultAuthorized",
      ...(args.birthDate ? { birthDate: args.birthDate } : {}),
      createdAt: now,
      updatedAt: now,
      needsReview: true,
    });
  },
});

const mealIdeaPreferenceIds = [
  "plantBased",
  "budget",
  "healthyEating",
  "familyMeals",
] as const;

const mealIdeaPreferenceValidator = v.union(
  v.literal("plantBased"),
  v.literal("budget"),
  v.literal("healthyEating"),
  v.literal("familyMeals"),
);
const opalAudienceValidator = v.union(
  v.literal("myself"),
  v.literal("child"),
  v.literal("family"),
  v.literal("caregiver"),
);
const opalAgeBandValidator = v.union(
  v.literal("under5"),
  v.literal("age5to17"),
  v.literal("age18to39"),
  v.literal("age40to59"),
  v.literal("age60plus"),
);
const opalGoalValidator = v.union(
  v.literal("healthyEating"),
  v.literal("familyMeals"),
);

function getOpalAudience(value: string) {
  switch (value) {
    case "myself":
    case "child":
    case "family":
    case "caregiver":
      return value;
    default:
      return undefined;
  }
}

export function getOpalAgeBand(value: string) {
  switch (value) {
    case "under5":
    case "age5to17":
    case "age18to39":
    case "age40to59":
    case "age60plus":
      return value;
    default:
      return undefined;
  }
}

export const getProfile = query({
  args: {},
  handler: async (ctx) => {
    const identity = await clientIdentity(ctx);
    if (!identity?.subject) return null;

    const current = await selfProfile(ctx, identity.tokenIdentifier);
    if (
      current &&
      (await decisions(ctx, current._id, "storage").first())?.granted === false
    )
      return null;
    const legacy = await legacyProfile(ctx, identity.subject);
    if (!current || legacy?.audience !== "myself") return legacy;
    const latest = await ctx.db
      .query("healthMeasurements")
      .withIndex("by_profileId_and_recordedAt", (q) =>
        q.eq("profileId", current._id),
      )
      .order("desc")
      .first();
    const corrected =
      latest?.source === "client" &&
      !legacy.support.includes("pregnancy") &&
      ["age18to39", "age40to59", "age60plus"].includes(legacy.age);
    return {
      ...legacy,
      goals: current.goals ?? legacy.goals,
      eatingPatterns: current.eatingPatterns ?? legacy.eatingPatterns,
      ...(corrected
        ? {
            heightCm: latest.heightCm,
            weightKg: latest.weightKg,
            bmi:
              Math.round(
                (latest.weightKg / (latest.heightCm / 100) ** 2) * 10,
              ) / 10,
          }
        : {}),
    };
  },
});

export const hasProfile = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const identity = await clientIdentity(ctx);
    if (!identity?.subject) return false;

    return Boolean(await aiProfile(ctx));
  },
});

async function aiProfile(ctx: QueryCtx) {
  const user = await requireClient(ctx);
  const p = await selfProfile(ctx, user.tokenIdentifier);
  if (!p || !(await permitted(ctx, p._id, "opal"))) return null;
  return p;
}

export const getMealIdeaPreferences = internalQuery({
  args: {},
  returns: v.object({
    hasProfile: v.boolean(),
    preferences: v.array(mealIdeaPreferenceValidator),
  }),
  handler: async (ctx) => {
    const profile = await aiProfile(ctx);
    if (!profile) return { hasProfile: false, preferences: [] };

    const allowedPreferences = new Set([
      ...(profile.eatingPatterns ?? []),
      ...(profile.goals ?? []),
    ]);
    if (profile.nutrition?.diet) {
      allowedPreferences.delete("plantBased");
      if (
        profile.nutrition.diet === "plantBased" ||
        profile.nutrition.diet === "fasting"
      )
        allowedPreferences.add("plantBased");
    }
    if (profile.nutrition?.budget) {
      allowedPreferences.delete("budget");
      if (profile.nutrition.budget === "economy")
        allowedPreferences.add("budget");
    }
    const preferences = mealIdeaPreferenceIds.filter((preference) =>
      allowedPreferences.has(preference),
    );

    return { hasProfile: true, preferences };
  },
});

export const getOpalProfileContext = internalQuery({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      audience: v.optional(opalAudienceValidator),
      ageBand: v.optional(opalAgeBandValidator),
      goals: v.array(opalGoalValidator),
    }),
  ),
  handler: async (ctx) => {
    const profile = await aiProfile(ctx);
    if (!profile) return null;

    const audience = getOpalAudience("myself");
    const ageBand = getOpalAgeBand(profile.ageBand ?? "");
    const selectedGoals = new Set(profile.goals);
    const goals = (["healthyEating", "familyMeals"] as const).filter((goal) =>
      selectedGoals.has(goal),
    );

    return {
      ...(audience ? { audience } : {}),
      ...(ageBand ? { ageBand } : {}),
      goals,
    };
  },
});

export const saveProfile = mutation({
  args: {
    consent: v.literal(true),
    audience: v.string(),
    age: v.string(),
    support: v.array(v.string()),
    generalSupport: v.boolean(),
    otherSupport: v.string(),
    meals: v.string(),
    activity: v.string(),
    eatingPatterns: v.array(v.string()),
    goals: v.array(v.string()),
    otherGoal: v.string(),
    consultation: v.string(),
    otherConsultation: v.string(),
    heightCm: v.optional(v.number()),
    weightKg: v.optional(v.number()),
    ageYears: v.optional(v.number()),
    formulaSex: v.optional(v.union(v.literal("male"), v.literal("female"))),
  },
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    const current = await selfProfile(ctx, user.tokenIdentifier);
    if (
      current &&
      (await decisions(ctx, current._id, "storage").first())?.granted === false
    )
      throw Error("Storage permission withdrawn");
    const userId = user.subject;
    const updatedAt = Date.now();
    const isAdult = ["age18to39", "age40to59", "age60plus"].includes(args.age);
    if (
      args.ageYears !== undefined &&
      (!Number.isInteger(args.ageYears) ||
        args.ageYears < 18 ||
        args.ageYears > 100 ||
        args.audience !== "myself" ||
        !isAdult ||
        args.support.includes("pregnancy"))
    ) {
      throw new Error(
        "Exact age is only accepted for an adult profile for yourself.",
      );
    }
    if (
      args.formulaSex !== undefined &&
      (args.audience !== "myself" ||
        !isAdult ||
        args.support.includes("pregnancy"))
    ) {
      throw new Error(
        "Equation choice is only accepted for an adult profile for yourself.",
      );
    }
    const bmiEligible =
      args.audience === "myself" &&
      isAdult &&
      !args.support.includes("pregnancy");

    let heightCm: number | undefined;
    let weightKg: number | undefined;
    let bmi: number | undefined;
    if (
      bmiEligible &&
      args.heightCm !== undefined &&
      args.weightKg !== undefined
    ) {
      if (
        !Number.isFinite(args.heightCm) ||
        !Number.isFinite(args.weightKg) ||
        args.heightCm < 100 ||
        args.heightCm > 250 ||
        args.weightKg < 25 ||
        args.weightKg > 300
      ) {
        throw new Error("Height or weight is outside the accepted range");
      }
      heightCm = args.heightCm;
      weightKg = args.weightKg;
      const heightM = args.heightCm / 100;
      bmi = Math.round((args.weightKg / (heightM * heightM)) * 10) / 10;
    }
    const ageYears =
      args.audience === "myself" &&
      isAdult &&
      !args.support.includes("pregnancy") &&
      args.ageYears !== undefined &&
      Number.isInteger(args.ageYears) &&
      args.ageYears >= 18 &&
      args.ageYears <= 100
        ? args.ageYears
        : undefined;
    const formulaSex =
      args.audience === "myself" &&
      isAdult &&
      !args.support.includes("pregnancy")
        ? args.formulaSex
        : undefined;

    const profile = {
      userId,
      audience: args.audience,
      age: args.age,
      support: args.support,
      generalSupport: args.generalSupport,
      otherSupport: args.otherSupport,
      meals: args.meals,
      activity: args.activity,
      eatingPatterns: args.eatingPatterns,
      goals: args.goals,
      otherGoal: args.otherGoal,
      consultation: args.consultation,
      otherConsultation: args.otherConsultation,
      ...(heightCm !== undefined && weightKg !== undefined && bmi !== undefined
        ? { heightCm, weightKg, bmi }
        : {}),
      ...(ageYears !== undefined ? { ageYears } : {}),
      ...(formulaSex !== undefined ? { formulaSex } : {}),
      consentedAt: updatedAt,
      updatedAt,
    };

    const existing = await ctx.db
      .query("onboardingProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
    const id =
      existing?._id ?? (await ctx.db.insert("onboardingProfiles", profile));
    if (existing) await ctx.db.replace("onboardingProfiles", id, profile);
    await syncSelf(
      ctx,
      user.tokenIdentifier,
      await ctx.db.get("onboardingProfiles", id),
      true,
    );
    return id;
  },
});

export const canUseCare = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => Boolean(await clientIdentity(ctx)),
});
