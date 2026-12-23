# Trinity Health Solution — Native mobile UX audit and implementation plan

**Status** — Proposed implementation, based on [main at 8524fb0](https://github.com/yoh-space/trinity-health-solution/tree/8524fb0). The seven phases below track the mobile redesign separately from the [unified personalization roadmap](../UNIFIED_PERSONALIZATION.md).

**First priority** — Make the first session useful. A new user should be able to choose a goal, answer only relevant questions and see a useful result. A returning user should open Home and pick up where they left off.

## Audit scope and evidence

The review covered 41 route files and their supporting screens. Twelve React Native Web previews were inspected with simulated accounts and service data. Eight existing native tests passed at the audit baseline. Physical Android devices, live sign-in, production data, clinical content and staff permissions still require verification. Priorities below reflect design judgment, not measured user outcomes.

### Findings by journey

| Priority | Journey | Evidence and impact | Planned response |
| --- | --- | --- | --- |
| Critical | Launch and onboarding | [First launch](../../apps/native/src/app/index.tsx) and [guest Home](../../apps/native/src/app/public/home.tsx) reuse the same service picker. Seven equal rows give no preview of the outcome. Going Home feels like starting over. | Separate first-run guidance from everyday discovery. Give guests a one-tap exit to Home. |
| Critical | Guest meals, care and Opal | [Guest destinations](../../apps/native/src/screens/GuestServiceScreen.tsx) offer sign-in, lessons or email where the user expects a plan, chat or tracked request. | Explain current limits before collecting input. Add safe guest endpoints in Phase 4. |
| Critical | Authentication | [Login](../../apps/native/src/screens/LoginScreen.tsx) uses English-only copy and logs OAuth failures without a visible recovery action. | Bilingual sign-in, retry and email fallback. Restore the intended service after sign-in. |
| Critical | Infant feeding | [Age selection](../../apps/native/src/screens/InfantFeedingScreen.tsx) uses stacked default buttons. The screen declares referral fields but does not render the age-specific triggers. | Verify the approved response and show safety and referral guidance prominently. Prioritize this safety check independently of the visual rollout. |
| High | Signed-in Home | [Service routing](../../apps/native/src/screens/TrinityHomeScreen.tsx) sends unrecognized internal links, including the fallback pantry link, to Care. Several sections compete for attention. | Use explicit destinations and prioritize the next relevant action. |
| High | Nutrition | [Food ideas](../../apps/native/src/screens/FoodIdeasScreen.tsx) stacks a pantry planner and a separate meal generator. The calculator expands eight activity choices inline. | Separate quick ideas from full plans and move activity choices into a focused selector. |
| High | Care | [Care requests](../../apps/native/src/screens/CareRequestScreen.tsx) combines intake and history and emphasizes an internal ID after submission. | Separate requests and appointments. Show status, expected follow-up and a tracking action. |
| High | Opal | [Chat](../../apps/native/src/screens/OpalScreen.tsx) includes topic, profile, intake and conversation controls in one journey. | Lead with the question. Reveal relevant context, consent and sources when needed. |
| Medium | Learning, maternal guidance and saved items | Maternal choices open filtered lessons. The library calls filtered results “Picked for you.” Guest saving interrupts reading. | Label filtering accurately, preserve reading position and return to the selected lesson after authentication. |
| Medium | Notes, community and updates | Note creation and detail routes exist, but the notes list has no identified active route. Several messages are English-only. | Restore a discoverable private list. Localize editing, external link and update recovery states. |
| Medium | Staff | Admin, clinician and counselor dashboards, queues and directories combine metrics, request actions and scheduling. | Prioritize the next task and open details on demand. Preserve role checks and limit private information in previews. |
| Medium | Profile and navigation | The new grouped Profile layout works well. [Language state](../../apps/native/src/store/useTrinityStore.ts) defaults to Amharic in memory. Settings redirects to the public profile. | Persist language, preserve signed-in navigation context and simplify family and health editing. |

## First-run design

Use the pacing of a fitness app with Trinity's own identity. Aim for two to five screens depending on the task. Learning and open exploration can bypass intake entirely.

```mermaid
flowchart TD
  Launch{First visit?} -->|No| Home[Today or guest Home]
  Launch -->|Yes| Welcome[Welcome and language]
  Welcome -->|Explore as guest| Home
  Welcome -->|Get started| Goal[Choose one goal]
  Welcome -->|Sign in| Auth[Google or email]
  Auth --> Resume[Resume destination or Home]
  Goal -->|Learning| Library[Open lessons]
  Goal -->|Question| Question[Ask the question first]
  Goal -->|Personalized service| Check[Check recipient and missing information]
  Question --> Check
  Check -->|Only if needed| Intake[Ask relevant questions]
  Check -->|Ready| Service[Selected service]
  Intake --> Service
  Service --> Result[Guidance or request confirmation]
  Result --> Home
  Result -->|Save across devices| Auth
```

### Screen sequence and content

1. **Welcome.** Use one authentic Ethiopian family or food-preparation photograph, an English/Amharic switch, “Better health starts with you” and one line of supporting copy. Give **Get started** visual priority. Keep **Explore as guest** and **Sign in** visible. No automatic carousel.
2. **Choose a goal.** Ask “What would you like to focus on?” Show four image choices for eating better, managing weight, pregnancy and nursing, and feeding a baby. Offer clearly labeled secondary paths for condition-specific nutrition, a professional consultation, a question and exploration. Use selection feedback, Back and Skip. Allow goal changes later.
3. **Personalize.** Ask who needs support only where relevant. Show existing family members with an edit option. For measurements, pair a swipeable ruler with direct numeric input and units. Avoid assumed defaults. Show progress only when the remaining steps are known.
4. **Choose foods when planning meals.** Ask “What's in your kitchen?” Support English and Amharic search, familiar foods such as teff, injera, shiro and lentils, custom ingredients, household recipes, allergies and substitutions. Show the selected count and **Create my plan**.
5. **Show the result.** Display appropriate validated estimates, a meal preview, age-specific guidance or request confirmation. Offer the next useful action before optional account creation. Never fabricate health scores, tracking progress, loading percentages or results.

### Service-specific questions

| Goal | Start with | Ask only when relevant |
| --- | --- | --- |
| Eat better or manage a health condition | Recipient, goal, ingredients and recipes | Age, weight, health status, allergies, dietary restrictions, applicable targets and meal schedule |
| Manage weight or calculate nutrition needs | Adult eligibility, height and weight | Age, sex and activity when needed for calorie and protein estimates |
| Feed my baby | Selected child and completed age in months | Feeding method, current foods, allergies, difficulties and relevant changes |
| Pregnancy or breastfeeding | Care stage and current concern | Relevant dates, symptoms, infant age and feeding difficulties |
| Ask Opal | Current question | Missing details needed for a safe response and permission to use relevant profile facts |
| Talk to a professional | Concern and preferred contact | Relevant history, availability and explicit consent to share |
| Water and hygiene | Current concern | Source, storage and household circumstances |
| Explore or learn | No health intake | Optional topic interests |

Reuse current, authorized answers for the selected person. Confirm stale or uncertain values. Keep child and adult records separate. Explain sensitive questions and permit skipping optional ones. When required information is declined, provide appropriate general guidance and explain the limitation. Never infer missing medical facts. Keep guest health inputs session-only by default. Request explicit consent before persistence or account transfer.

## Implementation roadmap

### Phase 1 — First impressions and adaptive onboarding

- [ ] Build shared typography, spacing, selection, progress and navigation controls. Replace the directory with the welcome and goal flow above.
- [ ] Route through the existing [service catalog](../../apps/native/src/constants/serviceRoutes.ts) and shared personalization rules. Retain guest entry, staff launch logic and incoming deep links.
- [ ] Persist language across restarts. Handle Back, Skip, interrupted sessions and changes of recipient without leaking answers.
- [ ] Separate guest Home from onboarding. Provide a featured service, three shortcuts and access to all services. Clearly label any account requirements still in effect.

**Acceptance** — Guests reach exploration in one tap. A lesson needs zero health questions. Infant feeding never asks for adult BMI. Returning users bypass welcome. Switching language preserves selections. The app never collects a full intake before revealing an unavailable service.

### Phase 2 — Today and navigation

- [ ] Keep Home, Nutrition, Care and Profile as the four tabs. Keep Learn accessible from Home and Community in Profile. Preserve hidden and compatibility routes, tab state and predictable Android Back behavior.
- [ ] Show the highest-priority available item first, such as an appointment, active request or today's meals. Add family switching, resume actions and relevant learning. Omit empty metrics.
- [ ] Route pantry, learning, Opal, care and external destinations explicitly. Keep the Opal shortcut clear of typing, onboarding, private screens and primary actions.

**Acceptance** — Test every shortcut for guest and signed-in accounts, including unknown links and canceled sign-in. Pantry opens nutrition. Home remains useful without personal data.

### Phase 3 — Nutrition and infant feeding

- [ ] Split My plan and Explore. Separate one meal idea, full plans, recipes, pantry, history and manual Trinity support.
- [ ] Present BMI, calories and protein together when eligible. Keep validated activity factors, clear units and calculation limits. Reuse confirmed measurements when authorized.
- [ ] Ground AI plans in user ingredients, recipes, food composition data, applicable condition-specific rules, system guidance and approved resources. Preserve selections during retries.
- [ ] Provide age selection for under 6, 6–8, 9–11, 12–23 and 24–59 months. Show frequency, texture, foods, warnings, referral triggers and a care action. Distinguish loading, unavailable guidance and clinical review.

**Acceptance** — Test each age boundary, unsupported ages, conflicting allergies, missing data, calculation eligibility and failed generation. Require clinical review of recommendations and referral wording.

### Phase 4 — Opal, consultations and optional authentication

- [ ] Lead with a clean question field and relevant prompts. Add compact profile context, follow-ups, expandable sources and explicit professional escalation. Keep emergency guidance visible.
- [ ] Separate My requests and Appointments. Use concern → contact → sharing review → confirmation. Keep the reference ID in details. Distinguish receipt from a confirmed appointment.
- [ ] Implement protected guest services with isolation, rate limits, consent, retention limits and verified guest contact where required. Keep cloud history and private records behind verified access. Offer explicit guest-to-account migration.
- [ ] Unify Google and email flows. Support resend, change email, cancellation and retry. Verify Clerk redirect authorization, production package and certificate association, callback recovery and intended destination.

**Acceptance** — Test provider failure, offline retry, duplicate submission, permission withdrawal, account switching and cross-user isolation. Verify guest access end to end before advertising it. Never expose raw provider errors.

### Phase 5 — Learning, profile and supporting journeys

- [ ] Shorten the learning hero, improve search and topic discovery, preserve article position and restore interrupted bookmarks. Label personalized recommendations only when actually ranked.
- [ ] Keep the compact Profile layout. Add family, measurements, conditions, allergies and sharing summaries with focused edit sheets. Verify privacy controls and clear-data scope.
- [ ] Restore notes list navigation and bilingual draft recovery. Improve community handoff, unavailable links and bilingual app update prompts.

**Acceptance** — Test empty, loading, saved and unavailable lessons, signed-out access to private notes, interrupted edits, external-app failure and data-clear cancellation.

### Phase 6 — Staff workspaces

- [ ] Keep Overview, Requests and Team. Prioritize assignments, overdue follow-ups, appointments and availability for administrators. Show the next visit and actionable queue for clinicians and counselors.
- [ ] Use compact request previews, persistent filters and focused details. Put scheduling, status changes and closing confirmation inside the selected request.
- [ ] Add staff search, role filters and availability controls. Confirm role changes. Verify notification routes and permission checks for every role.

**Acceptance** — Each role sees only authorized information. Opening and closing a request restores filters and scroll position. Wrong-role, expired and unavailable links recover safely.

### Phase 7 — Release verification

- [ ] Test small, standard and large physical Android devices in English and Amharic. Capture screenshots of each major state, including large text, keyboard-open and reduced-motion layouts.
- [ ] Run lint, type checks, native and shared tests, route checks and an Android release build. Profile startup, image loading, long lists and transitions on a lower-powered device.
- [ ] Exercise slow networks, interrupted authentication, expired sessions, backgrounding, duplicate taps, consent changes and rollback. Use synthetic cases for guest, family, clinical and staff checks.
- [ ] Verify staging deployments, production authentication and clinical approval before rollout. Record evidence and unresolved issues separately from automated test results.

## Shared visual and interaction standards

| Area | Implementation target |
| --- | --- |
| Brand | Reuse [client colors](../../apps/native/src/constants/clientColors.ts), forest green, warm gold and natural surfaces. Add semantic tokens centrally. Avoid hardcoded colors, decorative AI motifs, excessive gradients and nested cards. |
| Typography | Welcome 36–42, questions 28–34, page titles 26–30, sections 18–22, body 16–17, secondary 14–15 and navigation 12–13. Use readable, scalable type with Ethiopic support. |
| Spacing | Use 4, 8, 12, 16, 20, 24, 32, 40 and 48 dp. Allow wrapping and prioritize a single main action on focused screens. |
| Components | Reuse screen containers, headers, primary buttons, selection tiles, option rows, progress headers, measurement pickers, sheets, health metrics and loading, empty, error and confirmation states. |
| Motion | Use 150–300 ms transitions for spatial changes, selection and confirmation. Respect reduced motion. Offer optional haptics with equivalent visible feedback. |
| Accessibility | Target WCAG 2.2 AA, 48 dp touch targets, TalkBack labels and state, logical focus, accessible alternatives to gestures, adequate contrast and keyboard-safe layouts. |
| Performance | Optimize and cache photography, reserve image space, avoid artificial delays and keep incomplete drafts isolated by account and recipient. |

## Definition of done

A person can explore without signing in, select a goal, complete only relevant steps and reach a useful result or an honest explanation of any limitation. Current authorized answers are reused. Every supported language has working navigation, recovery and safety messaging. The four-tab layout remains stable. No raw backend errors or unrelated health questions appear. Release evidence includes automated checks, physical-device screenshots, accessibility review, privacy tests and clinical sign-off for health guidance.
