import assert from "node:assert/strict";
import test from "node:test";
import { focus } from "../lib/opal/focus.ts";
import { classifyOpalQuestion } from "../lib/opal/safety.ts";
test("explicit topics override detection and local foods work in both languages", () => {
  assert.equal(focus("What goes with injera?"), "nutrition");
  assert.equal(focus("ተጨማሪ ምግብ"), "feeding");
  assert.equal(focus("What about tomorrow?", "feeding"), "feeding");
  assert.equal(focus("What goes with injera?", "general"), "general");
  assert.equal(focus("How can I clean water?"), "general");
});
test("urgent symptoms take precedence over educational wording", () => {
  assert.equal(
    classifyOpalQuestion("My baby is choking, what should I do?"),
    "urgent",
  );
  assert.equal(classifyOpalQuestion("መተንፈስ አልቻልኩም እንዴት እርዳታ ላግኝ?"), "urgent");
  assert.equal(
    classifyOpalQuestion("Guidelines for breastfeeding in emergencies"),
    "safe",
  );
});
