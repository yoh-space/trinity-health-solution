import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("Opal keeps emergency guidance visible", () => {
  const opal = read("../src/screens/OpalScreen.tsx");
  assert.match(opal, /emergencyNote/);
  assert.match(opal, /contact emergency services immediately/);
});

test("learning labels filtering accurately and notes list is reachable", () => {
  const learning = read("../src/screens/LearningScreen.tsx");
  assert.doesNotMatch(learning, /Picked for you/);
  assert.ok(existsSync(new URL("../src/app/(app)/notes/index.tsx", import.meta.url)));
  const profile = read("../src/screens/ProfileSettingsScreen.tsx");
  assert.match(profile, /\/\(app\)\/notes/);
});

test("staff deactivation requires confirmation", () => {
  const team = read("../src/screens/StaffTeamScreen.tsx");
  assert.match(team, /Deactivate staff member\?/);
  assert.match(team, /style: "cancel"/);
});
