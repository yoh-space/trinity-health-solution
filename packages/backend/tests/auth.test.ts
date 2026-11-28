import assert from "node:assert/strict";
import test from "node:test";
import {
  getEffectiveRole,
  isAdminAccessConfigured,
  isDesignatedAdminEmail,
} from "../convex/auth.ts";

test("unknown or missing roles fail closed", () => {
  assert.equal(getEffectiveRole({ email: "client@example.com" }), undefined);
  assert.equal(getEffectiveRole({ email: "client@example.com", role: "staff" }), undefined);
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
