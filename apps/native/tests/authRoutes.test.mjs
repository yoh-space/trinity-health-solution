import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTHENTICATED_OPAL_TAB,
  PUBLIC_OPAL_ROUTE,
  opalRouteFor,
  resolveExploreRoute,
} from "../src/constants/authRoutes.ts";

test("explore waits for Clerk to load", () => {
  assert.equal(resolveExploreRoute(false, false), null);
  assert.equal(resolveExploreRoute(false, true), null);
  assert.equal(resolveExploreRoute(false, undefined), null);
});

test("explore sends guests to public Opal", () => {
  assert.equal(resolveExploreRoute(true, false), PUBLIC_OPAL_ROUTE);
  assert.equal(resolveExploreRoute(true, undefined), PUBLIC_OPAL_ROUTE);
});

test("explore sends signed-in users to the Opal tab", () => {
  assert.equal(resolveExploreRoute(true, true), AUTHENTICATED_OPAL_TAB);
});

test("opal card route is auth-aware", () => {
  assert.equal(opalRouteFor(false), PUBLIC_OPAL_ROUTE);
  assert.equal(opalRouteFor(true), AUTHENTICATED_OPAL_TAB);
});
