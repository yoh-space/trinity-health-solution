import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import {
  foodEntriesEqual,
  validateFoodImportBatch,
  type FoodImportRow,
} from "@trinity/nutrition";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { getActiveStaffIdentity, requireActiveStaff } from "./auth";

/**
 * Food-composition import (audit item #1, Phase A).
 *
 * Import always lands draft. Approval is a separate explicit admin
 * action that stamps reviewer + date. Re-import is idempotent by
 * sourceId + normalizedName; a changed approved/archived row is
 * reported, never silently applied.
 */

const MAX_BATCH_ROWS = 200;

const statusValidator = v.union(
  v.literal("draft"),
  v.literal("approved"),
  v.literal("archived"),
);

const rowValidator = v.object({
  canonicalName: v.string(),
  nameAm: v.string(),
  aliases: v.optional(v.array(v.string())),
  foodGroup: v.string(),
  basis: v.union(v.literal("per100g"), v.literal("perServing")),
  servingLabel: v.optional(v.string()),
  servingGrams: v.optional(v.number()),
  energyKcal: v.number(),
  proteinG: v.number(),
  carbohydrateG: v.number(),
  fatG: v.number(),
  fiberG: v.optional(v.number()),
  sodiumMg: v.optional(v.number()),
  addedSugarG: v.optional(v.number()),
  allergens: v.optional(v.array(v.string())),
  ncdTags: v.optional(v.array(v.string())),
  sourceCode: v.optional(v.string()),
  ediblePortion: v.optional(v.number()),
  includesNonAfricanData: v.optional(v.boolean()),
  micronutrients: v.optional(
    v.object({
      waterG: v.optional(v.number()),
      ashG: v.optional(v.number()),
      calciumMg: v.optional(v.number()),
      ironMg: v.optional(v.number()),
      magnesiumMg: v.optional(v.number()),
      phosphorusMg: v.optional(v.number()),
      potassiumMg: v.optional(v.number()),
      zincMg: v.optional(v.number()),
      copperMg: v.optional(v.number()),
      manganeseMg: v.optional(v.number()),
      seleniumMcg: v.optional(v.number()),
      thiaminMg: v.optional(v.number()),
      riboflavinMg: v.optional(v.number()),
      niacinEquivMg: v.optional(v.number()),
      niacinMg: v.optional(v.number()),
      vitaminB6Mg: v.optional(v.number()),
      folateMcg: v.optional(v.number()),
      vitaminB12Mcg: v.optional(v.number()),
      vitaminCMg: v.optional(v.number()),
      betaCaroteneEquivMcg: v.optional(v.number()),
      retinolMcg: v.optional(v.number()),
      vitaminAReMcg: v.optional(v.number()),
      vitaminARaeMcg: v.optional(v.number()),
      vitaminDMcg: v.optional(v.number()),
      vitaminEMg: v.optional(v.number()),
      alphaTocopherolMg: v.optional(v.number()),
      phytateMg: v.optional(v.number()),
      cholesterolMg: v.optional(v.number()),
      saturatedFatG: v.optional(v.number()),
      monounsaturatedFatG: v.optional(v.number()),
      polyunsaturatedFatG: v.optional(v.number()),
      linoleicAcidG: v.optional(v.number()),
      alphaLinolenicAcidG: v.optional(v.number()),
    }),
  ),
});

async function requireAdminOrClinician(ctx: QueryCtx | MutationCtx) {
  const admin = await getActiveStaffIdentity(ctx, "admin");
  if (admin) return admin;
  const clinician = await getActiveStaffIdentity(ctx, "clinician");
  if (clinician) return clinician;
  throw new Error("admin or clinician access required.");
}

export const upsertNutritionSource = mutation({
  args: {
    name: v.string(),
    version: v.string(),
    jurisdiction: v.string(),
    sourceUrl: v.optional(v.string()),
    publishedAt: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx, "admin");
    const name = args.name.trim();
    const version = args.version.trim();
    const jurisdiction = args.jurisdiction.trim();
    if (!name || !version || !jurisdiction) {
      throw new Error("NUTRITION_SOURCE_IDENTITY_REQUIRED");
    }
    const existing = (await ctx.db.query("nutritionSources").collect()).find(
      (source) =>
        source.name.trim().toLowerCase() === name.toLowerCase() &&
        source.version.trim() === version &&
        source.jurisdiction.trim().toLowerCase() === jurisdiction.toLowerCase(),
    );
    if (existing) {
      return { sourceId: existing._id, created: false, status: existing.status };
    }
    const now = Date.now();
    const sourceId = await ctx.db.insert("nutritionSources", {
      name,
      version,
      jurisdiction,
      sourceUrl: args.sourceUrl,
      publishedAt: args.publishedAt,
      notes: args.notes,
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
    return { sourceId, created: true, status: "draft" as const };
  },
});

export const listNutritionSourcesForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdminOrClinician(ctx);
    return await ctx.db.query("nutritionSources").order("desc").take(100);
  },
});

export const setNutritionSourceStatus = mutation({
  args: { sourceId: v.id("nutritionSources"), status: statusValidator },
  handler: async (ctx, args) => {
    const admin = await requireActiveStaff(ctx, "admin");
    const source = await ctx.db.get(args.sourceId);
    if (!source) throw new Error("NUTRITION_SOURCE_NOT_FOUND");
    const now = Date.now();
    await ctx.db.patch(args.sourceId, {
      status: args.status,
      reviewedBy: args.status === "approved" ? admin.subject : source.reviewedBy,
      reviewedAt: args.status === "approved" ? now : source.reviewedAt,
      updatedAt: now,
    });
    return { sourceId: args.sourceId, status: args.status };
  },
});

export const importFoodCompositionBatch = mutation({
  args: {
    sourceId: v.id("nutritionSources"),
    rows: v.array(rowValidator),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx, "admin");
    if (args.rows.length === 0) throw new Error("NUTRITION_IMPORT_EMPTY_BATCH");
    if (args.rows.length > MAX_BATCH_ROWS) {
      throw new Error(`NUTRITION_IMPORT_BATCH_TOO_LARGE:${MAX_BATCH_ROWS}`);
    }
    const source = await ctx.db.get(args.sourceId);
    if (!source) throw new Error("NUTRITION_SOURCE_NOT_FOUND");
    if (source.status === "archived") {
      throw new Error("NUTRITION_SOURCE_ARCHIVED");
    }

    const { results } = validateFoodImportBatch(args.rows as FoodImportRow[]);
    const report: Array<{
      index: number;
      canonicalName: string;
      result: "inserted" | "updated" | "unchanged" | "rejected";
      errors: string[];
      warnings: string[];
      entryId?: string;
    }> = [];
    const now = Date.now();

    for (const result of results) {
      if (!result.ok || !result.value) {
        report.push({
          index: result.index,
          canonicalName: result.canonicalName,
          result: "rejected",
          errors: result.errors,
          warnings: result.warnings,
        });
        continue;
      }
      const value = result.value;
      const existing = await ctx.db
        .query("foodCompositionEntries")
        .withIndex("by_source_normalizedName", (q) =>
          q.eq("sourceId", args.sourceId).eq("normalizedName", value.normalizedName),
        )
        .unique();

      if (!existing) {
        const entryId = await ctx.db.insert("foodCompositionEntries", {
          sourceId: args.sourceId,
          ...value,
          status: "draft",
          createdAt: now,
          updatedAt: now,
        });
        report.push({
          index: result.index,
          canonicalName: result.canonicalName,
          result: "inserted",
          errors: [],
          warnings: result.warnings,
          entryId,
        });
        continue;
      }

      if (foodEntriesEqual(value, existing)) {
        report.push({
          index: result.index,
          canonicalName: result.canonicalName,
          result: "unchanged",
          errors: [],
          warnings: result.warnings,
          entryId: existing._id,
        });
        continue;
      }

      if (existing.status !== "draft") {
        report.push({
          index: result.index,
          canonicalName: result.canonicalName,
          result: "rejected",
          errors: [
            `existing row is ${existing.status}; changed values were not applied`,
          ],
          warnings: result.warnings,
          entryId: existing._id,
        });
        continue;
      }

      await ctx.db.replace(existing._id, {
        sourceId: args.sourceId,
        ...value,
        status: "draft",
        createdAt: existing.createdAt,
        updatedAt: now,
      });
      report.push({
        index: result.index,
        canonicalName: result.canonicalName,
        result: "updated",
        errors: [],
        warnings: result.warnings,
        entryId: existing._id,
      });
    }

    return {
      sourceId: args.sourceId,
      inserted: report.filter((row) => row.result === "inserted").length,
      updated: report.filter((row) => row.result === "updated").length,
      unchanged: report.filter((row) => row.result === "unchanged").length,
      rejected: report.filter((row) => row.result === "rejected").length,
      rows: report,
    };
  },
});

export const listFoodEntriesForAdmin = query({
  args: {
    status: v.optional(statusValidator),
    sourceId: v.optional(v.id("nutritionSources")),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    await requireAdminOrClinician(ctx);
    if (args.sourceId && args.status) {
      return await ctx.db
        .query("foodCompositionEntries")
        .withIndex("by_source_status", (q) =>
          q.eq("sourceId", args.sourceId!).eq("status", args.status!),
        )
        .order("desc")
        .paginate(args.paginationOpts);
    }
    if (args.sourceId) {
      return await ctx.db
        .query("foodCompositionEntries")
        .withIndex("by_source_normalizedName", (q) =>
          q.eq("sourceId", args.sourceId!),
        )
        .paginate(args.paginationOpts);
    }
    if (args.status) {
      return await ctx.db
        .query("foodCompositionEntries")
        .withIndex("by_status_foodGroup", (q) => q.eq("status", args.status!))
        .order("desc")
        .paginate(args.paginationOpts);
    }
    return await ctx.db
      .query("foodCompositionEntries")
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const setFoodEntryStatus = mutation({
  args: { entryId: v.id("foodCompositionEntries"), status: statusValidator },
  handler: async (ctx, args) => {
    const admin = await requireActiveStaff(ctx, "admin");
    const entry = await ctx.db.get(args.entryId);
    if (!entry) throw new Error("NUTRITION_FOOD_ENTRY_NOT_FOUND");
    const now = Date.now();
    await ctx.db.patch(args.entryId, {
      status: args.status,
      reviewedBy: args.status === "approved" ? admin.subject : entry.reviewedBy,
      reviewedAt: args.status === "approved" ? now : entry.reviewedAt,
      updatedAt: now,
    });
    return { entryId: args.entryId, status: args.status };
  },
});

export const setFoodEntryStatusBatch = mutation({
  args: {
    entryIds: v.array(v.id("foodCompositionEntries")),
    status: statusValidator,
  },
  handler: async (ctx, args) => {
    const admin = await requireActiveStaff(ctx, "admin");
    if (args.entryIds.length === 0) {
      throw new Error("NUTRITION_STATUS_BATCH_EMPTY");
    }
    if (args.entryIds.length > MAX_BATCH_ROWS) {
      throw new Error(`NUTRITION_STATUS_BATCH_TOO_LARGE:${MAX_BATCH_ROWS}`);
    }
    const now = Date.now();
    const results: Array<{ entryId: string; ok: boolean; error?: string }> = [];
    for (const entryId of [...new Set(args.entryIds)]) {
      const entry = await ctx.db.get(entryId);
      if (!entry) {
        results.push({ entryId, ok: false, error: "not found" });
        continue;
      }
      await ctx.db.patch(entryId, {
        status: args.status,
        reviewedBy:
          args.status === "approved" ? admin.subject : entry.reviewedBy,
        reviewedAt: args.status === "approved" ? now : entry.reviewedAt,
        updatedAt: now,
      });
      results.push({ entryId, ok: true });
    }
    return {
      status: args.status,
      updated: results.filter((result) => result.ok).length,
      failed: results.filter((result) => !result.ok).length,
      results,
    };
  },
});
