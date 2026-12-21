/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai_gemini from "../ai/gemini.js";
import type * as ai_mealSelection from "../ai/mealSelection.js";
import type * as ai_opalContext from "../ai/opalContext.js";
import type * as ai_opalPrompt from "../ai/opalPrompt.js";
import type * as appointments from "../appointments.js";
import type * as auth from "../auth.js";
import type * as careRequests from "../careRequests.js";
import type * as cookbook from "../cookbook.js";
import type * as dashboard from "../dashboard.js";
import type * as education from "../education.js";
import type * as educationSeedData from "../educationSeedData.js";
import type * as mealPlanner from "../mealPlanner.js";
import type * as notes from "../notes.js";
import type * as nutrition from "../nutrition.js";
import type * as nutritionImport from "../nutritionImport.js";
import type * as onboarding from "../onboarding.js";
import type * as opal from "../opal.js";
import type * as openai from "../openai.js";
import type * as pantry from "../pantry.js";
import type * as plannerData from "../plannerData.js";
import type * as products from "../products.js";
import type * as seed from "../seed.js";
import type * as seedCatalog from "../seedCatalog.js";
import type * as services from "../services.js";
import type * as staff from "../staff.js";
import type * as utils from "../utils.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "ai/gemini": typeof ai_gemini;
  "ai/mealSelection": typeof ai_mealSelection;
  "ai/opalContext": typeof ai_opalContext;
  "ai/opalPrompt": typeof ai_opalPrompt;
  appointments: typeof appointments;
  auth: typeof auth;
  careRequests: typeof careRequests;
  cookbook: typeof cookbook;
  dashboard: typeof dashboard;
  education: typeof education;
  educationSeedData: typeof educationSeedData;
  mealPlanner: typeof mealPlanner;
  notes: typeof notes;
  nutrition: typeof nutrition;
  nutritionImport: typeof nutritionImport;
  onboarding: typeof onboarding;
  opal: typeof opal;
  openai: typeof openai;
  pantry: typeof pantry;
  plannerData: typeof plannerData;
  products: typeof products;
  seed: typeof seed;
  seedCatalog: typeof seedCatalog;
  services: typeof services;
  staff: typeof staff;
  utils: typeof utils;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
