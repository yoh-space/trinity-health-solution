import test from "node:test";
import assert from "node:assert/strict";
import {
  checkRelease,
  hasCredentialLink,
  packageName,
  frontend,
} from "../../../tools/scripts/clerk-android.mjs";

test("Android releases reject development and unrelated Clerk instances", () => {
  const app = { android: { package: packageName }, scheme: "trinityhealth" };
  const gradle = "applicationId '" + packageName + "'";
  const key = "pk_live_" + Buffer.from(frontend + "$").toString("base64url");
  checkRelease(app, key, gradle);
  for (const bad of [undefined, key.replace("live", "test"), "pk_live_other"])
    assert.throws(() => checkRelease(app, bad, gradle));
  assert.throws(() => checkRelease(app, key, "applicationId 'other'"));
});
test("passkeys require a matching signed Android app credential association", () => {
  const fingerprint = "AB".repeat(32);
  const target = {
    namespace: "android_app",
    package_name: packageName,
    sha256_cert_fingerprints: [fingerprint],
  };
  const link = {
    relation: ["delegate_permission/common.get_login_creds"],
    target,
  };
  assert.ok(hasCredentialLink([link], fingerprint.toLowerCase()));
  for (const change of [
    { namespace: "other" },
    { package_name: "other" },
    { sha256_cert_fingerprints: [] },
  ]) {
    assert.equal(
      hasCredentialLink(
        [{ ...link, target: { ...target, ...change } }],
        fingerprint,
      ),
      false,
    );
  }
  assert.equal(
    hasCredentialLink([{ ...link, relation: [] }], fingerprint),
    false,
  );
});
