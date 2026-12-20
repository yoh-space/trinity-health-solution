# Trinity Health Solution | Unified personalization

**Implementation plan and delivery status**
**Baseline** — [origin/main at a2b68b5](https://github.com/yoh-space/trinity-health-solution/tree/a2b68b5112498b9b0454c5f8c771f0ac36750a39) · Native version 1.0.21

**Phases 1–3 are on main.** The next implementation covers personalized services, mobile integration and automated validation. Production deployment, native device testing and clinical approval remain outstanding.

## Product outcome

Clients sign in once, choose who needs care and share relevant information once. Trinity reuses confirmed answers across Opal, nutrition services and consultations with permission. When a value is missing, outdated or uncertain, Trinity asks a focused question or offers a safe alternative. It never guesses health conditions or demographics.

**Example journey** — A mother signs in to request a meal plan. She reviews her own measurements, allergies and available ingredients. When she switches to infant feeding, Trinity uses her child's age and feeding history. Returning to her own consultation restores her profile. The practitioner receives the information she approved for that request.

## Roadmap at a glance

| Phase | Scope | Implementation status | Completion milestone |
|---|---|---|---|
| 1 | Authentication, profile storage and migration | Implemented, rollout unverified | Verified accounts can create and retrieve isolated profiles |
| 2 | Progressive onboarding | Versioned service fields, person selection and nutrition drafts implemented | Each service asks only for missing information about the selected person |
| 3 | Client dashboard | Implemented for staging review | Clients can review, correct and manage their profiles and permissions |
| 4 | Opal personalization | Scoped context implemented, live provider checks pending | Opal uses relevant, authorized facts and approved resources |
| 5 | Nutrition and meal planning | Planner, pantry and shared calculations implemented, clinical review pending | Nutrition tools reuse validated inputs and enforce clinical constraints |
| 6 | Professional consultation | Approval, immutable copies and audited access implemented | Assigned practitioners see approved, dated summaries |
| 7 | Mobile integration | Shared APIs implemented, full planning opens on web | Mobile and web share profile state and service rules |
| 8 | Validation and launch | Automated checks implemented, staging and launch pending | Clinical, privacy, accessibility and release checks pass |

Existing nutrition tools, mobile onboarding, Opal chat and practitioner dashboards provide a starting point. The status above tracks their integration with the unified profile.

## Phase 1 — Implementation record

[Commit b7f2f0f](https://github.com/yoh-space/trinity-health-solution/commit/b7f2f0faa140a7bb1a5bea140a4657e1660c6d0e) added the foundation. The following commit updated native release metadata only.

| Delivered | Implementation | Important boundary |
|---|---|---|
| Verified client access | Convex checks the configured issuer, account identifier, email and verified-email claim. Web and mobile gate interactive care. | Clerk configuration determines which login methods are available. |
| Sign-in experience | Mobile offers Google and email verification codes. Web uses Clerk. Public marketing and learning pages remain browsable. | Live sign-in and return paths need staging checks. |
| Profile ownership | `healthProfiles` uses the authenticated token identifier. `ensureHealthProfile` creates one self profile. `myHealthProfile` returns it and the latest saved measurement. | The schema supports a dependent type. Dependent creation is available. Delegated access needs policy review. |
| Measurement history | `healthMeasurements` preserves dated eligible height and weight pairs. | Imported timestamps reflect when answers were recorded. A measured date may still need confirmation. |
| Consent history | `consentRecords` stores purpose, actor, version, decision and time. Migration records storage consent only. | AI sharing and practitioner permissions require separate choices. |
| AI access | Opal rejects guest chat and no longer accepts a guest profile payload. Pantry generation and meal planning require verified access. | Legacy client compatibility and live provider payloads need staging review. |
| Mobile privacy | New device saves use an account-specific key. | Unowned device answers are excluded from automatic migration. |

### Migration behavior

1. On verified access, resolve the account server-side and look up its self profile. Repeat visits reuse the same record.
2. When eligible, copy consented legacy answers explicitly marked as the client's own. Keep the original onboarding record available for compatibility.
3. Preserve supported age bands, compatible reported ages, formula inputs, preferences, goals and valid measurements for review. Never invent a date of birth from age.
4. Leave child, family and caregiver answers separate. Avoid inferring a diagnosis from a service preference or assuming AI consent from storage consent.
5. Continue syncing eligible legacy saves while clients transition. Before retiring this path, compare records and confirm that new profile edits cannot be overwritten by older clients.

### Evidence and remaining rollout checks

The implementation run reported **18 passing tests** across 10 existing backend tests, 4 Convex integration tests and 4 mobile routing tests. Web, native and backend type checks passed. The production web build and 27-route manifest check passed. Web lint reported six image warnings and no errors. These results describe local verification at Phase 1.

- [ ] Confirm Google and email-code sign-in and registration in Clerk. Check web redirects and the mobile callback. Disable other methods if only these two should be offered.
- [ ] Confirm each deployment's `CLERK_JWT_ISSUER_DOMAIN` and the Convex template's audience, primary email and Boolean `email_verified` claim.
- [ ] Deploy the additive Convex schema and functions to staging before the corresponding clients. Test both login methods on web and mobile.
- [ ] Test an existing self record, an ambiguous household record, a fresh account and a second unrelated account. Repeat login and check for duplicate measurements or unexpected permissions.
- [ ] Check anonymous educational browsing, blocked guest AI requests, protected service return links and staff queues.
- [ ] Repeat verified deployment steps in production, record release versions and confirm the first migration with an authorized test account. No bulk write is required.
- [ ] If rollback is needed, roll back clients first. Preserve profile history and verified access controls.

See the [backend rollout guide](../packages/backend/PROFILE_ROLLOUT.md) and [integration tests](../packages/backend/convex/profile.test.ts).

## Phase 2 — Progressive onboarding

**Dependency** — Phase 1 access and ownership checks. Verify deployment before exposing onboarding to live users.

### Implementation sequence

1. **Define service requirements.** Create one versioned set of rules in the backend. For each field specify the purpose, applicability, validation, freshness criteria and behavior if declined. Have Trinity clinicians approve clinical requirements.
2. **Choose the person receiving care.** Support self and authorized dependents. Enforce the relationship on every read and write. Require appropriate guardian authority for children and explicit authorization for another adult. Keep measurements, consent and history separate.
3. **Collect structured answers.** Store birth date only when needed, derive age at service time and record units, source and dates for measurements. Distinguish unknown, declined, no known condition and reported condition. Separate client reports from clinician-confirmed data.
4. **Build the onboarding flow.** Start from the requested service. Show the person selector, care goals, relevant basics, health background, service questions and review. Skip completed sections. Save drafts by account and person. Restore the intended destination after sign-in or interruption.
5. **Review and consent.** Show imported values for confirmation. Explain each use in English and Amharic. Separate storage, Opal use and sharing with a practitioner. Support declining optional use and withdrawing future permission.
6. **Connect the first journeys.** Start with adult nutrition, infant feeding and counselling. These exercise measurements, dependent isolation and minimal intake. Extend the same rules to the remaining services.

### Proposed minimum intake by service

| Service | Reuse when relevant | Ask at the point of care |
|---|---|---|
| Ask Opal | Selected person, language, approved facts relevant to the question | Current question and missing safety-critical details |
| BMI, calorie and protein estimates | Height, weight, age, activity and formula-specific inputs | Confirm outdated values and eligibility for each calculation |
| AI meals and chronic-condition nutrition | Goals, reported conditions, allergies, restrictions and applicable nutrition targets | Available ingredients, recipes, meal slots, dates and temporary preferences |
| Preconception, pregnancy and postnatal care | Care stage, relevant history and dates | Current concern, changes and relevant symptoms |
| Lactation and infant feeding | Separate caregiver and child records, child birth date, feeding method and allergies | Feeding difficulties, current foods and relevant changes |
| Clinical consultation | Relevant history, medications, allergies and verified contact information | Present concern, preferred contact method and availability |
| Counselling | Language and contact preference | Support sought and optional wellbeing context. Omit unrelated physical measurements. |
| Water, sanitation and hygiene | Relevant household circumstances | Water source, storage and current concern |
| Learning, products and saved items | Language and selected interests | Request health details only for a specific personalized recommendation |

**Acceptance criteria**

- [ ] Returning clients with current data reach the selected service without re-entering confirmed answers.
- [ ] Switching from adult to child clears the previous person's inputs and generated content.
- [ ] Declining AI use still permits direct consultation. Missing essential inputs prevent unsafe personalized output.
- [ ] Switching accounts, signing out and resuming a draft never expose another person's information.
- [ ] English and Amharic flows work on narrow screens and with keyboard and screen-reader navigation.

## Phase 3 — Client dashboard

Build **My Health Profile**, **My Family**, measurements, goals, privacy and consent controls. Show the active person, last update date and the next relevant care action. Use Trinity's existing design tokens, clear typography, restrained motion and accessible detail drawers. Keep the overview focused on appointments, today's plan and actions that need attention.

**Done when** a client can correct a measurement, review its history, switch profiles and revoke future sharing. Changes appear in the next relevant service without repeating onboarding.

### Phase 3 implementation record

- Web clients use `/portal/profile`. Mobile clients open **My health profile** in profile settings. A shared client module supplies English and Amharic labels, form state and save actions.
- The dashboard verifies the account and relationship on each profile operation. The family form uses Phase 2 authorization confirmation. Trinity still needs to approve how evidence is collected. Relationship changes require a separate review process.
- Adult corrections append dated, self-reported measurements. Clients see the latest 50 measurements and 20 decisions per purpose. The backend retains previous records. Concurrent edits require reopening the form.
- Storage withdrawal prevents further saved input reuse and switches both sharing settings off. Opal and pantry preference retrieval check current consent. The practitioner setting controls eligibility for future sharing. Phase 6 will implement approved snapshots. Current consultation requests only send what the client submits.
- The web calculator and infant guidance can reuse eligible profile values. Meal plan prefill also requires Opal permission. Existing appointments and menus belong to the account and only appear on the self dashboard. The menu card checks the latest 20 menus.
- Mobile detail and measurement drafts use device secure storage when backgrounded. Restoration requires the same profile, revision and active storage permission within 24 hours. Validate this behavior on physical devices before rollout.

### Phase 3 implementation plan

**Goal** — Give a verified client one safe place to review and manage the information that Phase 2 services reuse. The dashboard must never become a second source of truth: all reads and writes resolve the authenticated owner and selected person on the server.

#### Delivery sequence

1. **Profile overview and active-person state** — Add a protected web dashboard route and a native profile entry point. Show the self profile first, available dependents, the selected person, last update time and a clear link to the next incomplete service requirement. Persist the selected profile only as non-sensitive navigation state and re-check ownership before every request.
2. **My Family** — Use the Phase 2 profile selector to list dependents. Add a focused create/edit flow for display name, relationship and birth date. Show authorization status without exposing private health answers from another person. Do not allow a client to edit guardian or adult authorization evidence from a casual profile form.
3. **Measurements** — Add an owner-scoped measurement history query and correction mutation. Display units, recorded date, source and review status. Corrections create a new dated record or an explicit correction event; they do not silently rewrite a prior clinical or consultation snapshot.
4. **Goals and service preferences** — Let clients review and update goals, eating patterns and language preferences. Save changes with a version and updated time, then invalidate dependent service summaries. Do not convert a preference into a diagnosis or clinical confirmation.
5. **Privacy and consent** — Add separate controls for storage, Ask Opal and practitioner sharing. Show the current decision, version, date and plain-language purpose. Revocation blocks future use while preserving the audit history and already-submitted snapshots according to the approved retention policy.
6. **Dashboard actions** — Add cards for today's plan, upcoming appointments, incomplete onboarding and “Request a plan from Trinity.” Cards must contain only data the client is authorized to see and must route back to the selected person and service.

#### Backend contracts

Create owner-scoped Convex functions behind the dashboard:

| Contract | Behavior |
|---|---|
| `dashboard.getOverview` | Returns the selected person's safe summary, last update and next actions; never returns another owner's records. |
| `dashboard.listProfiles` | Returns self and authorized dependents with relationship and authorization status. |
| `dashboard.updateProfileBasics` | Updates allowed identity and preference fields after validation; rejects ownership changes and unauthorized relationship edits. |
| `dashboard.listMeasurements` | Returns dated measurements for one authorized profile, newest first, with source and review state. |
| `dashboard.recordMeasurement` | Validates units and population eligibility, records a new measurement and marks downstream summaries for review. |
| `dashboard.listConsents` | Returns consent history by purpose for the selected profile. |
| `dashboard.setConsent` | Records a new versioned decision; revocation affects future requests only. |

Use the existing `healthProfiles`, `healthMeasurements` and `consentRecords` tables where their semantics are sufficient. Add correction events, profile revisions or a dashboard-specific table only when an audit requirement cannot be represented safely by the existing history. Every mutation must use the full token owner, selected profile ID and an explicit allowlist of editable fields.

#### Web and native work

- **Web:** add a protected `/profile` or `/dashboard/profile` route, responsive summary cards, accessible detail drawers and a narrow-screen form layout. Preserve the intended service destination after sign-in and profile edits.
- **Native:** add a profile dashboard screen, selected-person switcher and measurement/consent screens using the same Convex functions. Restore drafts after interruption without copying one person's fields into another person's form.
- **Shared:** move labels, field metadata and validation messages into shared definitions where practical. Provide English and Amharic labels for every dashboard action and consent explanation.

#### Privacy and safety rules

- Re-check profile ownership and authorization on every query and mutation; never trust a client-supplied display name, relationship or owner ID.
- Clear selected-person data, drafts and generated results when switching people or accounts.
- Keep contact details, counselling context, AI consent and practitioner sharing as separate data and consent purposes.
- Preserve historical measurements and submitted consultation snapshots; do not overwrite records that another service has already used.
- Display a professional-care route for complex, disputed or unsupported health information instead of allowing the dashboard to imply clinical confirmation.

#### Phase 3 acceptance checks

- [ ] A returning client sees their self profile and current service actions without repeating confirmed onboarding answers.
- [ ] A client can add and switch to an authorized dependent, and cannot see a different account's profiles, measurements or consent history.
- [ ] A measurement correction appears as a new dated record and does not alter an earlier consultation snapshot.
- [ ] Revoking Opal or practitioner consent blocks future use while retaining the decision history.
- [ ] Switching person, signing out and resuming a draft clears or restores only the correct person's data.
- [ ] Web and native flows work in English and Amharic on narrow screens with keyboard and screen-reader navigation.
- [ ] Backend tests cover owner isolation, dependent authorization, invalid measurements, consent revocation and stale selected-person IDs.

#### Dependencies and decisions

Phase 3 depends on the Phase 1 rollout checks and the Phase 2 requirement catalog/profile selector. Before production exposure, Trinity must approve measurement correction semantics, consent retention, guardian/adult authorization evidence and the staff roles allowed to verify information. Use synthetic accounts until those decisions and staging deployment checks are complete.

## Phase 4 — Opal personalization

Web and native share the person selector and reset the chat when the selected person or saved revision changes. The client asks for permission to use the profile in this session. Convex checks ownership, revision and current storage and Opal permissions on each scoped call. General learning remains available to signed-in clients who decline profile use. Emergency advice is also available on the public contact section.

Opal receives the audience and age band. A food-related question can also include structured health, feeding, diet, allergy and goal choices. No profile names, contact information, birth dates, free-text history or raw measurements enter this context. The question itself still goes to the provider after safety and privacy checks. Both file search and the curated lesson fallback use the same safety instructions. The topic filter uses English and Amharic keywords. Test ambiguous and mixed-language questions in staging.

Clients can edit nutrition answers explicitly. Opal does not save inferred facts from messages. Drafts have their own version and stay out of service inputs until the client saves the profile. Storage withdrawal removes pending drafts and stops future reuse.

## Phase 5 — Nutrition and meal planning

- Web and native use the same adult BMI, energy and protein calculation in `@trinity/nutrition`. Age, sex for the formula, measurements and activity must be supplied. A reference test checks the arithmetic. Clinical approval is still required.
- My Pantry accepts up to 30 distinct published foods on the self profile. The full web planner accepts selected foods and client recipes. It checks ingredient and recipe allergen tags, handles common aliases, validates portions and nutrient totals, and requires document evidence from Trinity’s Gemini file search. The backend rechecks permissions and ingredient versions before saving a personalized plan.
- Eligibility for saved meal planning requires an adult self profile, a birth date and Opal permission. Clients can also enter details for a single plan with separate AI agreement. Complex cases and uncertain allergies have a professional care route. Dietary preferences guide model selection. Catalog completeness, cross-contact risks and medical suitability require human review.
- Infant guidance uses completed months at 0–5, 6–8, 9–11, 12–23 and 24–59 months. Prematurity and feeding difficulties prompt referral. No adult formula is applied to a selected child.

## Phase 6 — Professional consultation

The client can send a request without attaching a profile. When sharing is enabled, the client reviews and approves the exact fields for this submission. Counselling receives relationship and language only. Clinical requests can include birth date, dated measurements, reported health, allergies and feeding. The backend recreates the preview and checks the revision and values in the transaction that writes the request.

Only the assigned active practitioner with the correct role can open an attached summary. Each open creates a restricted access event. The reactive read checks assignment again. Reassignment, deactivation or closure removes access. Administrative queues and unassigned practitioners receive no contact details or request narrative from these endpoints.

Later profile edits and withdrawal of future sharing leave submitted copies intact. No automated deletion period is configured. Trinity must approve legal retention, record correction, erasure, and audit access before production use. Clinical summary labels currently use English.

## Phase 7 — Mobile integration

Web and native use the same Convex profile, nutrition draft, pantry, preview and snapshot APIs. Save conflicts require a fresh review. Native clients can select a person for Opal and care requests, reuse adult measurements, and open age-specific feeding guidance. The mobile pantry opens the full meal planner in a browser, where a separate sign-in may be required. The existing quick food ideas tool is separate from multi-day planning.

Test device sign-out, back navigation, a disconnected edit followed by a conflicting save, language changes, and an interrupted web draft resumed on mobile. Keep legacy queries until supported client versions have passed these checks.

## Phase 8 — Validation and release

The quality workflow runs route, lint, type, backend, nutrition and native navigation checks. Local synthetic tests cover profile isolation, consent changes, competing draft saves, rejected stale and altered approvals, immutable request records, reassignment, closure, permitted metric fields, ingredient aliases, adult reference arithmetic and infant transitions.

### Optional service counts

Convex stores daily totals only when `SERVICE_METRICS=enabled`. The `serviceCounts` table contains a UTC day, fixed event name and count. Intake saves, draft saves and submitted requests are server events. Unsaved exits, failed intake saves and repeated client questions within a chat are best-effort client signals. Repeated text is compared locally. Counts measure events, not unique people. No event accepts identifiers, questions or answers. Keep collection off until privacy review.

### Staging checklist

1. Use synthetic records in a separate Convex deployment. Export a backup. Stage the additive schema and functions before either client. Verify the production and staging Clerk issuers remain separate.
2. Rehearse the existing idempotent migration twice. Confirm record counts, timestamps, permissions and latest measurement values. Sign in with both Google and email and test a second independent account.
3. Start a draft on web, finish it on a device and reopen it on web. Check simultaneous edits, offline recovery, person switching and storage withdrawal. Test English and Amharic with keyboard and screen reader navigation.
4. Exercise Opal with and without profile permission. Inspect synthetic provider payloads. Test missing documents, unavailable models, ambiguous allergy tags, unsafe portions and every feeding boundary. Obtain clinical approval for rules, translations, reference values and referral language.
5. Follow a synthetic notification to a case, open its summary, reassign the request and close it. Verify the original reader loses access and audit history remains available. Confirm the retention policy with Trinity.
6. Rehearse rollback by restoring the previous clients while keeping compatible schema and read support for new records. Disable metrics and pause rollout if isolation, consent or calculation checks fail. Reconcile new records before any database restore.
7. Record clinical, privacy, accessibility and operations sign-off, release thresholds and support ownership. Verify the mobile publishing workflow before merging to main. Smoke-test the released versions and monitor failures without logging private payloads.

**Release status** — Local implementation checks do not establish live authentication, clinical safety, accessibility, or rollout readiness. Production deployment and approval remain open.

## Phase 9 — Guided service intake

Clients can choose an optional preconception, pregnancy, breastfeeding or counselling guide inside a consultation request on web or mobile. Choose the same person and guide to resume on another device. Each selection saves with the profile storage permission. Only the first missing question appears, with previous choices available for corrections. Nutrition intake separately summarizes answered fields and keeps allergies available for review.

Clinical requests exclude counselling answers. Child profiles exclude adult reproductive questions. Previously saved guidance is dated and requires review before sharing. No clinical expiry interval has been assumed. A profile revision change invalidates the previous approval. Incomplete guides cannot be attached. Clients may clear individual guides or withdraw storage permission to remove all guided answers. Already submitted snapshots remain unchanged.

Deploy the additive Convex changes before updating either client. Test Google and email sign-in, narrow screens, cross-device resume, and the clinician-approved recheck schedule in staging. The public v2 requirements endpoint predates this update and cannot confirm deployment of the new guided functions.

## Phase 10 — Opal follow-ups and source review

Clients can choose a topic in English or Amharic, or use automatic topic detection. A separate one-use control includes the preceding client question in the next request. The server rechecks both questions for safety and privacy. The current message takes priority for urgent care. No full transcript is sent. Automatic detection is rule-based and can miss ambiguous questions. Choose General to exclude saved nutrition details.

The server checks profile ownership, current revision and permissions for each personalized request. Child feeding can use a completed-month age band without transmitting an exact birth date. A selected feeding topic on an adult profile excludes adult dietary details. Saved complex dietary needs, uncertain allergies or feeding concerns route relevant requests to professional review. Private consultation answers remain outside AI context. Clients can explicitly update nutrition and allergies from chat. Saving a new profile revision starts a fresh session. No inferred facts are written back automatically.

File search must return titled evidence with text. The interface lists retrieved document titles. These identify retrieved material and do not verify individual claims. When unavailable, Opal attempts Trinity's curated lessons and filters lesson references against the selected published set.

Stage the Convex functions before updating web and mobile. Check provider grounding, the curated fallback, topic changes, consent withdrawal, emergency responses and device layouts using synthetic cases. Clinical review and live provider testing remain outstanding.
