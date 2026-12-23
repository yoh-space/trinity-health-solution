import test from "node:test";
import assert from "node:assert/strict";
import { pickTodayRequest } from "../src/lib/todayPriority.ts";

test("contacted outranks in-review and submitted; closed omitted", () => {
  const picked = pickTodayRequest([
    { status: "submitted", updatedAt: 30 },
    { status: "closed", updatedAt: 40 },
    { status: "contacted", updatedAt: 10 },
    { status: "inReview", updatedAt: 20 },
  ]);
  assert.equal(picked.status, "contacted");
});

test("empty, loading and all-closed show nothing", () => {
  assert.equal(pickTodayRequest(undefined), null);
  assert.equal(pickTodayRequest([]), null);
  assert.equal(pickTodayRequest([{ status: "closed" }]), null);
});
