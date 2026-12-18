# Meal planning and infant nutrition implementation plan

**Repository baseline:** `main` at commit `2639a46`  
**Related audit:** [Trinity Health roadmap gaps](./trinity-health-roadmap-gaps.md)  
**Scope:** Structured meal plans based on recipes and a food-composition table, plus curated infant and young-child feeding plans by age category for web and mobile.

## Product outcome

Opal generates every new self-service adult meal plan with Gemini File Search. The user supplies age, weight, health status, available foods or grains, recipe choices and meal preferences. The server verifies ingredients, exclusions and portions, then calculates totals from approved food-composition records. If the documents or selections cannot support a plan, offer the Trinity team request without generating a substitute schedule.

A caregiver should also be able to open a feeding plan for a child’s age band and see age-appropriate foods, textures, frequency guidance, safety notes, and referral prompts. The infant feature should be curated first. Personalization should be limited to safe inputs such as age, feeding stage, available foods, and known exclusions until clinical review approves more advanced behavior.

## Current implementation to extend

- Native pantry flow: `apps/native/src/screens/FoodIdeasScreen.tsx`.
- Pantry action: `packages/backend/convex/pantry.ts`.
- Existing local recipe examples: the `recipes` constant in `FoodIdeasScreen.tsx`.
- Existing ingredient and allergen inputs: `FoodIdeasScreen.tsx` and `GuestChoiceChip`.
- Web nutrition utilities: `apps/web/src/lib/nutrition/energyEstimate.ts` and `nutritionEducation.ts`.
- Web Opal calculator: `apps/web/src/components/education/OpalNutritionCalculator.tsx`.
- Education content model: `packages/backend/convex/schema.ts` and `education.ts`.
- Admin content shell: `apps/web/src/app/admin/AdminManager.tsx` and the admin components.
- Reference material: `AIReasources/healthy-diet-guidelines.pdf`, `AIReasources/2.-healthy-diet-24-04-19.pdf`, `AIReasources/Breastfeeding-In-Emergencies_.pdf`, and `AIReasources/Guideline for Infant and Young Child Feeding in Emergencies.pdf`.

## Decisions required before coding

The following decisions should be recorded in the product and clinical review notes before the first migration:

1. **Food-composition source:** confirm the exact table, country context, units, food aliases, and nutrient columns. Record the source name, publication date, serving conventions, and license.
2. **NCD scope:** choose the first supported goals. A practical first release is heart-healthy/lower-sodium, higher-fiber, lower-added-sugar, and general balanced eating. Diabetes-specific, kidney-specific, and therapeutic diets should remain referral-only until a clinician-approved rule set exists.
3. **Serving model:** define household units and grams for each food. Every recipe ingredient must resolve to grams before nutrient totals are calculated.
4. **Infant age bands:** approve the initial bands: under 6 months, 6–8 months, 9–11 months, 12–23 months, and 2–5 years. Confirm whether the product should distinguish corrected age for preterm infants.
5. **Clinical ownership:** assign a nutrition or maternal-child-health reviewer for each content version. Define review status separately from ordinary editorial draft/published status.
6. **Personalization boundary:** decide which inputs are stored. The recommended first release stores child profile age and plan preferences but does not send child health records to Gemini.
7. **Language:** define the Amharic review process and whether food names need regional aliases or transliteration.

## Architecture and shared domain package

Create a shared package under `packages/nutrition` or the repository’s established shared-package convention. It should be platform-neutral and contain no React or Convex imports.

Suggested modules:

```text
packages/nutrition/
  src/
    units.ts
    foodComposition.ts
    nutrientMath.ts
    recipeMath.ts
    mealPlanRules.ts
    infantAgeBands.ts
    infantSafetyRules.ts
    validators.ts
    types.ts
    index.ts
```

The package should provide:

- unit conversion from household measure to grams;
- nutrient totals per ingredient, recipe, serving, meal, and day;
- rounding rules that preserve full precision internally;
- allergen and exclusion checks;
- NCD goal rule evaluation;
- age-band calculation from date of birth;
- infant plan eligibility and safety flags;
- stable error codes for UI translations;
- pure functions that can be tested without a backend or device.

Do not duplicate meal or infant rules in web and native screens. Both clients should call the same Convex functions and share the same calculation package.

## Data model additions

Add versioned, source-aware tables to `packages/backend/convex/schema.ts`. Keep user-owned plans separate from editorial and reference data.

### `nutritionSources`

Stores the origin and review metadata for a food-composition table or clinical guideline.

```ts
{
  name: string,
  version: string,
  jurisdiction: string,
  publishedAt?: number,
  reviewedAt?: number,
  reviewedBy?: string,
  sourceUrl?: string,
  status: "draft" | "approved" | "archived",
  notes?: string,
  createdAt: number,
  updatedAt: number,
}
```

Indexes: status, jurisdiction, updated time.

### `foodCompositionEntries`

Stores one canonical food and its nutrient values per 100 grams or another explicitly declared base.

```ts
{
  sourceId: Id<"nutritionSources">,
  canonicalName: string,
  nameAm: string,
  aliases: string[],
  foodGroup: string,
  basis: "per100g" | "perServing",
  servingLabel?: string,
  servingGrams?: number,
  energyKcal: number,
  proteinG: number,
  carbohydrateG: number,
  fatG: number,
  fiberG?: number,
  sodiumMg?: number,
  addedSugarG?: number,
  calciumMg?: number,
  ironMg?: number,
  vitaminAG?: number,
  allergens: string[],
  ncdTags: string[],
  status: "draft" | "approved" | "archived",
  createdAt: number,
  updatedAt: number,
}
```

Indexes: canonical name, source/status, food group/status, aliases or normalized lookup key.

The importer should reject negative nutrients, missing units, duplicate canonical keys, and ingredient rows that cannot be normalized.

### `recipes`

Stores approved recipes independently from a user’s generated plan.

```ts
{
  sourceId: Id<"nutritionSources">,
  slug: string,
  title: string,
  titleAm: string,
  summary: string,
  summaryAm: string,
  instructions: string[],
  instructionsAm: string[],
  mealType: "breakfast" | "lunch" | "dinner" | "snack",
  suitableFor: string[],
  ingredients: Array<{
    foodId: Id<"foodCompositionEntries">,
    quantity: number,
    unit: string,
    grams: number,
    optional: boolean,
    substitutionGroup?: string,
  }>,
  servings: number,
  allergens: string[],
  ncdTags: string[],
  nutrientTotals: {
    energyKcal: number,
    proteinG: number,
    carbohydrateG: number,
    fatG: number,
    fiberG?: number,
    sodiumMg?: number,
    addedSugarG?: number,
  },
  reviewStatus: "draft" | "clinicalReview" | "approved" | "archived",
  reviewedBy?: string,
  reviewedAt?: number,
  createdBy: string,
  createdAt: number,
  updatedAt: number,
}
```

Persisting calculated totals is useful for fast listing, but the server should be able to recalculate them when the source version changes. Do not accept client-supplied totals as authoritative.

### `mealPlans`

Stores a user-owned plan and the rule context used to create it.

```ts
{
  userId: string,
  title: string,
  language: "en" | "am",
  startDate: string,
  endDate: string,
  audience: "family" | "adult" | "adolescent" | "child" | "pregnantAdult",
  goals: string[],
  excludedAllergens: string[],
  excludedFoods: string[],
  sourceVersion: string,
  status: "draft" | "saved" | "archived",
  createdAt: number,
  updatedAt: number,
}
```

Indexes: user/date, user/status, user/updated time.

### `mealPlanItems`

Keeps meal slots queryable and editable.

```ts
{
  planId: Id<"mealPlans">,
  date: string,
  mealType: "breakfast" | "lunch" | "dinner" | "snack",
  recipeId: Id<"recipes">,
  servings: number,
  substitutions: string[],
  nutrientTotals: {
    energyKcal: number,
    proteinG: number,
    carbohydrateG: number,
    fatG: number,
    fiberG?: number,
    sodiumMg?: number,
    addedSugarG?: number,
  },
  completedAt?: number,
  createdAt: number,
  updatedAt: number,
}
```

Indexes: plan/date, plan/meal type, recipe/date.

### `infantFeedingPlans`

Stores versioned, curated plans by age band. This is not a user-owned medical record.

```ts
{
  sourceId: Id<"nutritionSources">,
  ageBand: "under6m" | "6to8m" | "9to11m" | "12to23m" | "2to5y",
  title: string,
  titleAm: string,
  summary: string,
  summaryAm: string,
  feedingFrequency: string[],
  feedingFrequencyAm: string[],
  textureGuidance: string[],
  textureGuidanceAm: string[],
  foodGroupGuidance: string[],
  foodGroupGuidanceAm: string[],
  exampleFoods: string[],
  exampleFoodsAm: string[],
  avoidOrLimit: string[],
  avoidOrLimitAm: string[],
  allergenGuidance: string[],
  safetyWarnings: string[],
  safetyWarningsAm: string[],
  referralTriggers: string[],
  referralTriggersAm: string[],
  reviewStatus: "draft" | "clinicalReview" | "approved" | "archived",
  reviewedBy?: string,
  reviewedAt?: number,
  version: string,
  createdAt: number,
  updatedAt: number,
}
```

Indexes: age band/status, source/status, review status/updated time.

### Optional user-owned child profile

If the first release needs a personalized age selector, add a minimal `childProfiles` table. Do not reuse `staffProfiles` or expose child data through the public education content table.

```ts
{
  userId: string,
  nickname: string,
  birthDate: string,
  feedingNotes?: string,
  consentedAt: number,
  createdAt: number,
  updatedAt: number,
  archivedAt?: number,
}
```

Use a user/date index. Keep health conditions and growth measurements out of this first table unless clinical governance and retention rules are approved.

## Backend functions

### Reference data and admin functions

Add a `nutrition.ts` Convex module or split by domain:

- `listApprovedFoodEntries` with pagination and normalized search.
- `getApprovedRecipe`.
- `listApprovedRecipes` filtered by meal type, audience, goal, and exclusions.
- `listApprovedInfantPlans` filtered by age band and language.
- `getInfantPlan`.
- `createFoodEntry`, `updateFoodEntry`, `archiveFoodEntry` for admin or nutrition-editor role.
- `createRecipe`, `updateRecipe`, `submitRecipeForReview`, `approveRecipe`, `archiveRecipe`.
- `createInfantPlan`, `updateInfantPlan`, `submitInfantPlanForReview`, `approveInfantPlan`, `archiveInfantPlan`.
- `importFoodCompositionBatch` as an admin-only action or controlled script endpoint.

All public read functions must return only approved records. Draft and clinical-review records are admin/editor-only.

### Meal-plan functions

Add user-owned functions with server-side identity checks:

- `mealPlanner.generate` requires an authenticated adult, consent, a profile, a schedule and available foods or recipes.
- `plannerData.options` checks ownership and composition data before Opal selects foods and portions. The server validates the result and requires evidence from File Search.
- `plannerData.store` saves the schedule and document titles internally. `plannerData.open` checks ownership and food versions on each read.
- `saveMealPlan` changes draft to saved.
- `listMyMealPlans` uses the user/date index and pagination.
- `getMyMealPlan` verifies ownership before returning items.
- `markMealCompleted` updates only the owner’s item.
- `archiveMealPlan` verifies ownership.

The selection engine should filter in this order:

1. approved review status;
2. audience and age suitability;
3. allergen and excluded-food constraints;
4. NCD goal tags and rule limits;
5. meal type and date slot;
6. variety constraints to avoid repeating the same recipe or food group;
7. nutrient and serving range checks.

If no safe recipe matches, return a typed `NO_SAFE_RECIPE_MATCH` result and offer substitutions or a care-team referral. Do not silently relax an allergen or clinical constraint.

### Infant-plan functions

- `getInfantPlanForAge` calculates the age band from a supplied or stored birth date.
- `listInfantPlans` returns only approved plans.
- `saveChildProfile` validates ownership and date bounds.
- `getMyChildProfiles` returns only the current user’s profiles.
- `archiveChildProfile` soft-deletes the profile and associated private preferences.

For a child under 6 months, the first release should present breastfeeding/formula guidance and referral messaging rather than a complementary-food meal generator. For all bands, the response should distinguish general education from clinical advice.

## Deterministic nutrition calculation rules

Implement and test pure functions in `packages/nutrition`:

```ts
calculateIngredientNutrients(entry, grams)
calculateRecipeNutrients(ingredients)
calculateServingNutrients(recipe, servings)
calculateDailyNutrients(items)
checkMealPlanRules(items, goals, exclusions)
getInfantAgeBand(birthDate, today)
```

Rules:

- Convert every ingredient to grams before calculation.
- Calculate nutrient totals from the approved source basis.
- Round only for display. Keep calculation precision internally.
- Include source version in plan records.
- Recalculate on ingredient quantity or serving changes.
- Treat missing optional nutrients as unknown, not zero, unless the source contract says zero.
- Keep allergens separate from nutrient tags.
- Keep clinical eligibility rules separate from general meal preferences.

## AI boundaries

Opal generates the schedule under Trinity’s health guidelines and can also help users with these tasks.

- explain a recipe in plain language;
- translate or simplify approved instructions;
- suggest substitutions from a server-provided safe candidate list;
- answer general questions using approved education sources.

Do not send child profiles, birth dates, feeding logs, or private meal-plan history to Gemini by default. Do not ask Gemini to calculate nutrients, approve recipes, decide allergen safety, or create infant safety rules. If an AI response is shown, label it as generated from approved content and keep the deterministic totals visible beside it.

## Web implementation

Add a web nutrition area under the existing marketing/education or authenticated client experience. Recommended routes:

```text
apps/web/src/app/nutrition/page.tsx
apps/web/src/app/nutrition/meal-plans/page.tsx
apps/web/src/app/nutrition/meal-plans/[planId]/page.tsx
apps/web/src/app/nutrition/infant-feeding/page.tsx
apps/web/src/app/nutrition/infant-feeding/[ageBand]/page.tsx
```

Recommended components:

```text
apps/web/src/components/nutrition/MealPlanBuilder.tsx
apps/web/src/components/nutrition/RecipePicker.tsx
apps/web/src/components/nutrition/MealPlanCalendar.tsx
apps/web/src/components/nutrition/NutrientSummary.tsx
apps/web/src/components/nutrition/InfantAgeSelector.tsx
apps/web/src/components/nutrition/InfantFeedingPlan.tsx
apps/web/src/components/nutrition/SafetyNotice.tsx
```

The meal-plan builder should:

- collect audience, date range, goals, allergies, and exclusions;
- display a preview before saving;
- show daily totals and source version;
- let the user replace one item without rebuilding the whole plan;
- show loading, empty, no-safe-match, error, and offline states;
- require sign-in before persistence while allowing approved infant education to be browsed as a guest.

The infant page should:

- allow age-band browsing without requiring a child profile;
- optionally calculate the band from a saved child birth date after consent;
- separate feeding guidance, example foods, texture progression, safety warnings, and referral triggers;
- link to Ask Opal for general questions and care requests for personal concerns;
- include bilingual content and accessible headings.

## Native implementation

Add Expo Router routes for authenticated and guest access:

```text
apps/native/src/app/public/nutrition.tsx
apps/native/src/app/public/infant-feeding.tsx
apps/native/src/app/(app)/nutrition/meal-plans.tsx
apps/native/src/app/(app)/nutrition/meal-plan/[planId].tsx
apps/native/src/app/(app)/nutrition/infant-feeding.tsx
```

Add screens/components:

```text
apps/native/src/screens/MealPlanBuilderScreen.tsx
apps/native/src/screens/MealPlanDetailScreen.tsx
apps/native/src/screens/InfantFeedingPlanScreen.tsx
apps/native/src/components/nutrition/RecipeCard.tsx
apps/native/src/components/nutrition/NutrientSummaryCard.tsx
apps/native/src/components/nutrition/InfantAgeBandCard.tsx
apps/native/src/components/nutrition/SafetyNotice.tsx
```

Reuse the current `FoodIdeasScreen` ingredient and allergy interaction patterns, but move the hard-coded recipe list into Convex-backed approved recipes. Keep the existing pantry AI flow as an optional “get an idea from these ingredients” action rather than presenting it as the structured meal-plan engine.

Native requirements:

- guest education and infant-plan browsing;
- authenticated save/edit/archive flows;
- large touch targets and accessible labels;
- bilingual copy from the current language store;
- resilient loading and error states;
- no sensitive child data in navigation params;
- deep links that open a plan only after ownership verification.

## Admin implementation

Extend the existing admin shell with nutrition studios. Do not put food-composition and recipe data into the education content table because their fields and approval lifecycle differ.

Recommended admin tabs:

- Food composition.
- Recipes.
- Meal-plan rules.
- Infant feeding plans.
- Nutrition sources and review history.

Admin capabilities:

- CSV import with preview, validation errors, duplicate detection, and rollback.
- Recipe editor with ingredient quantities resolved against canonical foods.
- Nutrient preview per recipe and serving.
- Allergen and NCD tag controls.
- Clinical-review submission and approval history.
- Bilingual title, summary, instructions, warnings, and referral text.
- Archive instead of destructive deletion when a record has been used by a saved plan.

Use the existing `staffProfiles` roles as the starting point. Add a separate nutrition-editor or clinical-reviewer role only after the founder and clinical governance decide who can approve health content. Do not allow ordinary content publishers to approve clinical rules accidentally.

## Safety, privacy, and authorization

### User data

- Every saved meal plan and child profile must include `userId` from the verified Clerk identity, never from a client argument.
- Query and mutation functions must use owner indexes.
- Never return another user’s plan, child profile, or private preference.
- Add archive/delete behavior and document retention.

### Clinical safety

- Infant plans must display age-band and safety warnings in the selected language.
- Add choking, unsafe food, honey, water, food hygiene, and allergen guidance only from reviewed sources.
- Add red-flag referral triggers for poor feeding, dehydration, growth concerns, allergic reactions, and other approved concerns.
- Avoid exact medical prescriptions, therapeutic diets, or disease-treatment claims in the general planner.

### Content governance

Use a two-step status for sensitive records: `clinicalReview` then `approved`. Record reviewer identity, review date, source version, and change notes. Published content must be traceable to the exact source version used in a plan.

### AI privacy

After consent, share age in years, weight in kg, health category, goal, duration, slots and selected food composition with Gemini. Keep user identifiers, recipe titles and calendar dates out of the prompt. Keep age, weight and health status out of saved menus. Infant feeding uses curated age bands.

## Migration and seed strategy

### Step 1: import without publishing

Create the schema and importer. Load the provided food-composition table into draft records. Normalize names, units, aliases, allergens, and nutrients. Generate an import report with rejected rows.

### Step 2: seed a small reviewed recipe set

Start with 20–30 recipes covering breakfast, lunch, dinner, and snack. Include local staples and affordable substitutions. Each recipe should have a reviewer, source version, nutrient totals, allergens, and NCD tags.

### Step 3: seed infant age-band content

Create one reviewed plan for each approved age band. Use the infant and breastfeeding reference PDFs as source records. Keep the first content set small enough for clinical review and bilingual editing.

### Step 4: enable read-only browsing

Release approved recipes and infant plans to web and native as read-only content. Test copy, translations, accessibility, route behavior, and source display.

### Step 5: enable saved meal plans

Add authenticated plan creation, editing, completion, and archive flows. Monitor no-match rates and user correction patterns.

### Step 6: enable rule-based personalization

Add goals, exclusions, audience filtering, and safe substitutions after the base plan flow is stable. Do not enable disease-specific personalization until separately approved.

## Testing plan

### Unit tests

- Unit conversion and nutrient arithmetic.
- Recipe and serving totals.
- Daily plan totals.
- Allergen and excluded-food rules.
- NCD goal constraints.
- Age-band boundaries on the day before and day of each transition.
- Date parsing across time zones.
- Import validation and duplicate handling.

### Convex tests

- A signed-out user cannot save a plan or child profile.
- A user cannot read or mutate another user’s plan.
- Draft and clinical-review content is hidden from public reads.
- Archived recipes cannot be selected for new plans.
- Admin and clinical-review permissions are enforced server-side.
- No-safe-match responses do not relax exclusions.

### Web and native tests

- Meal-plan builder loading, success, empty, no-match, and error states.
- Recipe replacement updates totals.
- Infant plan browsing works for guests.
- Saved child profile derives the correct age band.
- Bilingual labels and warnings render correctly.
- Deep links require ownership before displaying private plans.
- Ask Opal links open the correct route without placing sensitive data in the URL.

### Manual clinical review

For each age band and NCD goal, review:

- recommended foods and portions;
- allergy and choking warnings;
- unsafe-food exclusions;
- language accuracy;
- referral wording;
- source attribution and version;
- behavior when no safe plan can be generated.

## Delivery milestones

### Milestone 1: domain contract

**Output:** approved source contract, age bands, nutrient fields, rule boundaries, shared types, and test fixtures.

**Exit criteria:** product and clinical reviewers sign off on the data dictionary and safety boundaries.

### Milestone 2: reference data pipeline

**Output:** `nutritionSources`, food-composition importer, validation report, admin draft views, and initial reviewed recipe/infant records.

**Exit criteria:** all published records have source, version, units, and reviewer metadata.

### Milestone 3. AI selection and deterministic calculations

**Output:** shared calculation package, recipe totals, meal-plan rule engine, age-band calculator, and unit tests.

**Exit criteria:** server and client tests agree on fixed fixtures and no unsafe exclusion is bypassed.

### Milestone 4: web read-only experience

**Output:** public infant feeding pages, approved recipe browsing, nutrient summaries, source display, and bilingual UI.

**Exit criteria:** guest browsing works and sensitive content is not exposed.

### Milestone 5: saved meal plans

**Output:** authenticated builder, plan detail, item replacement, completion, archive, and Convex ownership rules on web and native.

**Exit criteria:** a user can create, reopen, edit, and delete/archive their own plan from both platforms.

### Milestone 6: controlled personalization

**Output:** audience filtering, allergies, exclusions, NCD goal rules, safe substitutions, and no-safe-match referral flow.

**Exit criteria:** clinical review passes representative plans and edge cases.

### Milestone 7: production rollout

**Output:** monitoring, audit events, admin runbook, content review calendar, feature flag, support scripts, and rollback plan.

**Exit criteria:** the feature can be disabled without losing user data and the team can identify the source version for every saved plan.

## Acceptance criteria

A release is ready when all of the following are true:

- A user can generate a saved meal plan from approved recipes and a versioned food-composition table.
- Every displayed nutrient total can be traced to ingredient quantities and a source version.
- Allergens and excluded foods are enforced on the server.
- NCD goal rules are explicit, testable, and limited to the approved first-release scope.
- A caregiver can browse an approved feeding plan for every supported age band.
- Infant plans show feeding frequency, texture, example foods, avoid/limit guidance, safety warnings, and referral triggers.
- Child age-band selection works from a birth date without exposing the child profile in a URL.
- Web and native use the same calculation and validation rules.
- Admins can import, edit, review, approve, archive, and audit recipes and infant plans.
- AI is not the source of nutrient values or infant safety rules.
- Ownership, deletion, bilingual content, accessibility, and offline/error states are tested.
- The product team can identify the reviewer and source version behind every published plan.
