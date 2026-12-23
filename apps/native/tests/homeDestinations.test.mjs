import test from "node:test";
import assert from "node:assert/strict";
import { resolveHomeDestination } from "../src/constants/homeDestinations.ts";

test("pantry and infant links open infant feeding, not Care", () => {
  assert.deepEqual(resolveHomeDestination("/#pantry", true), {
    kind: "route",
    path: "/public/infant-feeding",
  });
  assert.deepEqual(resolveHomeDestination("/infant-feeding", false), {
    kind: "route",
    path: "/public/infant-feeding",
  });
});

test("known services route explicitly for guest and signed-in", () => {
  assert.equal(
    resolveHomeDestination("/ask-opal", true).path,
    "/(app)/(tabs)/opal",
  );
  assert.equal(resolveHomeDestination("/ask-opal", false).path, "/public/opal");
  assert.equal(resolveHomeDestination("/learn", false).path, "/public/learn");
  assert.equal(
    resolveHomeDestination("/portal/consultations/new", true).path,
    "/(app)/(tabs)/care",
  );
  assert.equal(resolveHomeDestination("/nutrition", false).path, "/public/food");
  assert.equal(resolveHomeDestination("/calculator", false).path, "/calculator");
  assert.equal(resolveHomeDestination("/maternal", true).path, "/maternal");
});

test("unknown internal links fall back to Home, external stays external", () => {
  assert.equal(resolveHomeDestination("/", true).path, "/(app)/(tabs)");
  assert.equal(resolveHomeDestination("/something-new", false).path, "/public/home");
  assert.deepEqual(resolveHomeDestination("https://example.org", false), {
    kind: "external",
    url: "https://example.org",
  });
});
