import { test } from "node:test";
import assert from "node:assert/strict";
import { updateDraft } from "../src/components/nutrition/mealDraft.ts";
import { requestSummary } from "../src/components/portal/requestSummary.ts";

const draft = {
  scope: "first:1",
  values: { foods: ["teff"], recipes: ["r1"], days: "7", excluded: ["nuts"] },
};
test("profile edit preserves selections and the previous draft", () => {
  const next = updateDraft(draft, {
    scope: draft.scope,
    values: { age: "36" },
  });
  assert.deepEqual(next.values, { ...draft.values, age: "36" });
  assert.equal(draft.values.age, undefined);
});
test("a new person or revision never inherits prior choices", () => {
  for (const scope of ["second:1", "first:2"]) {
    const change = { scope, values: { weight: "64" } };
    assert.deepEqual(updateDraft(draft, change), change);
  }
});
test("the combined topic and note are checked without truncating either language", () => {
  for (const length of [499, 500, 501]) {
    const note = "ሀ".repeat(length - 7);
    const { text, tooLong } = requestSummary("Care", note);
    assert.equal(text, "[Care] " + note);
    assert.equal(tooLong, length > 500);
    assert.equal(requestSummary("Longer topic", note).tooLong, true);
  }
});
