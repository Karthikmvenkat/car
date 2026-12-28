# PrimeDrive4U — Implementation Plan

| Field | Value |
|---|---|
| Document | 06 of 06 — Implementation Plan |
| Status | Draft v1.0 |
| Date | 2026-12-28 |
| Depends on | 01 – 05 |

---

## 1. Assumed team

| Role | Allocation |
|---|---|
| Flutter engineer | 1.0 FTE (2.0 shortens Phases 3–6 by ~3 weeks) |
| Backend engineer (NestJS/Prisma) | 1.0 FTE |
| Designer | 0.3 FTE (mockup is approved; needed for states, assets, review) |
| **Content / data ops** | **1.0 FTE from week 1** — see §3 |
| QA | 0.5 FTE from Phase 3 |

**Calendar estimate: 14 weeks to store submission**, assuming content work runs in parallel from day one. Sequential content work pushes this to ~20 weeks.

---

## 2. Phase overview

| Phase | Weeks | Focus | Gate |
|---|---|---|---|
| 0 | 1 | Foundations, tooling, CI | App shell builds on both stores' test tracks |
| 1 | 2–4 | Catalog backend + API | Live endpoints serving seeded data |
| 2 | 3–4 | Design system + app shell | All 14 screens navigable with stub data |
| 3 | 5–7 | Discovery — Home, Explore, Filters, Details | Real data end to end |
| 4 | 8–9 | Compare | Signature feature complete |
| 5 | 9–10 | Auth, Saved, Profile | Account journeys complete |
| 6 | 11 | Content, Body Type, EV/Hybrid | Feature-complete |
| 7 | 12–13 | Offline, performance, accessibility | All budgets met |
| 8 | 14 | Store release | Submitted |

Phases 1 and 2 **overlap deliberately** — the Flutter team builds against contract fixtures while the backend is being written.

---

## 3. The critical path is content, not code

~126 models × ~5 variants × ~40 specs ≈ **24,000 spec values**, plus ~630 licensed images (doc 05 §7).

This work must start in **week 1** and run continuously. If it starts when the API is ready, the app ships with an empty catalog and every estimate below is wrong.

| Week | Content milestone |
|---|---|
| 1 | Decision: manual content team vs licensed data feed (PRD open question #1) |
| 2 | Spec dictionary agreed (~40 definitions, 6 key specs) and legal sign-off on imagery |
| 3–4 | First 20 models fully populated — unblocks real-data development in Phase 3 |
| 5–10 | Remaining ~106 models |
| 11 | Completeness audit — no published model may have a null key spec |

**Admin tooling:** the existing web admin (`apps/web/app/admin/`) needs catalog CRUD screens. Budget 1 week of frontend work inside Phase 1. Without it, content entry is manual SQL and will not scale.

---

## 4. Phase detail

### Phase 0 — Foundations (week 1)

| # | Task | Owner |
|---|---|---|
| 0.1 | Create `apps/mobile` Flutter project in the existing monorepo; pin SDK via `.fvmrc` | Flutter |
| 0.2 | Folder structure per TRD §2.1; `very_good_analysis` lint; strict analysis options | Flutter |
| 0.3 | Flavours: dev / staging / prod with `--dart-define-from-file` | Flutter |
| 0.4 | Firebase projects (Analytics, Crashlytics, FCM) for all three flavours | DevOps |
| 0.5 | GitHub Actions: analyze, test, build both platforms | DevOps |
| 0.6 | Apple Developer + Play Console enrolment, bundle IDs, signing | Business |
| 0.7 | Riverpod + go_router + dio + freezed wired; one smoke screen | Flutter |

**Exit:** a signed build of an empty shell installs from TestFlight and Play Internal Testing, and CI is green.

> 0.6 has a multi-week external lead time in some cases. Start it on day 1 regardless of code readiness.

### Phase 1 — Catalog backend (weeks 2–4)

| # | Task | Owner |
|---|---|---|
| 1.1 | Migrations 1–7 from doc 05 §8 (additive only) | Backend |
| 1.2 | Seed `BodyType`, `SpecGroup`, `SpecDefinition` | Backend |
| 1.3 | `CatalogModule` — models list/detail, variants, body types, brands, filter facets | Backend |
| 1.4 | Cursor pagination, ETag caching, BigInt serialisation interceptor | Backend |
| 1.5 | Compare endpoint returning the aligned matrix with `bestIndex` | Backend |
| 1.6 | Search endpoint with `pg_trgm` | Backend |
| 1.7 | `/api/v1/app/config` — force-update, flags, disclaimer | Backend |
| 1.8 | INR/IST localisation migration **after auditing `Vehicle.price` units** | Backend |
| 1.9 | Admin catalog CRUD in the existing web admin | Web |
| 1.10 | Unit + Postgres specs for every new module (house standard: see the 536 existing tests) | Backend |
| 1.11 | **Publish JSON fixtures** for every endpoint so Flutter can build in parallel | Backend |

**Exit:** staging serves 20 fully-populated models; Swagger documents every route; new tests pass alongside the existing suite.

### Phase 2 — Design system + app shell (weeks 3–4, parallel with 1)

| # | Task | Owner |
|---|---|---|
| 2.1 | Token classes — `AppColors`, `AppSpacing`, `AppRadius`, `AppTypography` (doc 04 §3–5) | Flutter |
| 2.2 | `ThemeData` wiring so Material defaults never leak | Flutter |
| 2.3 | Components from doc 04 §6: buttons, fields, chips, car row, car card, spec table, accordion, badges, skeletons, bottom sheet | Flutter |
| 2.4 | **Golden tests** per component at 360/430/834/1280 dp and 1.0×/2.0× text scale | Flutter |
| 2.5 | Adaptive shell (bottom bar / navigation rail) + breakpoint tokens, all routes from doc 03 §2 | Flutter |
| 2.6 | Dio client: auth, retry, logging, ETag interceptors; `Failure` hierarchy | Flutter |
| 2.7 | Drift cache schema; repository base with stale-while-revalidate | Flutter |
| 2.8 | **Contrast verification** of the real palette against doc 04 §3.4 | Designer |

**Exit:** every screen reachable with stub data; component goldens committed; no magic numbers outside the theme files.

### Phase 3 — Discovery (weeks 5–7)

| # | Task | Screens |
|---|---|---|
| 3.1 | Home: hero, quick actions, popular carousel, drawer | S-01 |
| 3.2 | Explore: search, chips, sort, infinite scroll, result count | S-02 |
| 3.3 | Filters sheet: price slider, fuel, transmission, brand, reset/apply, active count | S-14 |
| 3.4 | Car Details: gallery, header, price, tabs, key-spec strip, sticky bar | S-03 |
| 3.5 | Specs tab (grouped, collapsible) and Variants tab | S-03 |
| 3.6 | All five states per screen (doc 03 §4) | all |
| 3.7 | Deep links for `/car/:slug` and `/explore?...` | — |
| 3.8 | Widget + golden tests; integration test for browse→detail | — |

**Exit:** a user can search, filter and open any of the 20 seeded models against the staging API, with every state rendering correctly.

### Phase 4 — Compare (weeks 8–9)

| # | Task |
|---|---|
| 4.1 | Local compare store in Drift; persists across restarts |
| 4.2 | Add-to-compare from Details, Explore long-press, Saved |
| 4.3 | 2–4 slot rules, replacement prompt, tab badge |
| 4.4 | Compare screen: slots, remove, car picker sheet |
| 4.5 | Spec table bound to the server matrix; `bestIndex` highlight **with icon + weight, not colour alone** |
| 4.6 | Missing values render "—" without breaking alignment |
| 4.7 | "Show differences only" toggle (P1) |
| 4.8 | Integration test: add 4 cars, kill app, relaunch, comparison intact |

**Exit:** flow-level criteria 2 and 4 from doc 03 §8 pass.

### Phase 5 — Auth, Saved, Profile (weeks 9–10)

| # | Task |
|---|---|
| 5.1 | Backend: refresh-token rotation, `/refresh`, `/logout`, `DELETE /account` |
| 5.2 | Backend: `/auth/apple` with Apple identity-token verification |
| 5.3 | Backend: `SavedCar` CRUD + `/merge` |
| 5.4 | Flutter: login, register, forgot password; validation and error states |
| 5.5 | Google Sign-In + **Sign in with Apple** (blocking for App Store review) |
| 5.6 | Secure token storage; single-flight refresh; silent session restore |
| 5.7 | Guest saves local-first; merge on sign-in |
| 5.8 | Saved Cars screen; Profile screen and menu; **in-app account deletion** |
| 5.9 | Integration tests: auth journeys, guest-save merge |

**Exit:** flow criteria 3, 5 and 6 pass; Apple's sign-in and deletion requirements are demonstrably met.

### Phase 6 — Content, Body Type, EV/Hybrid (week 11)

| # | Task |
|---|---|
| 6.1 | Body Types grid with live counts → filtered Explore |
| 6.2 | EV & Hybrid screen with segmented control and range display |
| 6.3 | About, How It Works (static, themed) |
| 6.4 | FAQs from the existing `/api/content/faqs` |
| 6.5 | Contact Us form + `ContactMessage` endpoint, rate-limited, with offline outbox |
| 6.6 | Notification settings + FCM device registration |

**Exit:** feature-complete against the PRD's P0 set.

### Phase 7 — Hardening (weeks 12–13)

| # | Task |
|---|---|
| 7.1 | Offline matrix verified per TRD §6; outbox retry proven |
| 7.2 | Performance: cold start ≤ 2.0 s, 60 fps scroll, size budgets |
| 7.3 | **Accessibility sweep** — contrast, 48 dp targets, semantics, 200% text on all 14 screens |
| 7.4 | Crashlytics + Analytics verified firing in staging |
| 7.5 | Force-update flow tested against a bumped `AppConfig` |
| 7.6 | Error-state audit: no dead end anywhere (criterion 7) |
| 7.7 | Device matrix: 360 dp Android, iPhone SE, Pro Max, 10" and 13" tablets, one foldable — rail navigation, column counts and content caps verified on each |
| 7.8 | Content completeness audit — zero null key specs on published models |
| 7.9 | Security review: no secrets in bundle, obfuscation on, cleartext disabled |

**Exit:** every budget in TRD §7 and every A-rule in TRD §13 is met and evidenced.

### Phase 8 — Release (week 14)

| # | Task |
|---|---|
| 8.1 | Store listings: copy, screenshots from all 14 screens, feature graphic |
| 8.2 | Privacy policy + terms published and linked (DPDP Act) |
| 8.3 | Play Data Safety form; Apple privacy nutrition labels |
| 8.4 | Closed beta, ~50 users, one week |
| 8.5 | Fix beta blockers |
| 8.6 | Submit both stores; staged Play rollout 10% → 50% → 100% |
| 8.7 | Launch monitoring: crash-free rate, API error rate, funnel |

---

## 5. Definition of done (per feature)

1. Matches the mockup and doc 04 spacing at 360 dp **and** 430 dp.
2. All five states implemented (doc 03 §4).
3. Unit tests on logic; widget tests on UI; golden at two sizes and two text scales.
4. Accessibility: semantics labels, 48 dp targets, 200% text without clipping.
5. Analytics events fire per PRD §9.
6. No hardcoded strings outside the localisation file; no magic numbers outside theme files.
7. Offline behaviour defined and verified.
8. Reviewed and merged green through CI.

---

## 6. Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | **Catalog content late or incomplete** | High | Critical | Start week 1; staff it; gate publishing on completeness; cut to 60 models rather than slip |
| R2 | Image licensing refused | Medium | High | Legal review in week 2; own-photography fallback budgeted |
| R3 | `Vehicle.price` unit ambiguity corrupts the INR migration | Medium | High | Audit rows before migrating; migrate on a staging clone first |
| R4 | Apple rejection (sign-in, deletion, privacy) | Medium | High | Build both in Phase 5; pre-review against the guidelines in week 12 |
| R5 | Compare misaligns on sparse spec data | Medium | High | Canonical dictionary + "—" rendering + completeness gate |
| R6 | Single Flutter engineer is a bottleneck | High | Medium | Second engineer from Phase 3 halves 5–7 |
| R7 | Store account lead times | Medium | Medium | Start enrolment day 1 |
| R8 | Scope creep toward marketplace features | High | Medium | PRD §3.2 non-goals are contractual; changes go through re-planning |

---

## 7. Immediate next actions

| # | Action | Owner | Blocks |
|---|---|---|---|
| 1 | **Answer PRD open question #1** — content sourcing | Product | Everything |
| 2 | Approve this document set | Product | Phase 0 |
| 3 | Start Apple + Play enrolment | Business | Phase 0, Phase 8 |
| 4 | Audit `Vehicle.price` units in production data | Backend | Migration 8 |
| 5 | Sample exact green and red hex from the final logo asset | Designer | Phase 2 |
| 6 | Legal review of manufacturer imagery | Legal | Phase 3, Phase 8 |
| 7 | Agree the ~40-entry spec dictionary | Product + Content | Phase 1 |
| 8 | **Commit the ~12,000 uncommitted lines already in this repo** | Eng | Any new branch work |

> Action 8 is unrelated to the mobile app but blocks safe parallel development: `codex/005-quotation-requests` currently carries 99 modified and 124 untracked files that exist on one disk only.
