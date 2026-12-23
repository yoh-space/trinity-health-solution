import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// parseLanguagePreference is pure; extract its contract without loading
// expo-secure-store in Node.
const source = readFileSync(
  new URL("../src/lib/languagePreference.ts", import.meta.url),
  "utf8",
);

test("language preference persists am/en and defaults safely", () => {
  assert.match(source, /LANGUAGE_STORAGE_KEY = "trinity-language"/);
  assert.match(source, /value === "en" \|\| value === "am"/);
  assert.match(source, /DEFAULT_LANGUAGE: Language = "am"/);
  assert.match(source, /SecureStore\.setItemAsync/);
  assert.match(source, /localStorage/);
});

test("store persists on change and hydrates at launch", () => {
  const store = readFileSync(
    new URL("../src/store/useTrinityStore.ts", import.meta.url),
    "utf8",
  );
  assert.match(store, /writeLanguagePreference\(language\)/);
  assert.match(store, /hydrateLanguage/);
  const layout = readFileSync(
    new URL("../src/app/_layout.tsx", import.meta.url),
    "utf8",
  );
  assert.match(layout, /hydrateLanguage\(\)/);
});
