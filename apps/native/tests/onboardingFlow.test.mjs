import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const screen = readFileSync(
  new URL("../src/screens/OnboardingScreen.tsx", import.meta.url),
  "utf8",
);

test("first run separates welcome from goal choice", () => {
  assert.match(screen, /useState<"welcome" \| "goal">\("welcome"\)/);
  assert.match(screen, /welcomeCopy\[language\]/);
  assert.match(screen, /setStep\("goal"\)/);
  assert.match(screen, /setStep\("welcome"\)/);
});

test("guests reach home in one tap and sign-in stays visible", () => {
  assert.match(screen, /"\/public\/home"/);
  assert.match(screen, /"\/\(auth\)\/sign-in"/);
  assert.ok(
    existsSync(new URL("../src/app/(auth)/sign-in.tsx", import.meta.url)),
  );
  assert.ok(
    existsSync(new URL("../src/app/public/home.tsx", import.meta.url)),
  );
});

test("goal choices still route through the service catalog", () => {
  assert.match(screen, /serviceRoute\(key, !!isSignedIn\)/);
});
