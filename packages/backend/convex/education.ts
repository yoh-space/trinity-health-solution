import { clientIdentity, requireClient } from "./auth";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalQuery, mutation, query } from "./_generated/server";
import { requireAdmin as requirePublisher } from "./auth";

const contentArgs = {
  title: v.string(),
  titleAm: v.string(),
  summary: v.string(),
  summaryAm: v.string(),
  content: v.string(),
  contentAm: v.string(),
  category: v.string(),
  readMinutes: v.number(),
  coverImageStorageId: v.optional(v.id("_storage")),
  coverImageUrl: v.optional(v.string()),
};

async function hydrateCoverImageUrl<
  T extends { coverImageStorageId?: string; coverImageUrl?: string },
>(
  ctx: { storage: { getUrl: (id: any) => Promise<string | null> } },
  item: T,
): Promise<T> {
  if (item.coverImageStorageId) {
    const url = await ctx.storage.getUrl(item.coverImageStorageId);
    if (url) {
      return { ...item, coverImageUrl: url };
    }
  }
  return item;
}

function validateContent(args: {
  title: string;
  titleAm: string;
  summary: string;
  summaryAm: string;
  content: string;
  contentAm: string;
  category: string;
  readMinutes: number;
}) {
  const required = [
    args.title,
    args.titleAm,
    args.summary,
    args.summaryAm,
    args.content,
    args.contentAm,
    args.category,
  ];

  if (required.some((value) => !value.trim())) {
    throw new Error("Complete each English and Amharic field before saving.");
  }

  if (
    !Number.isInteger(args.readMinutes) ||
    args.readMinutes < 1 ||
    args.readMinutes > 60
  ) {
    throw new Error("Read time must be between 1 and 60 minutes.");
  }
}

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requirePublisher(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const getById = query({
  args: { id: v.id("educationContent") },
  handler: async (ctx, { id }) => {
    const doc = await ctx.db.get(id);
    if (!doc) return null;
    return await hydrateCoverImageUrl(ctx, doc);
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("educationContent")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .order("desc")
      .take(50);
    return await Promise.all(docs.map((doc) => hydrateCoverImageUrl(ctx, doc)));
  },
});

export const listPublishedForOpal = internalQuery({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("educationContent")
      .withIndex("by_status", (q) => q.eq("status", "published"))
      .order("desc")
      .take(50);
    return await Promise.all(docs.map((doc) => hydrateCoverImageUrl(ctx, doc)));
  },
});

export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requirePublisher(ctx);
    const docs = await ctx.db.query("educationContent").order("desc").take(100);
    return await Promise.all(docs.map((doc) => hydrateCoverImageUrl(ctx, doc)));
  },
});

export const ensureSeedContent = mutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    updated: v.number(),
    legacyLinked: v.number(),
    unchanged: v.number(),
    records: v.array(
      v.object({
        contentKey: v.string(),
        result: v.union(
          v.literal("inserted"),
          v.literal("updated"),
          v.literal("legacy-linked"),
          v.literal("unchanged"),
        ),
      }),
    ),
  }),
  handler: async (ctx) => {
    await requirePublisher(ctx);
    const result: {
      inserted: number;
      updated: number;
      legacyLinked: number;
      unchanged: number;
      records: Array<{
        contentKey: string;
        result: "inserted" | "updated" | "legacy-linked" | "unchanged";
      }>;
    } = await ctx.runMutation(internal.seed.seedEducation, {});
    return result;
  },
});

export const create = mutation({
  args: contentArgs,
  handler: async (ctx, args) => {
    const identity = await requirePublisher(ctx);
    validateContent(args);
    return await ctx.db.insert("educationContent", {
      ...args,
      authorTokenIdentifier: identity.tokenIdentifier,
      status: "draft",
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("educationContent"),
    ...contentArgs,
  },
  handler: async (ctx, { id, ...args }) => {
    await requirePublisher(ctx);
    validateContent(args);
    const item = await ctx.db.get(id);
    if (!item) throw new Error("This education item no longer exists.");
    await ctx.db.patch(id, args);
  },
});

export const publish = mutation({
  args: { id: v.id("educationContent"), publish: v.boolean() },
  handler: async (ctx, { id, publish }) => {
    await requirePublisher(ctx);
    const item = await ctx.db.get(id);
    if (!item) throw new Error("This education item no longer exists.");

    await ctx.db.patch(id, {
      status: publish ? "published" : "draft",
      publishedAt: publish ? Date.now() : undefined,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("educationContent") },
  handler: async (ctx, { id }) => {
    await requirePublisher(ctx);
    const item = await ctx.db.get(id);
    if (!item) throw new Error("This education item no longer exists.");
    await ctx.db.delete(id);
  },
});

export const bookmarks = query({
  args: {},
  handler: async (ctx) => {
    const who = await clientIdentity(ctx);
    if (!who) return [];
    const rows = await ctx.db
      .query("lessonBookmarks")
      .withIndex("by_owner_and_lesson", (q) =>
        q.eq("owner", who.tokenIdentifier),
      )
      .take(500);
    return rows.map((row) => row.lesson);
  },
});
export const bookmark = mutation({
  args: { lesson: v.string(), saved: v.boolean() },
  handler: async (ctx, { lesson, saved }) => {
    const owner = (await requireClient(ctx)).tokenIdentifier;
    if (!lesson || lesson.length > 100) throw Error("Invalid lesson");
    const index = () =>
      ctx.db
        .query("lessonBookmarks")
        .withIndex("by_owner_and_lesson", (q) => q.eq("owner", owner));
    const row = await ctx.db
      .query("lessonBookmarks")
      .withIndex("by_owner_and_lesson", (q) =>
        q.eq("owner", owner).eq("lesson", lesson),
      )
      .unique();
    if (!saved) {
      if (row) await ctx.db.delete(row._id);
      return;
    }
    if (row) return;
    if (
      !["pregnancy", "food-safety", "child-nutrition", "safe-water"].includes(
        lesson,
      )
    ) {
      const id = ctx.db.normalizeId("educationContent", lesson);
      if (!id || (await ctx.db.get(id))?.status !== "published")
        throw Error("Lesson unavailable");
    }
    if ((await index().take(500)).length >= 500)
      throw Error("Bookmark limit reached");
    await ctx.db.insert("lessonBookmarks", { owner, lesson });
  },
});
