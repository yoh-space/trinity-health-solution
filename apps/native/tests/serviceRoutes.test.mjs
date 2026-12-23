import test from "node:test";
import assert from "node:assert/strict";
import { services, serviceRoute } from "../src/constants/serviceRoutes.ts";
import { existsSync } from "node:fs";

test("all seven service choices have bilingual labels and guest destinations", () => {
  assert.equal(Object.keys(services).length, 7);
  for (const [key, [en, am]] of Object.entries(services)) {
    assert.ok(en && am && en !== am);
    const guest = serviceRoute(key, false);
    assert.match(guest, /^\/(public\/|maternal$|calculator$)/);
    for (const path of [guest, serviceRoute(key, true)])
      assert.ok(
        existsSync(new URL("../src/app" + path + ".tsx", import.meta.url)),
        path,
      );
  }
});
test("personal services retain signed-in routes", () => {
  for (const [service, tab] of Object.entries({
    care: "care",
    meals: "food",
    opal: "opal",
  })) {
    assert.equal(serviceRoute(service, true), "/(app)/(tabs)/" + tab);
    assert.equal(serviceRoute(service, false), "/public/" + tab);
  }
});
