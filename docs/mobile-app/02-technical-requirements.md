# PrimeDrive4U — Technical Requirements Document (TRD)

| Field | Value |
|---|---|
| Document | 02 of 06 — Technical Requirements |
| Status | Draft v1.0 |
| Date | 2026-12-28 |
| Depends on | 01-prd.md |

---

## 1. Platform targets

| Platform | Minimum | Target | Rationale |
|---|---|---|---|
| Android | API 24 (7.0 Nougat) | API 35 | ~99% device coverage in India; Play requires current target |
| iOS | 13.0 | 18.x | Flutter floor; covers iPhone 6s onward |
| Flutter SDK | 3.50.4 stable (pin exact) | — | Pinned in `.fvmrc` / CI |
| Dart | 3.14+ | — | Records, patterns, sound null safety |

**Form factors:** phone-first but tablet-adaptive. Three size classes — compact (< 600 dp), medium (600–904 dp), expanded (≥ 905 dp). Compact uses a bottom navigation bar; medium and expanded switch to a `NavigationRail`, collapsed then extended. Grids scale their column count; content width is capped so text never runs edge to edge. Landscape is supported on all form factors.

---

## 2. Architecture

### 2.1 Pattern

**Feature-first clean architecture** with three layers per feature.

```
lib/
├── app/                      # bootstrap, router, theme, DI
│   ├── app.dart
│   ├── router/               # go_router config + guards
│   └── theme/                # design tokens (see doc 04)
├── core/                     # cross-cutting, no feature imports
│   ├── network/              # dio client, interceptors, error mapping
│   ├── storage/              # secure storage, cache db
│   ├── analytics/
│   ├── errors/               # Failure types
│   └── widgets/              # design-system components
├── features/
│   ├── home/
│   │   ├── data/             # dto, remote + local datasource, repo impl
│   │   ├── domain/           # entity, repo interface, usecase
│   │   └── presentation/     # controller (Riverpod), screen, widgets
│   ├── explore/
│   ├── car_details/
│   ├── compare/
│   ├── body_type/
│   ├── ev_hybrid/
│   ├── auth/
│   ├── saved/
│   ├── profile/
│   └── content/              # about, faq, how-it-works, contact
└── main.dart
```

**Rule:** `features/*` may import `core/*` but never another feature's `data/` or `presentation/`. Cross-feature needs go through `domain/` interfaces or a shared module.

### 2.2 Layer responsibilities

| Layer | Contains | May depend on |
|---|---|---|
| `presentation` | Widgets, Riverpod controllers, view state | `domain` |
| `domain` | Entities (immutable), repository *interfaces*, use cases | nothing |
| `data` | DTOs, API client, cache DAO, repository *implementations* | `domain` |

---

## 3. Technology choices

| Concern | Choice | Justification |
|---|---|---|
| State management | **Riverpod 2.x** (`AsyncNotifier`, `riverpod_generator`) | Compile-safe DI, no BuildContext coupling, testable, best-in-class async/loading/error modelling |
| Routing | **go_router** | Declarative, deep-link native, typed routes, shell routes for the bottom nav |
| HTTP | **dio** + interceptors | Interceptor chain for auth, retry, logging, caching |
| Serialisation | **freezed** + **json_serializable** | Immutable entities, union types for state, generated `copyWith`/equality |
| Local cache | **Drift** (SQLite) for catalog; **Hive** for simple key-value | Catalog needs relational queries for offline filter/sort |
| Secure storage | **flutter_secure_storage** | Keychain / Keystore-backed token storage |
| Images | **cached_network_image** + custom `CacheManager` | Disk cache with size cap |
| Analytics | **firebase_analytics** | Matches §9 of the PRD |
| Crash reporting | **firebase_crashlytics** | Both platforms, Flutter error zone hookup |
| Push | **firebase_messaging** (+ APNs) | FR-01.5, notification settings |
| Auth SDKs | **google_sign_in**, **sign_in_with_apple** | FR-11.2, FR-11.3 |
| Testing | `flutter_test`, **mocktail**, **golden_toolkit**, **integration_test** | See §10 |
| Lint | **very_good_analysis** | Strict baseline |

**Explicitly rejected:** `setState`-driven architecture (untestable at this size), `GetX` (unsound DI and routing), `http` package (no interceptors), `shared_preferences` for tokens (not encrypted).

---

## 4. Backend integration

### 4.1 API surface

The app consumes the existing **NestJS** API (`apps/api`) at `/api`, extended with a new versioned catalog namespace. See document 05 for schemas.

| Group | Endpoint | Auth | Notes |
|---|---|---|---|
| Catalog | `GET /api/v1/catalog/models` | public | paged, filter + sort params |
| Catalog | `GET /api/v1/catalog/models/:slug` | public | full detail incl. variants |
| Catalog | `GET /api/v1/catalog/models/:slug/variants` | public | |
| Catalog | `GET /api/v1/catalog/models/:slug/reviews` | public | paged |
| Catalog | `GET /api/v1/catalog/body-types` | public | with live counts |
| Catalog | `GET /api/v1/catalog/brands` | public | with logo + model count |
| Catalog | `GET /api/v1/catalog/filters` | public | facet metadata + bounds |
| Compare | `POST /api/v1/catalog/compare` | public | body: `modelIds[]`, returns aligned spec matrix |
| Search | `GET /api/v1/catalog/search?q=` | public | debounced, typeahead |
| Auth | `POST /api/auth/login`, `/register`, `/google` | public | **exists** |
| Auth | `POST /api/v1/auth/apple` | public | **new** — FR-11.3 |
| Auth | `POST /api/v1/auth/refresh`, `/logout` | refresh token | **new** — see §5 |
| Auth | `GET /api/auth/me`, `PUT /api/auth/profile` | bearer | **exists** |
| Auth | `DELETE /api/v1/auth/account` | bearer | **new** — FR-11.8 |
| Saved | `GET/POST/DELETE /api/v1/saved-cars` | bearer | model-level, not vehicle-level |
| Saved | `POST /api/v1/saved-cars/merge` | bearer | guest→account merge, FR-13.2 |
| Enquiry | `POST /api/v1/enquiries` | optional | FR-08.1 |
| Content | `GET /api/content/faqs`, `/pages/:key` | public | **exists** |
| Device | `POST /api/v1/devices` | bearer | FCM token registration |
| Meta | `GET /api/v1/app/config` | public | force-update, feature flags, disclaimers |

### 4.2 Contract rules

- **Versioning:** all new endpoints under `/api/v1/`. Breaking changes mint `/v2/`; `/v1/` supported for 6 months.
- **Pagination:** cursor-based. Request `?limit=20&cursor=<opaque>`. Response `{ data: [...], meta: { nextCursor, total } }`.
- **Envelope:** success returns the resource or the paged envelope. Errors return `{ statusCode, code, message, details? }` where `code` is a stable machine-readable string (`CATALOG_MODEL_NOT_FOUND`), never a localised sentence.
- **Caching:** `GET` catalog endpoints return `ETag` and `Cache-Control: public, max-age=300`. The client sends `If-None-Match` and handles `304`.
- **Money:** all prices transmitted as **integer paise** (`int64`) with an explicit `currency: "INR"`. Formatting to Lakh happens client-side only. Never send floats.
- **Timestamps:** ISO-8601 UTC with `Z`.
- **Nulls:** omit absent optional fields rather than sending `null` where possible; the client treats missing and null identically.

### 4.3 Environments

| Env | API base | Build flavour |
|---|---|---|
| dev | `http://10.0.2.2:4000/api` (Android emu) / `http://localhost:4000/api` | `dev` |
| staging | `https://staging-api.primedrive4u.com/api` | `staging` |
| prod | `https://api.primedrive4u.com/api` | `prod` |

Configured via `--dart-define-from-file=config/<env>.json`. **No secrets in the bundle** — anything in a Flutter binary is public. API keys that must stay secret are proxied through the backend.

---

## 5. Authentication and session

```
Login ──► access token (JWT, 15 min, memory + secure storage)
      └─► refresh token (opaque, 30 days, secure storage, rotating)

Request ──► 401 ──► refresh (single-flight, queued) ──► retry original
                └─► refresh fails ──► clear session ──► route to /login
```

| Requirement | Detail |
|---|---|
| Storage | Access + refresh in `flutter_secure_storage`. Never in `SharedPreferences`, never logged |
| Refresh concurrency | Single-flight lock; parallel 401s queue behind one refresh call |
| Rotation | Each refresh issues a new refresh token; reuse of an old one revokes the family |
| Guest mode | The app boots unauthenticated. Only Save, Enquire, Review and Profile require auth |
| Biometric re-auth | Not in MVP |
| Logout | Clears tokens + user cache, calls `/logout` to revoke server-side, keeps anonymous catalog cache |

> **Backend gap:** the current `auth.controller.ts` issues a JWT only — there is no refresh endpoint, no token rotation and no Apple provider. All three are new work.

---

## 6. Offline and caching strategy

**Stale-while-revalidate** across the catalog.

| Data | Strategy | TTL | Offline behaviour |
|---|---|---|---|
| Model list / detail | Drift cache, serve-then-refresh | 24 h | Fully browsable |
| Images | Disk cache, 200 MB cap, LRU | 30 d | Cached images render |
| Body types, brands, filter facets | Cache on first load | 7 d | Available |
| Saved cars | Local source of truth, queued sync | — | Save works offline, syncs on reconnect |
| Compare selection | Local only (Drift) | — | Always available |
| Enquiry / contact submit | Outbox queue with retry + backoff | — | Queued, user told it will send |
| Reviews | Network-only, paged | — | Shows cached first page |

A connectivity listener drives a persistent offline banner. Writes never block the UI; they optimistically apply and reconcile.

---

## 7. Performance budgets

| Metric | Budget | Enforcement |
|---|---|---|
| Cold start → first meaningful paint | ≤ 2.0 s (Pixel 6a / iPhone 11) | CI perf test |
| Frame build time | ≤ 16 ms p95; zero jank on list scroll | DevTools profile per release |
| APK size (arm64, split) | ≤ 25 MB | CI gate |
| IPA size | ≤ 40 MB | CI gate |
| Memory on list scroll | ≤ 180 MB | Manual profile |
| API p95 (catalog list) | ≤ 400 ms | Backend APM |

**Techniques:** `const` constructors everywhere; `ListView.builder` with `itemExtent` where fixed; `cacheExtent` tuned; image resolution requested to fit (`ResizeImage`), never full-res thumbnails; deferred loading of the gallery and compare modules; `--split-debug-info` + `--obfuscate` on release.

---

## 8. Security requirements

| ID | Requirement |
|---|---|
| S-1 | TLS 1.2+ only; cleartext traffic disabled in the Android manifest for release |
| S-2 | No secrets, API keys or credentials in the Flutter bundle or in version control |
| S-3 | Tokens in platform secure storage only |
| S-4 | Release builds obfuscated (`--obfuscate --split-debug-info`) |
| S-5 | All user input validated client-side **and** server-side; the client is never trusted |
| S-6 | Screenshot/recording not blocked (no sensitive data), but tokens never render on screen |
| S-7 | Deep links validated and sanitised before routing; no raw URL → WebView |
| S-8 | Certificate pinning: **deferred to Phase 2** (operational risk of bricking the app on cert rotation) |
| S-9 | Root/jailbreak detection: not in MVP |
| S-10 | Dependencies scanned in CI; no package with a known critical CVE ships |

---

## 9. Error handling

A single `Failure` hierarchy; every repository returns `Result<T, Failure>`.

| Failure | Trigger | User-facing treatment |
|---|---|---|
| `NetworkFailure` | No connectivity, timeout | Offline banner + cached data + Retry |
| `ServerFailure` | 5xx | "Something went wrong" + Retry; logged to Crashlytics |
| `AuthFailure` | 401 after refresh fails | Silent redirect to login, preserving the intended route |
| `ValidationFailure` | 400/422 | Field-level inline errors from `details` |
| `NotFoundFailure` | 404 | Dedicated empty state, never a crash |
| `RateLimitFailure` | 429 | "Too many attempts, try again in N" |

Rule: **no exception reaches the widget tree.** All errors are mapped in the data layer and surfaced as typed state.

---

## 10. Testing strategy

| Level | Scope | Target | Tooling |
|---|---|---|---|
| Unit | Use cases, mappers, formatters (Lakh formatting, Indian digit grouping) | ≥ 80% on `domain` + `data` | `flutter_test`, `mocktail` |
| Widget | Every design-system component, all four list states | 100% of `core/widgets` | `flutter_test` |
| Golden | All 14 screens, 2 device sizes, default + 200% text scale | 28+ goldens | `golden_toolkit` |
| Integration | Browse→detail→compare, auth, save-and-merge, offline | 6 critical journeys | `integration_test` + Patrol |
| Contract | DTO ↔ API fixture parity | Every endpoint | Golden JSON fixtures |
| Manual | Store-readiness, accessibility sweep | Per release | Checklist in doc 06 |

**CI gates:** analyze clean, all tests pass, coverage threshold met, goldens unchanged, size budget met. A red gate blocks merge.

---

## 11. CI/CD

| Stage | Trigger | Actions |
|---|---|---|
| PR | open / push | Version pin check, `dart format --set-exit-if-changed`, `flutter analyze --fatal-infos --fatal-warnings`, `flutter test --coverage`, Android debug build + size report |
| Staging | merge to `develop` | Build both platforms, upload to Firebase App Distribution + TestFlight internal |
| Production | tag `v*` | Signed build, upload to Play Internal Track and App Store Connect, create release notes |

Implemented in `.github/workflows/mobile.yml`.

Runner: **GitHub Actions** (already used in this repo, `.github/`) with macOS runners for iOS. The iOS job is gated to `main` and manual dispatch, since macOS minutes bill at a premium. Signing via encrypted secrets; Android keystore and iOS certificates never in the repo. Versioning is `major.minor.patch+build` with the build number auto-incremented from the CI run number.

---

## 12. Observability

- **Crashlytics** — `FlutterError.onError` and `PlatformDispatcher.instance.onError` both routed; custom keys for screen, userId (hashed), network state.
- **Analytics** — events per PRD §9, screen views automatic through a `go_router` observer.
- **Performance** — Firebase Performance for network traces and screen rendering.
- **Logging** — structured, level-gated, **stripped from release builds**; no PII, no tokens.

---

## 13. Accessibility requirements

| ID | Requirement |
|---|---|
| A-1 | Text contrast ≥ 4.5:1; large text and icons ≥ 3:1. The green-on-black and red-on-black pairings must be measured, not assumed |
| A-2 | Touch targets ≥ 48×48 dp with ≥ 8 dp separation |
| A-3 | Every interactive element has a `Semantics` label; images have alt text or are marked decorative |
| A-4 | Layouts survive OS text scaling to 200% without clipping — no fixed-height text containers |
| A-5 | Focus order follows visual order; screen readers announce state changes (saved/unsaved, filter applied) |
| A-6 | Colour is never the only signal — the compare "better value" highlight needs an icon or weight change too |
| A-7 | Respects reduced-motion; decorative animation disabled when the OS flag is set |

---

## 14. Dependencies on other teams

| Dependency | Owner | Blocks |
|---|---|---|
| Catalog schema + seed data | Backend | Everything after Phase 2 |
| Refresh-token + Apple auth endpoints | Backend | Phase 5 |
| INR/Lakh migration of existing models | Backend | Phase 1 |
| Brand and model imagery, licensed | Content/Legal | Phase 3 and store review |
| Firebase project (Analytics, Crashlytics, FCM) | DevOps | Phase 0 |
| Apple Developer + Play Console accounts | Business | Phase 8 |
