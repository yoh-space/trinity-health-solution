/// <reference types="vite/client" />
// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import schema from "./schema";
import { api } from "./_generated/api";
import { anyApi } from "convex/server";
const modules = import.meta.glob("./**/*.ts");
const issuer = "https://profiles.example";
vi.stubEnv("CLERK_JWT_ISSUER_DOMAIN", issuer);
const user = {
  issuer,
  subject: "one",
  email: "one@example.org",
  emailVerified: true,
};
const legacy = {
  audience: "myself",
  age: "age18to39",
  ageYears: 31,
  formulaSex: "female" as const,
  heightCm: 165,
  weightKg: 64,
  activity: "active",
  goals: ["healthyEating"],
  eatingPatterns: ["plantBased"],
  support: [],
  otherSupport: "",
  otherGoal: "",
  generalSupport: false,
  meals: "",
  consultation: "",
  otherConsultation: "",
};
test("guests, unverified accounts and unrelated issuers cannot access care", async () => {
  const t = convexTest(schema, modules);
  for (const actor of [
    t,
    t.withIdentity({ ...user, emailVerified: false }),
    t.withIdentity({ ...user, issuer: "https://elsewhere.example" }),
  ]) {
    expect(await actor.query(api.onboarding.canUseCare, {})).toBe(false);
    await expect(
      actor.mutation(api.onboarding.ensureHealthProfile, {}),
    ).rejects.toThrow(/Sign in/);
    await expect(
      actor.mutation(api.onboarding.saveProfile, { ...legacy, consent: true }),
    ).rejects.toThrow(/Sign in/);
    await expect(
      actor.mutation(api.careRequests.create, {
        consent: true,
        contactMethod: "email",
        contactDetails: user.email,
        requestType: "clinical",
      }),
    ).rejects.toThrow(/Sign in/);
    await expect(
      actor.action(api.opal.ask, {
        consented: true,
        language: "en",
        question: "Food?",
      }),
    ).rejects.toThrow(/Sign in/);
    await expect(
      actor.action(api.pantry.generateMealIdea, {
        consented: true,
        language: "en",
        ingredients: ["rice"],
        audience: "family",
        excludedAllergens: [],
        includeProfilePreferences: false,
      }),
    ).rejects.toThrow(/Sign in/);
    await expect(
      actor.action(anyApi.mealPlanner.generate, {
        consent: true,
        age: 32,
        weightKg: 60,
        health: "general",
        start: "2026-10-01",
        days: 1,
        slots: ["lunch"],
        foods: [],
        recipes: [],
        excluded: [],
        goal: "balanced",
      }),
    ).rejects.toThrow(/Sign in/);
  }
});
test("migration is repeatable, private, preserves timestamps and never grants AI consent", async () => {
  const t = convexTest(schema, modules);
  await t.run((ctx) =>
    ctx.db.insert("onboardingProfiles", {
      ...legacy,
      userId: user.subject,
      updatedAt: 1000,
      consentedAt: 500,
    }),
  );
  const me = t.withIdentity(user);
  expect(await me.query(api.onboarding.canUseCare, {})).toBe(true);
  const id = await me.mutation(api.onboarding.ensureHealthProfile, {});
  expect(
    await t
      .withIdentity({ ...user, email: "new@example.org" })
      .mutation(api.onboarding.ensureHealthProfile, {}),
  ).toEqual(id);
  expect(await me.query(api.onboarding.myHealthProfile, {})).toMatchObject({
    profile: { reportedAge: 31, needsReview: true },
    latestMeasurement: { weightKg: 64, recordedAt: 1000 },
  });
  expect(
    await t
      .withIdentity({ ...user, subject: "two" })
      .query(api.onboarding.myHealthProfile, {}),
  ).toBeNull();
  expect(
    await t.run((ctx) => ctx.db.query("consentRecords").take(2)),
  ).toMatchObject([{ purpose: "storage", recordedAt: 500 }]);
  await me.mutation(api.onboarding.saveProfile, {
    ...legacy,
    consent: true,
    weightKg: 65,
  });
  expect(
    await t.run((ctx) => ctx.db.query("healthMeasurements").take(3)),
  ).toHaveLength(2);
  expect(
    (await me.query(api.onboarding.myHealthProfile, {}))?.latestMeasurement
      ?.weightKg,
  ).toBe(65);
});
test("child and family records stay separate from the adult", async () => {
  const t = convexTest(schema, modules);
  await t.run((ctx) =>
    ctx.db.insert("onboardingProfiles", {
      ...legacy,
      audience: "child",
      userId: user.subject,
      updatedAt: 1000,
      consentedAt: 500,
    }),
  );
  const me = t.withIdentity(user);
  await me.mutation(api.onboarding.ensureHealthProfile, {});
  const result = await me.query(api.onboarding.myHealthProfile, {});
  expect(result?.latestMeasurement).toBeNull();
  expect(result?.profile.reportedAge).toBeUndefined();
  expect(result?.profile.goals).toBeUndefined();
  expect((await me.query(api.onboarding.getProfile, {}))?.audience).toBe(
    "child",
  );
});
test("a fresh account starts empty and can save a clinical request", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user);
  await me.mutation(api.onboarding.ensureHealthProfile, {});
  const first = await me.query(api.onboarding.myHealthProfile, {});
  expect(first?.latestMeasurement).toBeNull();
  expect(first?.profile.reportedAge).toBeUndefined();
  expect(
    await t.run((ctx) => ctx.db.query("consentRecords").first()),
  ).toBeNull();
  await me.mutation(api.careRequests.create, {
    consent: true,
    contactMethod: "email",
    contactDetails: user.email,
    requestType: "clinical",
  });
  expect(await me.query(api.careRequests.listMine, {})).toHaveLength(1);
  expect(
    await t
      .withIdentity({ ...user, subject: "different" })
      .query(api.careRequests.listMine, {}),
  ).toEqual([]);
});

test("phase 2 exposes versioned requirements and keeps dependents private", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user);
  const other = t.withIdentity({
    ...user,
    subject: "two",
    email: "two@example.org",
  });

  const requirements = await me.query(
    anyApi.onboarding.serviceRequirements,
    {},
  );
  expect(requirements.map((item: { service: string }) => item.service)).toEqual(
    ["opal", "adultNutrition", "mealPlanning", "infantFeeding", "counselling"],
  );
  expect(requirements[3]).toMatchObject({
    version: "personalization-v2",
    fields: expect.arrayContaining(["selectedPerson", "birthDate"]),
  });

  await me.mutation(anyApi.onboarding.ensureHealthProfile, {});
  const dependentId = await me.mutation(anyApi.onboarding.createDependent, {
    displayName: "Baby A",
    relationship: "child",
    birthDate: "2025-04-12",
    authorizationConfirmed: true,
  });
  const profiles = await me.query(anyApi.onboarding.myCareProfiles, {});
  expect(profiles).toHaveLength(2);
  expect(profiles).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        id: dependentId,
        kind: "dependent",
        relationship: "child",
        authorizationStatus: "guardianConfirmed",
      }),
    ]),
  );
  expect(await other.query(anyApi.onboarding.myCareProfiles, {})).toEqual([]);
  await expect(
    me.mutation(anyApi.onboarding.createDependent, {
      displayName: "Baby B",
      relationship: "child",
      authorizationConfirmed: true,
    }),
  ).rejects.toThrow(/birth date/);
});

test("dashboard authorization, append-only corrections and withdrawal", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user);
  const other = t.withIdentity({ ...user, subject: "another" });
  const d = anyApi.dashboard;
  const profileId = await me.mutation(api.onboarding.ensureHealthProfile, {});
  const target = { profileId };
  for (const fn of [
    d.getOverview,
    d.listMeasurements,
    d.listConsents,
    d.serviceInputs,
  ]) {
    await expect(other.query(fn, target)).rejects.toThrow(/unavailable/);
  }
  const edit = {
    ...target,
    displayName: "A",
    birthDate: "1993-01-01",
    goals: ["healthyEating"],
    eatingPatterns: [],
    language: "am",
  };
  await expect(
    me.mutation(d.updateProfileBasics, { ...edit, revision: 0 }),
  ).rejects.toThrow(/Storage/);
  await me.mutation(d.setConsent, {
    ...target,
    purpose: "storage",
    granted: true,
    revision: 0,
  });
  await me.mutation(d.updateProfileBasics, { ...edit, revision: 1 });
  const m = { ...target, heightCm: 170, weightKg: 65, revision: 2 };
  await expect(other.mutation(d.recordMeasurement, m)).rejects.toThrow(
    /unavailable/,
  );
  await expect(
    me.mutation(d.recordMeasurement, { ...m, weightKg: 0 }),
  ).rejects.toThrow(/Adult/);
  await me.mutation(d.recordMeasurement, m);
  await expect(me.mutation(d.recordMeasurement, m)).rejects.toThrow(/changed/);
  await me.mutation(d.recordMeasurement, { ...m, weightKg: 66, revision: 3 });
  expect(await me.query(d.listMeasurements, target)).toMatchObject([
    { weightKg: 66 },
    { weightKg: 65 },
  ]);
  expect(await me.query(d.serviceInputs, target)).toMatchObject({
    weightKg: 66,
  });
  let revision = 4;
  for (const purpose of ["opal", "consultation"]) {
    for (const granted of [true, false]) {
      await me.mutation(d.setConsent, {
        ...target,
        purpose,
        granted,
        revision: revision++,
      });
      expect(await me.query(d.sharingAllowed, { ...target, purpose })).toBe(
        granted,
      );
      if (purpose === "opal")
        expect(await me.query(api.onboarding.hasProfile, {})).toBe(granted);
    }
  }
  await me.mutation(d.setConsent, {
    ...target,
    purpose: "storage",
    granted: false,
    revision,
  });
  expect(await me.query(d.serviceInputs, target)).toBeNull();
  await expect(
    me.mutation(api.onboarding.saveProfile, { ...legacy, consent: true }),
  ).rejects.toThrow(/withdrawn/);
});
test("dependent authorization and stale identifiers fail closed", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const args = {
    displayName: "Baby",
    relationship: "child",
    authorizationConfirmed: true,
  } as const;
  await expect(
    me.mutation(api.onboarding.createDependent, {
      ...args,
      birthDate: "2025-02-30",
    }),
  ).rejects.toThrow(/birth date/);
  const profileId = await me.mutation(api.onboarding.createDependent, {
    ...args,
    birthDate: "2025-02-23",
  });
  const d = anyApi.dashboard;
  await me.mutation(d.setConsent, {
    profileId,
    purpose: "storage",
    granted: true,
    revision: 0,
  });
  await expect(
    me.mutation(d.recordMeasurement, {
      profileId,
      revision: 1,
      weightKg: 60,
      heightCm: 160,
    }),
  ).rejects.toThrow(/Adult/);
  await t.run((ctx) =>
    ctx.db.patch("healthProfiles", profileId, {
      authorizationStatus: undefined,
    }),
  );
  expect(await me.query(d.listProfiles, {})).toEqual([]);
  await expect(me.query(d.getOverview, { profileId })).rejects.toThrow(
    /unavailable/,
  );
  await t.run((ctx) => ctx.db.delete("healthProfiles", profileId));
  await expect(me.query(d.getOverview, { profileId })).rejects.toThrow(
    /unavailable/,
  );
});

test("older clients cannot replace corrected values or restore Opal access", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const d = anyApi.dashboard;
  await me.mutation(api.onboarding.saveProfile, { ...legacy, consent: true });
  const profileId = await me.mutation(api.onboarding.ensureHealthProfile, {});
  await me.mutation(d.updateProfileBasics, {
    profileId,
    revision: 1,
    displayName: "Test",
    birthDate: "1992-03-01",
    language: "en",
    goals: ["familyMeals"],
    eatingPatterns: [],
  });
  await me.mutation(d.recordMeasurement, {
    profileId,
    revision: 2,
    heightCm: 166,
    weightKg: 67,
  });
  await me.mutation(d.setConsent, {
    profileId,
    revision: 3,
    purpose: "opal",
    granted: true,
  });
  expect(
    await me.query(anyApi.onboarding.getOpalProfileContext, {}),
  ).toMatchObject({ goals: ["familyMeals"] });
  await me.mutation(d.setConsent, {
    profileId,
    revision: 4,
    purpose: "opal",
    granted: false,
  });
  await me.mutation(api.onboarding.saveProfile, { ...legacy, consent: true });
  expect(await me.query(api.onboarding.getProfile, {})).toMatchObject({
    heightCm: 166,
    weightKg: 67,
    goals: ["familyMeals"],
  });
  expect(
    await me.query(anyApi.onboarding.getOpalProfileContext, {}),
  ).toBeNull();
  expect(await me.query(anyApi.onboarding.getMealIdeaPreferences, {})).toEqual({
    hasProfile: false,
    preferences: [],
  });
});

test("drafts resume privately, stale writers fail and Opal only sees authorized context", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user),
    other = t.withIdentity({ ...user, subject: "two" });
  const profileId = await me.mutation(api.onboarding.ensureHealthProfile, {});
  const p = anyApi.personalization,
    d = anyApi.dashboard;
  await me.mutation(d.setConsent, {
    profileId,
    revision: 0,
    purpose: "storage",
    granted: true,
  });
  const answers = { health: "hypertension", diet: "mixed", allergens: ["egg"] };
  const data = { profileId, revision: 1, version: 0, answers, finish: false };
  await me.mutation(p.saveIntake, data);
  expect(
    await t.withIdentity(user).query(p.progress, { profileId }),
  ).toMatchObject({ draft: answers, version: 1 });
  await expect(other.query(p.progress, { profileId })).rejects.toThrow();
  await expect(me.mutation(p.saveIntake, data)).rejects.toThrow(
    /Draft changed/,
  );
  await expect(
    me.mutation(p.saveIntake, {
      ...data,
      version: 1,
      answers: { allergens: ["none", "egg"] },
    }),
  ).rejects.toThrow();
  await me.mutation(p.saveIntake, { ...data, version: 1, finish: true });
  const context = {
    profileId,
    revision: 2,
    today: "2026-01-01",
    nutrition: true,
  };
  expect(await me.query(p.opalContext, context)).toBeNull();
  await me.mutation(d.setConsent, {
    profileId,
    revision: 2,
    purpose: "opal",
    granted: true,
  });
  const scoped = { ...context, revision: 3 };
  expect(await me.query(p.opalContext, scoped)).toMatchObject({
    health: "hypertension",
    allergies: ["egg"],
  });
  expect(
    await me.query(p.opalContext, { ...scoped, nutrition: false }),
  ).toEqual({ audience: "myself", goals: [] });
  await expect(other.query(p.opalContext, scoped)).rejects.toThrow();
  await me.mutation(p.saveIntake, { ...data, revision: 3 });
  await me.mutation(d.setConsent, {
    profileId,
    revision: 3,
    purpose: "storage",
    granted: false,
  });
  expect(await me.query(p.opalContext, { ...scoped, revision: 4 })).toBeNull();
  await expect(
    me.query(p.mealContext, { profileId, revision: 4 }),
  ).rejects.toThrow();
  expect(await t.run((ctx) => ctx.db.query("intakeDrafts").first())).toBeNull();
});

test("consultation approval pins the exact revision and follows the current assignment", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const profileId = await me.mutation(api.onboarding.ensureHealthProfile, {});
  const p = anyApi.personalization,
    d = anyApi.dashboard;
  await me.mutation(d.setConsent, {
    profileId,
    revision: 0,
    purpose: "storage",
    granted: true,
  });
  await me.mutation(p.saveIntake, {
    profileId,
    answers: { health: "general", allergens: ["egg"] },
    version: 0,
    revision: 1,
    finish: true,
  });
  const args = { profileId, requestType: "clinical" };
  expect(await me.query(p.previewRequest, args)).toBeNull();
  await me.mutation(d.setConsent, {
    profileId,
    revision: 2,
    purpose: "consultation",
    granted: true,
  });
  const snapshot = await me.query(p.previewRequest, args);
  expect(
    JSON.stringify(
      await me.query(p.previewRequest, {
        profileId,
        requestType: "counselling",
      }),
    ),
  ).not.toContain("egg");
  const request = {
    requestType: "clinical",
    consent: true,
    contactMethod: "email",
    contactDetails: user.email,
    snapshot,
  } as const;
  await expect(
    me.mutation(api.careRequests.create, {
      ...request,
      snapshot: { ...snapshot, fields: [] },
    }),
  ).rejects.toThrow(/Review/);
  const requestId = await me.mutation(api.careRequests.create, request);
  await me.mutation(p.saveIntake, {
    profileId,
    answers: { allergens: ["fish"] },
    version: 0,
    revision: 3,
    finish: true,
  });
  await expect(me.mutation(api.careRequests.create, request)).rejects.toThrow(
    /Review/,
  );
  expect(await me.query(api.careRequests.listMine, {})).toHaveLength(1);
  const doc = t.withIdentity({ ...user, subject: "doctor" });
  await t.run(async (ctx) => {
    await ctx.db.insert("staffProfiles", {
      clerkUserId: "doctor",
      role: "clinician",
      displayName: "Test",
      specialty: "Nutrition",
      availability: "available",
      active: true,
      createdBy: "seed",
      createdAt: 1,
      updatedAt: 1,
    });
    await ctx.db.patch("careRequests", requestId, {
      assignedTo: "doctor",
      status: "inReview",
    });
  });
  await expect(me.mutation(p.openSnapshot, { requestId })).rejects.toThrow();
  const accessId = await doc.mutation(p.openSnapshot, { requestId });
  expect(await doc.query(p.readSnapshot, { accessId })).toMatchObject({
    fields: snapshot.fields,
  });
  expect(await me.query(p.readSnapshot, { accessId })).toBeNull();
  await t.run((ctx) =>
    ctx.db.patch("careRequests", requestId, { assignedTo: "second" }),
  );
  expect(await doc.query(p.readSnapshot, { accessId })).toBeNull();
  await t.run((ctx) =>
    ctx.db.patch("careRequests", requestId, {
      assignedTo: "doctor",
      status: "closed",
    }),
  );
  expect(await doc.query(p.readSnapshot, { accessId })).toBeNull();
});
test("service counters accept fixed events and persist no client details", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const report = anyApi.serviceMetrics.report;
  vi.stubEnv("SERVICE_METRICS", "disabled");
  await me.mutation(report, { event: "leftUnsaved" });
  expect(
    await t.run((ctx) => ctx.db.query("serviceCounts").first()),
  ).toBeNull();
  vi.stubEnv("SERVICE_METRICS", "enabled");
  try {
    await expect(
      t.mutation(report, { event: "leftUnsaved" }),
    ).rejects.toThrow();
    await expect(
      me.mutation(report, { event: "leftUnsaved", email: user.email }),
    ).rejects.toThrow();
    for (let i = 0; i < 2; i++)
      await me.mutation(report, { event: "leftUnsaved" });
    const rows = await t.run((ctx) => ctx.db.query("serviceCounts").take(2));
    expect(rows).toHaveLength(1);
    expect(rows[0].total).toBe(2);
    expect(Object.keys(rows[0]).sort()).toEqual([
      "_creationTime",
      "_id",
      "day",
      "event",
      "total",
    ]);
  } finally {
    vi.stubEnv("SERVICE_METRICS", "disabled");
  }
});

test("guided intake resumes per service and shares only a completed, current approval", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const profileId = await me.mutation(api.onboarding.ensureHealthProfile, {});
  const d = anyApi.dashboard,
    g = anyApi.guided,
    p = anyApi.personalization;
  const target = { profileId, service: "pregnancy" };
  const request = { ...target, requestType: "clinical" };
  const partial = { stage: "second" };
  const answers = { ...partial, support: "review" };
  await expect(
    me.mutation(g.save, { ...target, revision: 0, answers }),
  ).rejects.toThrow();
  await me.mutation(d.setConsent, {
    profileId,
    revision: 0,
    purpose: "storage",
    granted: true,
  });
  await me.mutation(g.save, { ...target, revision: 1, answers: partial });
  expect(await t.withIdentity(user).query(g.load, target)).toMatchObject({
    entry: { answers: partial },
  });
  expect(
    (await me.query(g.load, { ...target, service: "breastfeeding" })).entry,
  ).toBeUndefined();
  await expect(
    t.withIdentity({ ...user, subject: "two" }).query(g.load, target),
  ).rejects.toThrow();
  await expect(
    me.mutation(g.save, { ...target, revision: 1, answers }),
  ).rejects.toThrow();
  await expect(
    me.mutation(g.save, {
      ...target,
      revision: 2,
      answers: { stage: "invalid" },
    }),
  ).rejects.toThrow();
  await me.mutation(d.setConsent, {
    profileId,
    revision: 2,
    purpose: "consultation",
    granted: true,
  });
  expect(await me.query(p.previewRequest, request)).toBeNull();
  await me.mutation(g.save, { ...target, revision: 3, answers });
  expect(
    JSON.stringify(
      await me.query(p.previewRequest, { profileId, requestType: "clinical" }),
    ),
  ).not.toContain("Second");
  expect(
    await me.query(p.previewRequest, { ...request, service: "counselling" }),
  ).toBeNull();
  const snapshot = {
    ...(await me.query(p.previewRequest, request)),
    service: "pregnancy",
  };
  expect(snapshot.fields).toContainEqual({
    label: "Current trimester",
    value: "Second",
  });
  const payload = {
    snapshot,
    requestType: "clinical",
    consent: true,
    contactMethod: "email",
    contactDetails: user.email,
  } as const;
  await me.mutation(api.careRequests.create, payload);
  await me.mutation(g.save, {
    ...target,
    revision: 4,
    answers: { ...answers, stage: "third" },
  });
  await expect(me.mutation(api.careRequests.create, payload)).rejects.toThrow(
    /Review/,
  );
  await me.mutation(d.setConsent, {
    profileId,
    revision: 5,
    purpose: "storage",
    granted: false,
  });
  expect(await me.query(g.load, target)).toBeNull();
  expect(
    (await t.run((ctx) => ctx.db.get("healthProfiles", profileId)))?.guided,
  ).toBeUndefined();
  expect(
    (await t.run((ctx) => ctx.db.query("careSnapshots").first()))?.fields,
  ).toEqual(snapshot.fields);
});

test("Opal limits feeding context to the selected child's stage and checks follow-up privacy", async () => {
  const t = convexTest(schema, modules),
    me = t.withIdentity(user);
  const profileId = await me.mutation(anyApi.onboarding.createDependent, {
    displayName: "Child A",
    relationship: "child",
    authorizationConfirmed: true,
    birthDate: "2025-01-01",
  });
  const d = anyApi.dashboard,
    p = anyApi.personalization;
  await me.mutation(d.setConsent, {
    profileId,
    revision: 0,
    purpose: "storage",
    granted: true,
  });
  await me.mutation(d.setConsent, {
    profileId,
    revision: 1,
    purpose: "opal",
    granted: true,
  });
  await me.mutation(p.saveIntake, {
    profileId,
    revision: 2,
    version: 0,
    answers: { feeding: "review", allergens: ["egg"] },
    finish: true,
  });
  const profile = { profileId, revision: 3 };
  const context = await me.query(p.opalContext, {
    ...profile,
    today: "2025-10-01",
    nutrition: true,
    feeding: true,
  });
  expect(context).toEqual({
    audience: "child",
    ageBand: "under5",
    feedingStage: "9to11m",
    feeding: "review",
    allergies: ["egg"],
    goals: [],
  });
  const args = {
    consented: true,
    language: "en",
    question: "When to start solids?",
    topic: "feeding",
    includeProfileContext: true,
    profileConsented: true,
    profile,
  };
  expect(await me.action(anyApi.opal.ask, args)).toMatchObject({
    redFlag: "clinical",
    safety: true,
  });
  await expect(
    me.action(anyApi.opal.ask, {
      ...args,
      previousQuestion: "Email me at one@example.org",
    }),
  ).rejects.toThrow(/INVALID_CONTEXT/);
  expect(
    await me.action(anyApi.opal.ask, {
      ...args,
      question: "My baby is choking, what should I do?",
    }),
  ).toMatchObject({ redFlag: "urgent" });
});

test("bookmarks are idempotent, scoped, and require a verified client", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user);
  const other = t.withIdentity({ ...user, subject: "second" });
  const args = { lesson: "pregnancy", saved: true };
  await expect(t.mutation(anyApi.education.bookmark, args)).rejects.toThrow();
  await me.mutation(anyApi.education.bookmark, args);
  await me.mutation(anyApi.education.bookmark, args);
  expect(await me.query(anyApi.education.bookmarks, {})).toEqual(["pregnancy"]);
  expect(await other.query(anyApi.education.bookmarks, {})).toEqual([]);
  await expect(
    me.mutation(anyApi.education.bookmark, { ...args, lesson: "missing" }),
  ).rejects.toThrow();
  await me.mutation(anyApi.education.bookmark, { ...args, saved: false });
  expect(await me.query(anyApi.education.bookmarks, {})).toEqual([]);
});
test("meal history is paginated and only owned links resolve", async () => {
  const t = convexTest(schema, modules);
  const me = t.withIdentity(user);
  const other = t.withIdentity({ ...user, subject: "second" });
  const first = await me.run(async (ctx) => {
    const owner = (await ctx.auth.getUserIdentity())!.tokenIdentifier;
    const ids = [];
    for (let i = 0; i < 21; i++)
      ids.push(
        await ctx.db.insert("personalMenus", {
          owner,
          title: String(i),
          meals: [],
        }),
      );
    return ids[0];
  });
  const result = await me.query(anyApi.cookbook.menuHistory, {
    paginationOpts: { cursor: null, numItems: 20 },
  });
  expect(result.page).toHaveLength(20);
  const next = await me.query(anyApi.cookbook.menuHistory, {
    paginationOpts: { cursor: result.continueCursor, numItems: 20 },
  });
  expect(next.page[0]._id).toBe(first);
  expect(
    await other.query(anyApi.cookbook.ownedMenu, { menu: first }),
  ).toBeNull();
  expect(await me.query(anyApi.cookbook.ownedMenu, { menu: first })).toBe(
    first,
  );
  expect(
    await me.query(anyApi.cookbook.ownedMenu, { menu: "invalid" }),
  ).toBeNull();
});
