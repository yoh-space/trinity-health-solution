import { test } from "node:test";
import assert from "node:assert/strict";
import {
  requestFilter,
  requestsHref,
} from "../src/components/portal/portalRoutes.ts";

test("request links preserve the list filter after refresh and closing details", () => {
  for (const status of [
    "all",
    "submitted",
    "inReview",
    "contacted",
    "closed",
  ]) {
    const id = "request&status=closed";
    const url = new URL(requestsHref(status, id), "https://example.org");
    assert.equal(url.pathname, "/portal");
    assert.equal(url.searchParams.get("tab"), "requests");
    assert.equal(url.searchParams.get("request"), id);
    const restored = requestFilter(url.searchParams.get("status"));
    assert.equal(restored, status);
    url.searchParams.delete("request");
    assert.equal(requestsHref(restored), url.pathname + url.search);
  }
});
test("unrecognized filters safely restore all requests", () => {
  for (const value of [
    null,
    "",
    "all",
    "admin",
    "constructor",
    "CLOSED",
    "submitted&request=1",
  ]) {
    assert.equal(requestsHref(requestFilter(value)), "/portal?tab=requests");
  }
});
