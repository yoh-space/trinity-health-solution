import { test } from "node:test";
import assert from "node:assert/strict";
import { validContact } from "../src/components/portal/requestSummary.ts";

test("contact methods reject mismatched or malformed details", () => {
  assert.ok(validContact("email", " client@example.org "));
  assert.ok(validContact("phone", "+251 (91) 234-5678"));
  for (const value of [
    "",
    "123456",
    "1234567890123456",
    "abc1234567",
    "1234567@example.org",
  ])
    assert.equal(validContact("phone", value), false);
  for (const value of [
    "123456789",
    "a@b",
    "a b@example.org",
    "a".repeat(250) + "@example.org",
  ])
    assert.equal(validContact("email", value), false);
});
