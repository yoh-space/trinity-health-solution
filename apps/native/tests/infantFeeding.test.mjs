import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const screen = readFileSync(
  new URL("../src/screens/InfantFeedingScreen.tsx", import.meta.url),
  "utf8",
);

test("referral triggers are rendered with a care action", () => {
  assert.match(screen, /plan\.referralTriggersAm/);
  assert.match(screen, /referralTriggers\s*\)\.map/);
  assert.match(screen, /When to seek care/);
  assert.match(screen, /referralBox/);
});

test("age selection uses accessible tiles, not default buttons", () => {
  assert.match(screen, /accessibilityState=\{\{ selected \}\}/);
  assert.match(screen, /ageTile/);
  assert.doesNotMatch(screen, /title=\{am \? b\.am : b\.en\}/);
});
