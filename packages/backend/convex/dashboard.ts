import { v } from "convex/values";
import {
  internalQuery,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireClient } from "./auth";

type Person = Doc<"healthProfiles">;
const selected = { profileId: v.id("healthProfiles") };
const purpose = v.union(
  v.literal("storage"),
  v.literal("opal"),
  v.literal("consultation"),
);
const purposes = ["storage", "opal", "consultation"] as const;
type Purpose = (typeof purposes)[number];

export function authorized(p: Person) {
  return (
    p.kind === "self" ||
    (p.relationship === "child"
      ? p.authorizationStatus === "guardianConfirmed"
      : (p.relationship === "adultDependent" ||
          p.relationship === "caregiver") &&
        p.authorizationStatus === "adultAuthorized")
  );
}
export function validateBirth(date: string, relationship?: string) {
  const parsed = new Date(date + "T00:00:00Z");
  const today = new Date(Date.now()).toISOString().slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(parsed.valueOf()) ||
    parsed.toISOString().slice(0, 10) !== date ||
    date > today ||
    date < "1900-01-01"
  )
    throw Error("Invalid birth date");
  const adult = ageAt(date, today) >= 18;
  if (
    (relationship === "child" && adult) ||
    ((relationship === "adultDependent" || relationship === "caregiver") &&
      !adult)
  )
    throw Error("Check relationship and birth date");
}
export function ageAt(date: string, today: string) {
  return (
    Number(today.slice(0, 4)) -
    Number(date.slice(0, 4)) -
    Number(today.slice(5) < date.slice(5))
  );
}
export async function person(ctx: QueryCtx, id: Id<"healthProfiles">) {
  const user = await requireClient(ctx);
  const p = await ctx.db.get("healthProfiles", id);
  if (!p || p.owner !== user.tokenIdentifier || !authorized(p))
    throw Error("Profile unavailable");
  return p;
}
export function decisions(
  ctx: QueryCtx,
  profileId: Person["_id"],
  kind: Purpose,
) {
  return ctx.db
    .query("consentRecords")
    .withIndex("by_profileId_and_purpose_and_recordedAt", (q) =>
      q.eq("profileId", profileId).eq("purpose", kind),
    )
    .order("desc");
}
export function measurements(ctx: QueryCtx, id: Person["_id"]) {
  return ctx.db
    .query("healthMeasurements")
    .withIndex("by_profileId_and_recordedAt", (q) => q.eq("profileId", id))
    .order("desc");
}
export async function profiles(ctx: QueryCtx) {
  const user = await requireClient(ctx);
  const rows = await ctx.db
    .query("healthProfiles")
    .withIndex("by_owner_and_kind", (q) => q.eq("owner", user.tokenIdentifier))
    .order("desc")
    .take(101);
  return rows.filter(authorized).map((p) => ({
    id: p._id,
    kind: p.kind,
    displayName: p.displayName,
    relationship: p.relationship,
    birthDate: p.birthDate,
    authorizationStatus: p.authorizationStatus,
    updatedAt: p.updatedAt,
  }));
}
export const listProfiles = query({ args: {}, handler: profiles });
export const listMeasurements = query({
  args: selected,
  handler: async (ctx, { profileId }) => {
    await person(ctx, profileId);
    return (await measurements(ctx, profileId).take(50)).map(
      ({ _id, heightCm, weightKg, recordedAt, source }) => ({
        id: _id,
        heightCm,
        weightKg,
        recordedAt,
        source,
      }),
    );
  },
});
export const listConsents = query({
  args: selected,
  handler: async (ctx, { profileId }) => {
    await person(ctx, profileId);
    return Promise.all(
      purposes.map(async (kind) => ({
        purpose: kind,
        history: (await decisions(ctx, profileId, kind).take(20)).map(
          ({ granted, version, recordedAt }) => ({
            granted,
            version,
            recordedAt,
          }),
        ),
      })),
    );
  },
});
export const getOverview = query({
  args: selected,
  handler: async (ctx, { profileId }) => {
    const p = await person(ctx, profileId);
    const storage =
      (await decisions(ctx, profileId, "storage").first())?.granted === true;
    const latest = await measurements(ctx, profileId).first();
    const child = p.relationship === "child";
    const next:
      | "privacy"
      | "details"
      | "feeding"
      | "measurements"
      | "nutrition" = !storage
      ? "privacy"
      : !p.birthDate
        ? "details"
        : child
          ? "feeding"
          : !latest
            ? "measurements"
            : !p.goals?.length
              ? "details"
              : "nutrition";
    return {
      id: p._id,
      displayName: p.displayName,
      kind: p.kind,
      birthDate: p.birthDate,
      language: p.language,
      goals: p.goals ?? [],
      eatingPatterns: p.eatingPatterns ?? [],
      revision: p.revision ?? 0,
      updatedAt: p.updatedAt,
      needsReview: p.needsReview,
      storage,
      next,
    };
  },
});
export async function writable(
  ctx: QueryCtx,
  id: Person["_id"],
  revision: number,
) {
  const p = await person(ctx, id);
  if ((p.revision ?? 0) !== revision)
    throw Error("Profile changed. Reload before saving.");
  if (!(await decisions(ctx, id, "storage").first())?.granted)
    throw Error("Storage permission required");
  return p;
}
function preferences(values: string[]) {
  if (values.length > 20 || values.some((s) => !s.trim() || s.length > 64))
    throw Error("Invalid preferences");
  return [...new Set(values.map((s) => s.trim()))];
}
export const updateProfileBasics = mutation({
  args: {
    ...selected,
    revision: v.number(),
    displayName: v.string(),
    birthDate: v.optional(v.string()),
    goals: v.array(v.string()),
    eatingPatterns: v.array(v.string()),
    language: v.union(v.literal("en"), v.literal("am")),
  },
  handler: async (
    ctx,
    {
      profileId,
      revision,
      displayName,
      birthDate,
      goals,
      eatingPatterns,
      language,
    },
  ) => {
    const p = await writable(ctx, profileId, revision);
    if (!displayName.trim() || displayName.trim().length > 80)
      throw Error("Invalid name");
    if (birthDate) validateBirth(birthDate, p.relationship);
    await ctx.db.patch("healthProfiles", profileId, {
      displayName: displayName.trim(),
      birthDate: birthDate ?? p.birthDate,
      goals: preferences(goals),
      preferencesEdited: true,
      eatingPatterns: preferences(eatingPatterns),
      language,
      updatedAt: Date.now(),
      needsReview: true,
      revision: revision + 1,
    });
  },
});
export const recordMeasurement = mutation({
  args: {
    ...selected,
    revision: v.number(),
    heightCm: v.number(),
    weightKg: v.number(),
  },
  handler: async (ctx, { profileId, revision, heightCm, weightKg }) => {
    const p = await writable(ctx, profileId, revision);
    const now = Date.now();
    const age = p.birthDate
      ? ageAt(p.birthDate, new Date(now).toISOString().slice(0, 10))
      : undefined;
    if (
      p.relationship === "child" ||
      age === undefined ||
      age < 18 ||
      age > 100 ||
      !(heightCm >= 100 && heightCm <= 250 && weightKg >= 25 && weightKg <= 300)
    )
      throw Error(
        "Adult measurements require a valid birth date, height and weight",
      );
    await ctx.db.patch("healthProfiles", profileId, {
      updatedAt: now,
      needsReview: true,
      revision: revision + 1,
    });
    return ctx.db.insert("healthMeasurements", {
      profileId,
      heightCm,
      weightKg,
      recordedAt: now,
      source: "client",
    });
  },
});
export const setConsent = mutation({
  args: { ...selected, purpose, granted: v.boolean(), revision: v.number() },
  handler: async (ctx, { profileId, purpose, granted, revision }) => {
    const p = await person(ctx, profileId);
    if ((p.revision ?? 0) !== revision) throw Error("Profile changed");
    if (
      granted &&
      purpose !== "storage" &&
      !(await decisions(ctx, profileId, "storage").first())?.granted
    )
      throw Error("Storage permission required");
    const now = Date.now();
    if (purpose === "storage" && !granted) {
      await ctx.db.patch("healthProfiles", profileId, { guided: undefined });
      const draft = await ctx.db
        .query("intakeDrafts")
        .withIndex("by_profileId", (q) => q.eq("profileId", profileId))
        .unique();
      if (draft) await ctx.db.delete("intakeDrafts", draft._id);
    }
    for (const kind of purpose === "storage" && !granted
      ? purposes
      : [purpose]) {
      await ctx.db.insert("consentRecords", {
        profileId,
        actor: p.owner,
        purpose: kind,
        granted,
        recordedAt: now,
        version: "profile-v1",
      });
    }
    await ctx.db.patch("healthProfiles", profileId, {
      revision: revision + 1,
      updatedAt: now,
    });
  },
});
// Call at the point of use. Practitioner access still requires request assignment.
export async function permitted(
  ctx: QueryCtx,
  id: Person["_id"],
  kind: Exclude<Purpose, "storage">,
) {
  return (
    !!(await decisions(ctx, id, "storage").first())?.granted &&
    !!(await decisions(ctx, id, kind).first())?.granted
  );
}
export const sharingAllowed = internalQuery({
  args: {
    ...selected,
    purpose: v.union(v.literal("opal"), v.literal("consultation")),
  },
  handler: async (ctx, { profileId, purpose }) => {
    await person(ctx, profileId);
    return permitted(ctx, profileId, purpose);
  },
});
export const serviceInputs = query({
  args: selected,
  handler: async (ctx, { profileId }) => {
    const p = await person(ctx, profileId);
    if (!(await decisions(ctx, profileId, "storage").first())?.granted)
      return null;
    const latest = await measurements(ctx, profileId).first();
    return {
      nutrition: p.nutrition,
      pantry: p.pantry,
      opal: await permitted(ctx, p._id, "opal"),
      revision: p.revision ?? 0,
      birthDate: p.birthDate,
      child: p.relationship === "child",
      heightCm: latest?.heightCm,
      weightKg: latest?.weightKg,
      activity: p.nutrition?.activity ?? p.activity,
      formulaSex: p.nutrition?.sex ?? p.formulaSex,
    };
  },
});

export const todaysMenu = query({
  args: { ...selected, date: v.string() },
  handler: async (ctx, { profileId, date }) => {
    const p = await person(ctx, profileId);
    if (p.kind !== "self") return null;
    const menus = await ctx.db
      .query("personalMenus")
      .withIndex("by_owner", (q) => q.eq("owner", p.owner))
      .order("desc")
      .take(20);
    const menu = menus.find((m) => m.schedule?.some((s) => s.date === date));
    return menu
      ? {
          id: menu._id,
          count: menu.schedule!.filter((s) => s.date === date).length,
        }
      : null;
  },
});
