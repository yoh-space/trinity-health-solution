import assert from "node:assert/strict";
import test from "node:test";
import type { UserIdentity } from "convex/server";
import {
  ADMIN_EMAILS,
  requireAdmin,
  staffAccess,
  getEffectiveRole,
  isAdminAccessConfigured,
  isDesignatedAdminEmail,
} from "../convex/auth.ts";

test("unknown or missing roles fail closed", () => {
  assert.equal(getEffectiveRole({ email: "client@example.com" }), undefined);
  assert.equal(
    getEffectiveRole({ email: "client@example.com", role: "staff" }),
    undefined,
  );
  assert.equal(getEffectiveRole({}), undefined);
});

test("recognized staff roles resolve without broadening privileges", () => {
  assert.equal(getEffectiveRole({ role: "counselor" }), "counselor");
  assert.equal(getEffectiveRole({ role: "clinician" }), "clinician");
  assert.equal(getEffectiveRole({ role: "admin" }), "admin");
});

test("administrator email bootstrap is explicit and normalized", () => {
  if (!isAdminAccessConfigured()) {
    assert.equal(isDesignatedAdminEmail("bootstrap-admin@example.com"), false);
  }

  assert.equal(isDesignatedAdminEmail(""), false);
  assert.equal(isDesignatedAdminEmail(undefined), false);
});

function fixture(
  profiles: { role: string; active: boolean }[],
  overrides: Partial<UserIdentity> = {},
) {
  const identity: UserIdentity = {
    subject: "clerk-42",
    issuer:
      process.env.CLERK_JWT_ISSUER_DOMAIN ||
      "https://clerk.trinityhealthsolution.com.et",
    tokenIdentifier: "issuer|42",
    ...overrides,
  };
  const ctx = {
    auth: { getUserIdentity: async () => identity },
    db: {
      query(table: string) {
        assert.equal(table, "staffProfiles");
        return {
          withIndex(index: string, filter: (q: unknown) => void) {
            assert.equal(index, "by_clerkUserId");
            filter({
              eq(field: string, value: string) {
                assert.equal(field, "clerkUserId");
                assert.equal(value, "clerk-42");
              },
            });
            return { take: async (n: number) => profiles.slice(0, n) };
          },
        };
      },
    },
  } as unknown as Parameters<typeof staffAccess>[0];
  return { ctx, identity };
}

test("linked admins can publish without email or metadata", async () => {
  const admin = { role: "admin", active: true };
  for (const profiles of [[admin], [admin, admin]]) {
    const { ctx } = fixture(profiles);
    assert.equal((await requireAdmin(ctx)).role, "admin");
  }
});

test("inactive, conflicting and demoted profiles override stale admin claims", async () => {
  const admin = { role: "admin", active: true };
  const clinician = { role: "clinician", active: true };
  for (const profiles of [
    [],
    [clinician],
    [{ ...admin, active: false }],
    [admin, clinician],
    [admin, { ...admin, active: false }],
  ]) {
    const { ctx } = fixture(profiles, { role: "admin" });
    await assert.rejects(requireAdmin(ctx), /admin access required/);
  }
});

test("only verified allowlisted email bootstraps access, and inactive profiles block it", async () => {
  const email = "bootstrap-test@example.invalid";
  ADMIN_EMAILS.add(email);
  try {
    for (const emailVerified of [false, undefined, true]) {
      const { ctx } = fixture([], {
        email: email.toUpperCase(),
        emailVerified,
      });
      if (emailVerified) assert.equal((await requireAdmin(ctx)).role, "admin");
      else await assert.rejects(requireAdmin(ctx));
    }
    const { ctx } = fixture([{ role: "admin", active: false }], {
      email,
      emailVerified: true,
    });
    await assert.rejects(requireAdmin(ctx));
  } finally {
    ADMIN_EMAILS.delete(email);
  }
});

test("a different Clerk issuer cannot use the same profile ID", async () => {
  const { ctx } = fixture([{ role: "admin", active: true }], {
    issuer: "https://different.invalid",
  });
  await assert.rejects(requireAdmin(ctx));
});
