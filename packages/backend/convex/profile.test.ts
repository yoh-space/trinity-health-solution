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
    version: "phase-2-v1",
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
