import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const screen = readFileSync(
  new URL("../src/screens/LoginScreen.tsx", import.meta.url),
  "utf8",
);

test("sign-in is bilingual with reused Amharic copy", () => {
  assert.match(screen, /ይግቡ ወይም መለያ ይፍጠሩ/);
  assert.match(screen, /በጉግል ወይም በስልክ ይግቡ/);
  assert.match(screen, /የኢሜይል አድራሻ/);
});

test("OAuth failure shows visible recovery, not console only", () => {
  assert.doesNotMatch(screen, /console\.error\("OAuth error"/);
  assert.match(screen, /Google sign-in did not finish/);
  assert.match(screen, /accessibilityRole="alert"/);
});
