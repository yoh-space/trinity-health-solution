import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireClient } from "./auth";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const purposeValidator = v.union(
  v.literal("storage"),
  v.literal("opal"),
  v.literal("consultation"),
);

const profileId = v.id("healthProfiles");

async function ownedProfile(ctx: QueryCtx, id: Id<"healthProfiles">, owner: string) {
  const profile = await ctx.db.get(id);
  if (!profile || profile.owner !== owner) throw new Error("Profile access denied.");
  return profile;
}

export const listProfiles = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireClient(ctx);
    const profiles = await ctx.db
      .query("healthProfiles")
      .withIndex("by_owner_and_kind", (q) => q.eq("owner", user.tokenIdentifier))
      .collect();
    return profiles.map((profile) => ({
      id: profile._id,
      kind: profile.kind,
      displayName: profile.displayName,
      relationship: profile.relationship,
      birthDate: profile.birthDate,
      authorizationStatus: profile.authorizationStatus,
      updatedAt: profile.updatedAt,
    }));
  },
});

export const getOverview = query({
  args: { profileId },
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    const profile = await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    const latestMeasurement = await ctx.db
      .query("healthMeasurements")
      .withIndex("by_profileId_and_recordedAt", (q) =>
        q.eq("profileId", profile._id),
      )
      .order("desc")
      .first();
    const consents = await ctx.db
      .query("consentRecords")
      .withIndex("by_profileId_and_purpose_and_recordedAt", (q) =>
        q.eq("profileId", profile._id),
      )
      .order("desc")
      .collect();
    const latestConsent = new Map<string, (typeof consents)[number]>();
    for (const consent of consents) {
      if (!latestConsent.has(consent.purpose)) latestConsent.set(consent.purpose, consent);
    }
    return {
      profile: {
        id: profile._id,
        kind: profile.kind,
        displayName: profile.displayName,
        relationship: profile.relationship,
        birthDate: profile.birthDate,
        needsReview: profile.needsReview,
        updatedAt: profile.updatedAt,
      },
      latestMeasurement,
      consents: [...latestConsent.values()],
      nextAction: profile.needsReview
        ? "Review the information we brought over from your earlier profile."
        : latestMeasurement
          ? "Your profile is ready for the next care service."
          : "Add a measurement when you want a personalized nutrition estimate.",
    };
  },
});

export const updateProfileBasics = mutation({
  args: {
    profileId,
    displayName: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    goals: v.optional(v.array(v.string())),
    eatingPatterns: v.optional(v.array(v.string())),
    activity: v.optional(v.string()),
  },
  returns: profileId,
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    const profile = await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.displayName !== undefined) {
      const displayName = args.displayName.trim();
      if (displayName.length < 2 || displayName.length > 80)
        throw new Error("Enter a name between 2 and 80 characters.");
      patch.displayName = displayName;
    }
    if (args.birthDate !== undefined) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(args.birthDate))
        throw new Error("Use a valid birth date in YYYY-MM-DD format.");
      patch.birthDate = args.birthDate;
    }
    if (profile.kind === "dependent" && (args.goals || args.eatingPatterns || args.activity)) {
      patch.needsReview = true;
    }
    if (args.goals !== undefined) patch.goals = args.goals.slice(0, 12);
    if (args.eatingPatterns !== undefined) patch.eatingPatterns = args.eatingPatterns.slice(0, 12);
    if (args.activity !== undefined) patch.activity = args.activity.slice(0, 40);
    await ctx.db.patch(args.profileId, patch as never);
    return args.profileId;
  },
});

export const listMeasurements = query({
  args: { profileId },
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    return ctx.db
      .query("healthMeasurements")
      .withIndex("by_profileId_and_recordedAt", (q) =>
        q.eq("profileId", args.profileId),
      )
      .order("desc")
      .take(50);
  },
});

export const recordMeasurement = mutation({
  args: {
    profileId,
    heightCm: v.number(),
    weightKg: v.number(),
    recordedAt: v.optional(v.number()),
  },
  returns: v.id("healthMeasurements"),
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    const profile = await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    if (!Number.isFinite(args.heightCm) || args.heightCm < 30 || args.heightCm > 250)
      throw new Error("Height must be between 30 and 250 cm.");
    if (!Number.isFinite(args.weightKg) || args.weightKg < 1 || args.weightKg > 300)
      throw new Error("Weight must be between 1 and 300 kg.");
    const now = Date.now();
    const id = await ctx.db.insert("healthMeasurements", {
      profileId: profile._id,
      recordedAt: args.recordedAt ?? now,
      heightCm: args.heightCm,
      weightKg: args.weightKg,
      source: "dashboard",
      reviewStatus: "clientReported",
    });
    await ctx.db.patch(profile._id, { updatedAt: now, needsReview: false });
    return id;
  },
});

export const listConsents = query({
  args: { profileId },
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    return ctx.db
      .query("consentRecords")
      .withIndex("by_profileId_and_purpose_and_recordedAt", (q) =>
        q.eq("profileId", args.profileId),
      )
      .order("desc")
      .take(50);
  },
});

export const setConsent = mutation({
  args: {
    profileId,
    purpose: purposeValidator,
    granted: v.boolean(),
    version: v.string(),
  },
  returns: v.id("consentRecords"),
  handler: async (ctx, args) => {
    const user = await requireClient(ctx);
    await ownedProfile(ctx, args.profileId, user.tokenIdentifier);
    return ctx.db.insert("consentRecords", {
      profileId: args.profileId,
      actor: user.tokenIdentifier,
      purpose: args.purpose,
      granted: args.granted,
      recordedAt: Date.now(),
      version: args.version.slice(0, 40),
    });
  },
});
