import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const screen = readFileSync(
  new URL("../src/screens/FoodIdeasScreen.tsx", import.meta.url),
  "utf8",
);

test("nutrition splits one meal idea from my plan, preserving state", () => {
  assert.match(screen, /useState<"idea" \| "plan">\("idea"\)/);
  assert.match(screen, /accessibilityRole="tab"/);
  assert.match(screen, /display: mode === "plan" \? "flex" : "none"/);
  assert.match(screen, /display: mode === "idea" \? "flex" : "none"/);
  assert.match(screen, /One meal idea/);
  assert.match(screen, /My plan/);
});
