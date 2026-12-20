import { v, type Infer } from "convex/values";
import { mutation, type MutationCtx } from "./_generated/server";
import { requireClient } from "./auth";

const signal = v.union(
  v.literal("syncFailed"),
  v.literal("leftUnsaved"),
  v.literal("repeatQuestion"),
);
type EventName =
  | Infer<typeof signal>
  | "draftSaved"
  | "intakeSaved"
  | "requestSubmitted";

// One count per event and UTC day. No profile, session, free text, or health fields.
export async function count(ctx: MutationCtx, event: EventName) {
  if (process.env.SERVICE_METRICS !== "enabled") return;
  const day = new Date().toISOString().slice(0, 10);
  const prior = await ctx.db
    .query("serviceCounts")
    .withIndex("by_day_and_event", (q) => q.eq("day", day).eq("event", event))
    .unique();
  if (prior)
    await ctx.db.patch("serviceCounts", prior._id, { total: prior.total + 1 });
  else await ctx.db.insert("serviceCounts", { day, event, total: 1 });
}
export const report = mutation({
  args: { event: signal },
  handler: async (ctx, { event }) => {
    await requireClient(ctx);
    await count(ctx, event);
  },
});
