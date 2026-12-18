# Trinity Health Solution roadmap gaps

**Audit basis:** `main` at commit `2639a46`  
**Scope:** Current web app, Expo native app, Convex schema/functions, authentication, administration, and the founder-approved roadmap.

## Executive finding

The repository already contains the main product shell: bilingual learning content, Ask Opal, pantry-based AI meal ideas, onboarding profiles, care requests, appointments, staff dashboards, an admin CMS, and a general adult nutrition estimate. The agreed roadmap is not yet represented as a complete product model.

The largest gaps are structured nutrition data and longitudinal tracking. The current meal feature generates an AI idea from typed ingredients, but it does not create a nutrition-validated plan from a recipe and food-composition dataset. The current calculator estimates adult energy and macronutrients, but it does not display BMI or support pregnancy, infancy, or child growth calculations. The mobile app has no pregnancy-day tracker or child nutrition tracker.

## Current structure

| Area | Current implementation | Main limitation |
|---|---|---|
| Web | Next.js app in `apps/web` with marketing, learning, Ask Opal, client portal, staff, and admin routes | No public company/team page and no structured nutrition-plan product surface |
| Mobile | Expo Router app in `apps/native` with public/authenticated tabs, food ideas, learning, Opal, care, notes, and staff routes | No pregnancy tracker, child tracker, infant feeding-plan route, or nutrition-plan route |
| Backend | Convex functions in `packages/backend/convex` | Schema has profiles and content, but no recipes, food composition entries, meal plans, tracker logs, or growth records |
| Identity and roles | Clerk identity plus `staffProfiles`; designated admins come from `ADMIN_EMAILS` | Founder email must be configured explicitly; the note does not contain a complete email address |
| Reference content | `AIReasources/` includes healthy-diet, antenatal, preconception, breastfeeding, and infant-feeding PDFs | Content is not yet normalized into machine-readable meal, age-band, or tracker rules |

## Roadmap gap matrix

| Agreed item | Current state | Gap level | Missing implementation |
|---|---|---:|---|
| Meal plan from recipes and food-composition table for NCDs | Pantry screen has a fixed ingredient list, three local sample recipe matches, and a Gemini `generateMealIdea` action | High | Recipe and food-composition data model, nutrient calculation, NCD-safe constraints, meal-plan persistence, weekly planning UI, admin data management, and source/version metadata |
| BMI plus protein and calorie calculation panel | Web has an adult energy calculator and onboarding stores optional BMI, height, weight, age, and formula sex | Medium-high | BMI is not displayed in the calculator; the existing estimate is adult-only and explicitly excludes pregnancy, lactation, minors, and clinical conditions; there is no shared web/mobile calculator panel or saved result history |
| Infant nutrition or feeding plan by age category | Infant prompts and child audience choices exist in Opal and pantry; the website has `child-feeding.jpg` | High | Age bands, complementary-feeding rules, breastmilk/formula guidance, texture/allergen progression, portion examples, safety warnings, plan generation, and age-specific content management |
| Grant admin role to founder email | Backend supports `ADMIN_EMAILS`; designated email receives effective admin access and can bootstrap a staff profile | Low for code, operational for configuration | Add the exact founder email to Convex and web environment configuration, verify Clerk email claim matching, sign in once, and confirm `/admin` and admin Convex mutations |
| Replace Explore learning action with Ask Opal redirect | Web has `/ask-opal`; native has a full Opal screen, while `apps/native/src/app/explore.tsx` redirects to `/public/home` | Medium | Replace the Explore CTA/route target with `/public/opal` or authenticated Opal route, update labels and accessibility text, and add route tests for signed-in and guest users |
| Mobile update: pregnancy-day and child nutrition trackers beside nutrition plan | Mobile has onboarding, food ideas, Opal, care, and profile, but no tracker route or tracker tables | High | Gestational-day model, due-date/last-menstrual-period workflow, daily pregnancy entries, child profile and age calculation, feeding/growth logs, charts, reminders, offline behavior, privacy controls, and nutrition-plan linking |
| Team composition / company page | Admin and staff team directories exist for internal operations; the public marketing site has services, learning, contact, and product pages | Medium | Public `/about` or `/team` route, company story, team composition and roles, bilingual content, responsive navigation/footer links, SEO metadata, and a content ownership workflow |

## Detailed findings and implementation requirements

### 1. Meal plans need a deterministic nutrition domain

`apps/native/src/screens/FoodIdeasScreen.tsx` and `packages/backend/convex/pantry.ts` currently support ingredient selection, audience selection, allergen exclusions, consent, and an AI-generated meal idea. The local recipe list is hard-coded in the screen. The backend returns title, summary, steps, and a tip, but no nutrient quantities, servings, cost, daily totals, or evidence source.

The project needs these backend concepts:

- `foodCompositionEntries`: canonical food name, local aliases, serving unit, grams per unit, energy, protein, carbohydrate, fat, fiber, sodium, and relevant micronutrients.
- `recipes`: bilingual title, ingredients with quantities, preparation steps, serving count, meal type, audience suitability, allergens, and source/version.
- `mealPlans`: owner, date range, target audience, health goals, selected meals, estimated totals, status, and consent/version metadata.
- `mealPlanItems`: recipe reference, meal slot, servings, substitutions, and calculated nutrients.
- `nutritionSources` or equivalent provenance metadata so the source table and update date are visible to administrators.

The NCD requirement needs explicit rule boundaries. At minimum, the plan engine should support lower-sodium guidance, high-fiber substitutions, added-sugar limits, unsaturated-fat guidance, portion control, and a clinical escalation path. It should not silently produce disease-specific prescriptions for diabetes, hypertension, renal disease, pregnancy, or other conditions without approved rules and clinician review.

The AI should be used for explanation and substitution language after deterministic calculations. It should not be the source of nutrient values. Meal plans should be persisted so users can reopen, edit, save, and share them across web and mobile.

### 2. BMI and nutrition calculations are only partially implemented

`apps/web/src/lib/nutrition/energyEstimate.ts` calculates BMR, TDEE, a baseline protein target, and broad fat/carbohydrate ranges. `OpalNutritionCalculator.tsx` renders the panel. `packages/backend/convex/onboarding.ts` calculates and stores BMI when an eligible adult onboarding profile includes height and weight.

The gap is that the panel does not calculate or display BMI even though the profile model stores it. The calculator also has two separate standards files with different activity-level types and output shapes: `energyEstimate.ts` and `nutritionEducation.ts`. These should be consolidated into one shared domain module to avoid different answers on web and mobile.

The implementation should add:

- BMI calculation with adult-only educational classification and a clear limitation for children and pregnancy.
- Protein calculation that distinguishes baseline reference from plan target and explains the selected rule.
- Calories shown as BMR and estimated daily energy, with the activity factor visible.
- A shared calculation package consumed by web and native.
- Unit validation, boundary tests, formula tests, bilingual copy, and explicit no-diagnosis language.
- Optional local save of the result or a user-owned nutrition snapshot, only after a clear consent decision.

The existing exclusion of minors, pregnancy, lactation, and clinical conditions is appropriate as a safety boundary. Those groups need separate approved calculators or referral flows rather than the adult formula being widened casually.

### 3. Infant feeding requires age-band content, not only prompts

The current code mentions a six-month-old in Opal quick prompts and exposes `child` as a pantry audience. These are entry points, not an infant feeding plan. There is no infant profile, age-in-months calculation, feeding schedule, food texture progression, breastfeeding/formula state, allergen introduction state, or growth concern flow.

The minimum age bands should be agreed with the clinical team before implementation. A useful product structure is:

- birth to under 6 months;
- 6 to 8 months;
- 9 to 11 months;
- 12 to 23 months;
- 2 to 5 years.

Each plan needs age-appropriate feeding frequency, texture, responsive-feeding guidance, food-group variety, iron-rich foods, allergen safety, choking warnings, hygiene guidance, and referral triggers. The content should be sourced from the existing infant-feeding and breastfeeding PDFs, reviewed by the appropriate health professional, and stored as versioned bilingual content. AI can explain a selected plan, but the age-band rules and red-flag content should come from curated records.

### 4. The founder admin role is configurable but not yet granted

`packages/backend/convex/auth.ts` and `apps/web/src/lib/server/adminAccess.ts` both read `ADMIN_EMAILS`. A matching verified Clerk email receives an effective admin role. `staff.ensureMyProfile` can create or activate the admin profile on first use. The admin UI already exposes team and content management, and the Convex mutations enforce admin access.

The note contains an incomplete placeholder rather than a usable email address. The operational task is therefore:

1. Obtain the exact founder email.
2. Add it to the Convex environment variable `ADMIN_EMAILS`.
3. Add the same value to the web deployment environment if the web admin gate reads it server-side.
4. Confirm the Clerk primary email is verified and normalized to the same address.
5. Sign in once and run the staff profile bootstrap.
6. Verify admin-only queries and mutations, including team role changes and content publishing.

Do not hard-code the founder address in source code. Keep the existing environment-based design.

### 5. Explore should become Ask Opal

The native route `apps/native/src/app/explore.tsx` currently redirects to `/public/home`, so it does not represent a learning destination or Ask Opal destination. The native app already has a complete `OpalScreen` and public/authenticated Opal routes. The web app already has `/ask-opal` and an Opal chat component.

The missing work is navigation consistency:

- Change the visible Explore label to Ask Opal wherever it is rendered.
- Route guest users to `/public/opal` and signed-in users to the authenticated Opal tab or canonical Opal route.
- Update the native tab configuration and any marketing/mobile-app CTA that still says Explore.
- Keep `/explore` as a compatibility redirect if external links already use it, but redirect it to Ask Opal rather than home.
- Add route tests for guest, signed-in, and deep-link behavior.

The current Opal implementation already has consent, source links, safety classification, urgent/clinical responses, and health tools. The redirect is the main gap, not the assistant foundation.

### 6. Pregnancy-day and child nutrition tracking need new product models

The current `onboardingProfiles` table stores broad audience, age, support, activity, eating patterns, goals, and optional adult measurements. It does not store a pregnancy start date, estimated due date, gestational day, child identity, birth date, feeding logs, growth measurements, or tracker events.

Pregnancy tracker requirements:

- pregnancy profile with last menstrual period or estimated due date, pregnancy status, and consent;
- calculated gestational age and day/week display with date-boundary tests;
- daily nutrition, hydration, symptoms, appointments, and reminder entries;
- links from the day view to the approved pregnancy nutrition plan;
- urgent symptom prompts that route to care rather than Opal-only advice;
- edit, pause, export, and delete controls for sensitive data.

Child tracker requirements:

- one or more child profiles with nickname, birth date, sex if clinically required, and caregiver ownership;
- age in months and age-band transitions;
- feeding log for breastmilk, formula, complementary foods, water, and allergy observations;
- optional growth entries such as weight and length/height with charting and clinician referral thresholds;
- plan linkage, reminders, and offline-first entry with later sync;
- caregiver permission and deletion controls.

These records contain sensitive health and child data. The schema must use authenticated ownership, avoid sending raw tracker data to Gemini by default, add auditability for staff access, and define retention/deletion behavior before launch.

### 7. The public company/team page is absent

The public web route tree has marketing home, products, services, learning, Ask Opal, notes, portal, staff, and admin routes. It has no public `/about` or `/team` route. The internal staff roster is not a substitute for a public company page because it exposes operational roles and is protected for staff use.

Add a public page with:

- company purpose and origin;
- team composition by function, such as clinical, nutrition, counseling, product, and operations;
- named team members only where consent and publication approval exist;
- bilingual copy and responsive layout;
- a route in the marketing header and footer;
- SEO metadata and sitemap inclusion;
- content ownership, publication status, and image alt text.

If the team changes frequently, model the public page as managed content rather than hard-coding it into a marketing component. The existing admin CMS can be extended with a `teamContent` or `companyContent` table, but public profile data should be separate from `staffProfiles`.

## Cross-cutting gaps

### Shared domain package

Nutrition rules currently live in web-only utilities and hard-coded native screens. Create a shared package for validators, age bands, BMI, energy, protein, food composition, meal-plan totals, and tracker date calculations. Keep UI copy and platform-specific presentation outside that package.

### Clinical governance and provenance

The repository includes health reference PDFs, but the new features need a documented source-to-rule workflow. Each calculation and plan rule should carry source, review date, reviewer, language version, and change history. Admin publishing alone is not enough for clinical content without a review state.

### Privacy and authorization

The current project has Convex ownership and staff role checks for existing features. New pregnancy and child records need explicit owner indexes and staff access rules. Avoid exposing child profiles or health tracker details through broad admin queries. Add audit events for staff reads and mutations where required by the operating policy.

### Mobile parity

The web nutrition calculator and Ask Opal tools are ahead of native structured nutrition support. New shared domain logic should be delivered to web and native together. Each feature needs route-level loading, error, empty, offline, and consent states on both platforms.

### Testing and release gates

The repository TODO still identifies missing automated end-to-end coverage. The roadmap requires tests for:

- nutrition formula boundaries and BMI classifications;
- age-band transitions and pregnancy-day calculations;
- recipe nutrient totals and allergen/NCD constraints;
- user ownership and staff/admin authorization;
- Ask Opal redirects for guest and authenticated routes;
- admin email bootstrap and role changes;
- public team route, metadata, and sitemap inclusion.

## Recommended delivery order

### Phase 0: decisions and safety contracts

Confirm the founder email, approved clinical reviewers, target country/reference tables, NCD scope, age-band definitions, privacy retention rules, and whether tracker entries are local-only or synced.

### Phase 1: shared nutrition foundation

Create the shared nutrition package, normalize the food-composition table, define recipe and meal-plan schemas, add deterministic nutrient totals, and finish BMI/protein/calorie output with tests.

### Phase 2: curated feeding plans

Import and review infant, child, pregnancy, and breastfeeding guidance. Build age-band plans with source/version metadata and clinician escalation rules. Expose the plans on web first and native in the same release.

### Phase 3: mobile trackers

Add pregnancy and child profiles, daily logs, nutrition-plan linking, reminders, offline behavior, ownership, deletion, and audit rules.

### Phase 4: navigation and public trust surfaces

Replace Explore with Ask Opal, add the public company/team page, connect marketing navigation, update route manifests, and add route tests.

### Phase 5: admin operations and rollout

Configure the founder admin email, add admin tools for food composition, recipes, plans, age-band content, and public team content. Run authorization, clinical review, bilingual copy, and release validation before enabling the new features for all users.

## Acceptance criteria for the roadmap

- A user can create or view a meal plan whose nutrient totals come from versioned food-composition records rather than AI text.
- The calculator shows BMI, energy, protein, and clear eligibility boundaries on web and native.
- A caregiver can open an age-appropriate infant or child feeding plan and see safety and referral guidance.
- A pregnant user can see a calculated pregnancy day/week and connect it to an approved nutrition plan.
- Child and pregnancy records are owned by the account, protected from unauthorized staff access, and deletable.
- The Explore action no longer lands on home; it opens Ask Opal for both guest and signed-in users.
- The founder’s verified email receives admin access through environment configuration and can manage approved content.
- The public company/team page is reachable from the web navigation, bilingual, responsive, and included in the route manifest and sitemap.
- Automated tests cover calculations, route behavior, authorization, and the main create/edit/delete flows.
