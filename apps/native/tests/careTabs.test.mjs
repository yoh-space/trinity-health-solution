import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const screen = readFileSync(
  new URL("../src/screens/CareRequestScreen.tsx", import.meta.url),
  "utf8",
);

test("care separates new request intake from my requests history", () => {
  assert.match(screen, /useState<"new" \| "mine">\("new"\)/);
  assert.match(screen, /accessibilityRole="tab"/);
  assert.match(screen, /careTab === "mine"/);
});

test("status and date precede the reference id in history", () => {
  const dateAt = screen.indexOf("styles.requestDate");
  const refAt = screen.indexOf("styles.requestReference");
  assert.ok(dateAt > 0 && refAt > dateAt);
});
