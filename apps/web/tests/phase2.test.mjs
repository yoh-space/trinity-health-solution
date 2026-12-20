import { test } from "node:test";
import assert from "node:assert/strict";
import { portalTab } from "../src/components/portal/portalRoutes.ts";

test("portal restores bookmarked views and defaults to overview on Back or invalid tabs", () => {
  for (const tab of [
    "appointments",
    "profile",
    "saved",
    "requests",
    "new-request",
  ]) {
    assert.equal(portalTab(tab), tab);
    assert.equal(portalTab(null), "overview");
  }
  for (const tab of ["", "unknown", "admin", "https://example.org"])
    assert.equal(portalTab(tab), "overview");
});
