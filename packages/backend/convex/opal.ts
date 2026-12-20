import { focus } from "../lib/opal/focus";
import type { OpalProfileContext } from "./ai/opalPrompt";
("use node");
import { scope } from "./profileFields";
import { anyApi } from "convex/server";
import { requireClient } from "./auth";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import {
  classifyOpalQuestion,
  containsLikelyPersonalDetails,
  getOpalPrivacyResponse,
  getOpalSafetyResponse,
} from "../lib/opal/safety";
import { generateOpalAnswer } from "./ai/gemini";
import { selectRelevantOpalSources } from "./ai/opalContext";

const languageValidator = v.union(v.literal("am"), v.literal("en"));
const sourceValidator = v.object({
  id: v.string(),
  title: v.string(),
  titleAm: v.string(),
});

const structuredSectionValidator = v.object({
  title: v.string(),
  points: v.array(v.string()),
});

const serviceSuggestionValidator = v.object({
  title: v.string(),
  description: v.string(),
  actionText: v.string(),
  actionUrl: v.string(),
  phone: v.optional(v.string()),
});

const structuredResponseValidator = v.optional(
  v.object({
    summary: v.string(),
    sections: v.array(structuredSectionValidator),
    practicalTips: v.optional(v.array(v.string())),
    warningSigns: v.optional(v.array(v.string())),
    suggestedServices: v.optional(v.array(serviceSuggestionValidator)),
    supportPhone: v.optional(v.string()),
    emergencyHelpline: v.optional(v.string()),
  }),
);

export const ask = action({
  args: {
    consented: v.literal(true),
    language: languageValidator,
    question: v.string(),
    topic: v.optional(
      v.union(
        v.literal("auto"),
        v.literal("general"),
        v.literal("nutrition"),
        v.literal("feeding"),
        v.literal("pregnancy"),
        v.literal("nursing"),
      ),
    ),
    previousQuestion: v.optional(v.string()),
    profile: v.optional(scope),
    includeProfileContext: v.optional(v.boolean()),
    profileConsented: v.optional(v.literal(true)),
  },
  returns: v.object({
    answer: v.string(),
    structured: structuredResponseValidator,
    safety: v.boolean(),
    redFlag: v.union(
      v.literal("none"),
      v.literal("clinical"),
      v.literal("urgent"),
    ),
    sources: v.array(sourceValidator),
    documents: v.optional(v.array(v.string())),
  }),
  handler: async (ctx, args) => {
    await requireClient(ctx);
    const { consented, language, question } = args;
    if (!consented) throw new Error("OPAL_CONSENT_REQUIRED");

    const cleanQuestion = question.trim();
    if (!cleanQuestion) throw new Error("OPAL_EMPTY_QUESTION");
    if (cleanQuestion.length > 1000) throw new Error("OPAL_QUESTION_TOO_LONG");

    const safetyIntent = classifyOpalQuestion(cleanQuestion);
    if (safetyIntent === "urgent") {
      return {
        answer: getOpalSafetyResponse("urgent", language),
        structured: undefined,
        safety: true,
        redFlag: "urgent" as const,
        sources: [],
      };
    }

    if (safetyIntent === "clinical") {
      return {
        answer: getOpalSafetyResponse("clinical", language),
        structured: undefined,
        safety: true,
        redFlag: "clinical" as const,
        sources: [],
      };
    }

    if (containsLikelyPersonalDetails(cleanQuestion)) {
      return {
        answer: getOpalPrivacyResponse(language),
        structured: undefined,
        safety: true,
        redFlag: "none" as const,
        sources: [],
      };
    }

    const previous = args.previousQuestion?.trim();
    if (
      previous &&
      (previous.length > 1000 ||
        containsLikelyPersonalDetails(previous) ||
        classifyOpalQuestion(previous) !== "safe")
    )
      throw Error("OPAL_INVALID_CONTEXT");
    const questionTopic = focus(cleanQuestion, args.topic);
    const topic =
      questionTopic === "general" &&
      previous &&
      (!args.topic || args.topic === "auto")
        ? focus(previous)
        : questionTopic;
    const prompt = [
      ...(previous
        ? ["Earlier client question for context only: " + previous]
        : []),
      "Selected topic: " + topic,
      "Current question: " + cleanQuestion,
    ].join("\n");
    let profileContext: OpalProfileContext | undefined;
    if (args.includeProfileContext) {
      if (args.profileConsented !== true) {
        throw new Error("OPAL_PROFILE_CONSENT_REQUIRED");
      }

      profileContext =
        (args.profile
          ? await ctx.runQuery(anyApi.personalization.opalContext, {
              ...args.profile,
              today: new Date().toISOString().slice(0, 10),
              nutrition: topic === "nutrition" || topic === "feeding",
              feeding: topic === "feeding",
            })
          : await ctx.runQuery(
              internal.onboarding.getOpalProfileContext,
              {},
            )) ?? undefined;
      if (!profileContext) {
        throw new Error("OPAL_PROFILE_CONTEXT_REQUIRED");
      }
    }

    if (
      profileContext?.feeding === "review" ||
      profileContext?.health === "care" ||
      profileContext?.allergies?.includes("other")
    ) {
      return {
        answer:
          language === "am"
            ? "ለግል የአመጋገብ ምክር የጤና ባለሙያ ያነጋግሩ።"
            : "Your saved answers indicate that individual feeding or dietary guidance needs professional review. Please contact a qualified practitioner.",
        safety: true,
        redFlag: "clinical" as const,
        sources: [],
      };
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("OPAL_NOT_CONFIGURED");

    const lessons = await ctx.runQuery(
      internal.education.listPublishedForOpal,
      {},
    );
    const relevantSources = selectRelevantOpalSources(
      lessons,
      prompt,
      language,
    );
    const result = await generateOpalAnswer(
      apiKey,
      prompt,
      language,
      relevantSources,
      profileContext,
    );

    const allowedSources = new Map(
      relevantSources.map((source) => [source.id, source]),
    );
    const sources = result.sourceIds
      .map((id) => allowedSources.get(id))
      .filter((source): source is NonNullable<typeof source> => Boolean(source))
      .map(({ id, title, titleAm }) => ({ id, title, titleAm }));

    return {
      answer: result.answer,
      documents: result.documents,
      structured: result.structured,
      safety: false,
      redFlag: "none" as const,
      sources,
    };
  },
});
