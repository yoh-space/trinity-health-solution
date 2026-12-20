import { intake, sharedFields } from "./profileFields";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  lessonBookmarks: defineTable({owner:v.string(),lesson:v.string()}).index("by_owner_and_lesson",["owner","lesson"]),
  serviceCounts: defineTable({
    day: v.string(),
    event: v.string(),
    total: v.number(),
  }).index("by_day_and_event", ["day", "event"]),
  intakeDrafts: defineTable({
    profileId: v.id("healthProfiles"),
    revision: v.number(),
    version: v.number(),
    answers: intake,
    updatedAt: v.number(),
  }).index("by_profileId", ["profileId"]),
  careSnapshots: defineTable({
    requestId: v.id("careRequests"),
    profileId: v.id("healthProfiles"),
    revision: v.number(),
    fields: sharedFields,
    approvedAt: v.number(),
  }).index("by_requestId", ["requestId"]),
  snapshotAccess: defineTable({
    requestId: v.id("careRequests"),
    staff: v.string(),
    openedAt: v.number(),
  }).index("by_requestId_and_openedAt", ["requestId", "openedAt"]),
  healthProfiles: defineTable({
    guided: v.optional(
      v.array(
        v.object({
          service: v.string(),
          answers: v.record(v.string(), v.string()),
          updatedAt: v.number(),
        }),
      ),
    ),
    nutrition: v.optional(intake),
    pantry: v.optional(v.array(v.id("foodCompositionEntries"))),
    owner: v.string(),
    kind: v.union(v.literal("self"), v.literal("dependent")),
    language: v.optional(v.union(v.literal("am"), v.literal("en"))),
    revision: v.optional(v.number()),
    preferencesEdited: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
    displayName: v.optional(v.string()),
    relationship: v.optional(
      v.union(
        v.literal("self"),
        v.literal("child"),
        v.literal("adultDependent"),
        v.literal("caregiver"),
      ),
    ),
    authorizationStatus: v.optional(
      v.union(
        v.literal("self"),
        v.literal("guardianConfirmed"),
        v.literal("adultAuthorized"),
      ),
    ),
    birthDate: v.optional(v.string()),
    legacySource: v.optional(v.id("onboardingProfiles")),
    sourceUpdatedAt: v.optional(v.number()),
    needsReview: v.boolean(),
    reportedAge: v.optional(v.number()),
    ageBand: v.optional(v.string()),
    formulaSex: v.optional(v.union(v.literal("male"), v.literal("female"))),
    goals: v.optional(v.array(v.string())),
    eatingPatterns: v.optional(v.array(v.string())),
    activity: v.optional(v.string()),
  }).index("by_owner_and_kind", ["owner", "kind"]),
  healthMeasurements: defineTable({
    profileId: v.id("healthProfiles"),
    recordedAt: v.number(),
    heightCm: v.number(),
    weightKg: v.number(),
    source: v.union(v.literal("onboarding"), v.literal("client")),
  }).index("by_profileId_and_recordedAt", ["profileId", "recordedAt"]),
  consentRecords: defineTable({
    profileId: v.id("healthProfiles"),
    actor: v.string(),
    purpose: v.union(
      v.literal("storage"),
      v.literal("opal"),
      v.literal("consultation"),
    ),
    granted: v.boolean(),
    recordedAt: v.number(),
    version: v.string(),
  }).index("by_profileId_and_purpose_and_recordedAt", [
    "profileId",
    "purpose",
    "recordedAt",
  ]),
  // Retained while the starter note routes are phased out of existing clients.
  notes: defineTable({
    userId: v.string(),
    title: v.string(),
    content: v.string(),
    summary: v.optional(v.string()),
  }).index("by_userId", ["userId"]),
  educationContent: defineTable({
    authorTokenIdentifier: v.string(),
    contentKey: v.optional(v.string()),
    seedVersion: v.optional(v.number()),
    title: v.string(),
    titleAm: v.string(),
    summary: v.string(),
    summaryAm: v.string(),
    content: v.string(),
    contentAm: v.string(),
    category: v.string(),
    categoryKey: v.optional(v.string()),
    readMinutes: v.number(),
    sections: v.optional(
      v.array(
        v.object({
          title: v.string(),
          titleAm: v.string(),
          body: v.string(),
          bodyAm: v.string(),
        }),
      ),
    ),
    takeaway: v.optional(v.string()),
    takeawayAm: v.optional(v.string()),
    coverImageStorageId: v.optional(v.id("_storage")),
    coverImageUrl: v.optional(v.string()),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
  })
    .index("by_status", ["status"])
    .index("by_authorTokenIdentifier", ["authorTokenIdentifier"])
    .index("by_category", ["category"])
    .index("by_contentKey", ["contentKey"]),
  onboardingProfiles: defineTable({
    userId: v.string(),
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
    bmi: v.optional(v.number()),
    ageYears: v.optional(v.number()),
    formulaSex: v.optional(v.union(v.literal("male"), v.literal("female"))),
    consentedAt: v.number(),
    updatedAt: v.number(),
  }).index("by_userId", ["userId"]),
  careRequests: defineTable({
    userId: v.string(),
    requestType: v.union(v.literal("clinical"), v.literal("counselling")),
    contactMethod: v.union(v.literal("email"), v.literal("phone")),
    contactDetails: v.string(),
    requestSummary: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    assignedAt: v.optional(v.number()),
    status: v.union(
      v.literal("submitted"),
      v.literal("inReview"),
      v.literal("contacted"),
      v.literal("closed"),
    ),
    consentedAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId_createdAt", ["userId", "createdAt"])
    .index("by_status_createdAt", ["status", "createdAt"])
    .index("by_type_status_createdAt", ["requestType", "status", "createdAt"])
    .index("by_createdAt", ["createdAt"])
    .index("by_type_createdAt", ["requestType", "createdAt"])
    .index("by_assignedTo_status_createdAt", [
      "assignedTo",
      "status",
      "createdAt",
    ]),
  careRequestEvents: defineTable({
    requestId: v.id("careRequests"),
    actorUserId: v.string(),
    actorRole: v.union(
      v.literal("user"),
      v.literal("clinical"),
      v.literal("counselor"),
      v.literal("admin"),
    ),
    action: v.union(
      v.literal("submitted"),
      v.literal("statusChanged"),
      v.literal("assigned"),
      v.literal("appointmentScheduled"),
      v.literal("appointmentRescheduled"),
      v.literal("appointmentCancelled"),
      v.literal("appointmentCompleted"),
    ),
    fromStatus: v.optional(
      v.union(
        v.literal("submitted"),
        v.literal("inReview"),
        v.literal("contacted"),
        v.literal("closed"),
      ),
    ),
    toStatus: v.union(
      v.literal("submitted"),
      v.literal("inReview"),
      v.literal("contacted"),
      v.literal("closed"),
    ),
    createdAt: v.number(),
  }).index("by_requestId_createdAt", ["requestId", "createdAt"]),
  staffProfiles: defineTable({
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    role: v.union(
      v.literal("counselor"),
      v.literal("clinician"),
      v.literal("admin"),
    ),
    displayName: v.string(),
    specialty: v.string(),
    availability: v.union(v.literal("available"), v.literal("away")),
    active: v.boolean(),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerkUserId", ["clerkUserId"])
    .index("by_active_updatedAt", ["active", "updatedAt"])
    .index("by_updatedAt", ["updatedAt"]),
  careAppointments: defineTable({
    requestId: v.id("careRequests"),
    staffUserId: v.string(),
    scheduledAt: v.number(),
    durationMinutes: v.number(),
    format: v.union(v.literal("online"), v.literal("inPerson")),
    status: v.union(
      v.literal("scheduled"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_staffUserId_status_scheduledAt", [
      "staffUserId",
      "status",
      "scheduledAt",
    ])
    .index("by_requestId_scheduledAt", ["requestId", "scheduledAt"])
    .index("by_requestId_status_scheduledAt", [
      "requestId",
      "status",
      "scheduledAt",
    ])
    .index("by_status_scheduledAt", ["status", "scheduledAt"]),
  servicesContent: defineTable({
    slug: v.string(),
    order: v.number(),
    badgeEn: v.string(),
    badgeAm: v.string(),
    categoryEn: v.string(),
    categoryAm: v.string(),
    taglineEn: v.string(),
    taglineAm: v.string(),
    deliverablesEn: v.array(v.string()),
    deliverablesAm: v.array(v.string()),
    guidelineEn: v.string(),
    guidelineAm: v.string(),
    icon: v.string(),
    accent: v.string(),
    primaryCtaLabelEn: v.string(),
    primaryCtaLabelAm: v.string(),
    primaryCtaHref: v.string(),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
    authorTokenIdentifier: v.string(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_order", ["order"])
    .index("by_slug", ["slug"]),
  productsContent: defineTable({
    slug: v.string(),
    order: v.number(),
    category: v.string(),
    badgeEn: v.string(),
    badgeAm: v.string(),
    titleEn: v.string(),
    titleAm: v.string(),
    subtitleEn: v.string(),
    subtitleAm: v.string(),
    descriptionEn: v.string(),
    descriptionAm: v.string(),
    highlightsEn: v.array(v.string()),
    highlightsAm: v.array(v.string()),
    idealForEn: v.string(),
    idealForAm: v.string(),
    formatEn: v.string(),
    formatAm: v.string(),
    coverImageStorageId: v.optional(v.id("_storage")),
    coverImageUrl: v.optional(v.string()),
    orderUrl: v.string(),
    phoneContact: v.string(),
    inStock: v.boolean(),
    status: v.union(v.literal("draft"), v.literal("published")),
    publishedAt: v.optional(v.number()),
    authorTokenIdentifier: v.string(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_category", ["category"])
    .index("by_order", ["order"])
    .index("by_slug", ["slug"]),
  nutritionSources: defineTable({
    name: v.string(),
    version: v.string(),
    jurisdiction: v.string(),
    publishedAt: v.optional(v.number()),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("approved"),
      v.literal("archived"),
    ),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_jurisdiction_status", ["jurisdiction", "status"]),
  foodCompositionEntries: defineTable({
    sourceId: v.id("nutritionSources"),
    canonicalName: v.string(),
    normalizedName: v.optional(v.string()),
    nameAm: v.string(),
    aliases: v.array(v.string()),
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
    allergens: v.array(v.string()),
    ncdTags: v.array(v.string()),
    status: v.union(
      v.literal("draft"),
      v.literal("approved"),
      v.literal("archived"),
    ),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_source_normalizedName", ["sourceId", "normalizedName"])
    .index("by_source_status", ["sourceId", "status"])
    .index("by_canonicalName", ["canonicalName"])
    .index("by_status_foodGroup", ["status", "foodGroup"]),
  personalRecipes: defineTable({
    owner: v.string(),
    title: v.string(),
    servings: v.number(),
    mealType: v.union(
      v.literal("breakfast"),
      v.literal("lunch"),
      v.literal("dinner"),
      v.literal("snack"),
    ),
    ingredients: v.array(
      v.object({
        foodId: v.id("foodCompositionEntries"),
        grams: v.number(),
        version: v.string(),
        updatedAt: v.number(),
      }),
    ),
  }).index("by_owner", ["owner"]),
  personalMenus: defineTable({
    profileId: v.optional(v.id("healthProfiles")),
    // Older menus reference saved recipes. AI plans keep versioned food portions only.
    documents: v.optional(v.array(v.string())),
    schedule: v.optional(
      v.array(
        v.object({
          date: v.string(),
          slot: v.string(),
          recipes: v.array(v.string()),
          ingredients: v.array(
            v.object({
              foodId: v.id("foodCompositionEntries"),
              grams: v.number(),
              version: v.string(),
              updatedAt: v.number(),
            }),
          ),
        }),
      ),
    ),
    owner: v.string(),
    title: v.string(),
    meals: v.array(
      v.object({
        date: v.string(),
        recipeId: v.id("personalRecipes"),
        portions: v.number(),
      }),
    ),
  }).index("by_owner", ["owner"]),
  recipes: defineTable({
    sourceId: v.id("nutritionSources"),
    slug: v.string(),
    title: v.string(),
    titleAm: v.string(),
    summary: v.string(),
    summaryAm: v.string(),
    instructions: v.array(v.string()),
    instructionsAm: v.array(v.string()),
    mealType: v.union(
      v.literal("breakfast"),
      v.literal("lunch"),
      v.literal("dinner"),
      v.literal("snack"),
    ),
    suitableFor: v.array(v.string()),
    ingredients: v.array(
      v.object({
        foodId: v.id("foodCompositionEntries"),
        quantity: v.number(),
        unit: v.string(),
        grams: v.number(),
        optional: v.boolean(),
        substitutionGroup: v.optional(v.string()),
      }),
    ),
    servings: v.number(),
    allergens: v.array(v.string()),
    ncdTags: v.array(v.string()),
    nutrientTotals: v.object({
      energyKcal: v.number(),
      proteinG: v.number(),
      carbohydrateG: v.number(),
      fatG: v.number(),
      fiberG: v.optional(v.number()),
      sodiumMg: v.optional(v.number()),
      addedSugarG: v.optional(v.number()),
    }),
    reviewStatus: v.union(
      v.literal("draft"),
      v.literal("clinicalReview"),
      v.literal("approved"),
      v.literal("archived"),
    ),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    createdBy: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_reviewStatus_mealType", ["reviewStatus", "mealType"])
    .index("by_source_reviewStatus", ["sourceId", "reviewStatus"]),
  infantFeedingPlans: defineTable({
    sourceId: v.id("nutritionSources"),
    ageBand: v.union(
      v.literal("under6m"),
      v.literal("6to8m"),
      v.literal("9to11m"),
      v.literal("12to23m"),
      v.literal("2to5y"),
    ),
    title: v.string(),
    titleAm: v.string(),
    summary: v.string(),
    summaryAm: v.string(),
    feedingFrequency: v.array(v.string()),
    feedingFrequencyAm: v.array(v.string()),
    textureGuidance: v.array(v.string()),
    textureGuidanceAm: v.array(v.string()),
    foodGroupGuidance: v.array(v.string()),
    foodGroupGuidanceAm: v.array(v.string()),
    exampleFoods: v.array(v.string()),
    exampleFoodsAm: v.array(v.string()),
    avoidOrLimit: v.array(v.string()),
    avoidOrLimitAm: v.array(v.string()),
    allergenGuidance: v.array(v.string()),
    safetyWarnings: v.array(v.string()),
    safetyWarningsAm: v.array(v.string()),
    referralTriggers: v.array(v.string()),
    referralTriggersAm: v.array(v.string()),
    reviewStatus: v.union(
      v.literal("draft"),
      v.literal("clinicalReview"),
      v.literal("approved"),
      v.literal("archived"),
    ),
    reviewedBy: v.optional(v.string()),
    reviewedAt: v.optional(v.number()),
    version: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_ageBand_reviewStatus", ["ageBand", "reviewStatus"])
    .index("by_source_reviewStatus", ["sourceId", "reviewStatus"]),
  mealPlans: defineTable({
    userId: v.string(),
    title: v.string(),
    language: v.union(v.literal("en"), v.literal("am")),
    startDate: v.string(),
    endDate: v.string(),
    audience: v.union(
      v.literal("family"),
      v.literal("adult"),
      v.literal("adolescent"),
      v.literal("child"),
      v.literal("pregnantAdult"),
    ),
    goals: v.array(v.string()),
    excludedAllergens: v.array(v.string()),
    excludedFoods: v.array(v.string()),
    sourceVersion: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("saved"),
      v.literal("archived"),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId_startDate", ["userId", "startDate"])
    .index("by_userId_status", ["userId", "status"]),
  mealPlanItems: defineTable({
    planId: v.id("mealPlans"),
    date: v.string(),
    mealType: v.union(
      v.literal("breakfast"),
      v.literal("lunch"),
      v.literal("dinner"),
      v.literal("snack"),
    ),
    recipeId: v.id("recipes"),
    servings: v.number(),
    substitutions: v.array(v.string()),
    nutrientTotals: v.object({
      energyKcal: v.number(),
      proteinG: v.number(),
      carbohydrateG: v.number(),
      fatG: v.number(),
      fiberG: v.optional(v.number()),
      sodiumMg: v.optional(v.number()),
      addedSugarG: v.optional(v.number()),
    }),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_planId_date", ["planId", "date"])
    .index("by_planId_mealType", ["planId", "mealType"]),
});
