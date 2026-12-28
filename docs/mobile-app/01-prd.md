# PrimeDrive4U — Product Requirements Document (PRD)

| Field | Value |
|---|---|
| Product | PrimeDrive4U — Car Discovery & Comparison |
| Platforms | Android (Flutter), iOS (Flutter) |
| Document | 01 of 06 — Product Requirements |
| Status | Draft v1.0 for review |
| Date | 2026-12-28 |
| Owner | Karthik M |

---

## 1. Product summary

PrimeDrive4U is a **car discovery and comparison platform** for the Indian market. Users browse new car model lines, read specifications, compare up to four cars side by side, shortlist favourites, and contact the team for guidance.

**One-line positioning:** *Your Automotive Partner — unbiased car data, side-by-side comparison, buyer-focused information.*

### 1.1 What this product is NOT

This distinction drives the entire data model and must be agreed before build starts.

| PrimeDrive4U IS | PrimeDrive4U is NOT |
|---|---|
| A catalog of **model lines** (Hyundai Creta) with a price *range* | A marketplace of **individual used cars** with one price each |
| Spec sheets, comparison, reviews, shortlisting | Checkout, payments, booking a specific physical unit |
| Lead generation — "Contact us", "Enquire" | A transactional e-commerce funnel |
| Editorial + data authority | A classifieds board with user-posted listings |

> **Critical note:** the existing CAR backend (`prisma/schema.prisma`) models the *marketplace* side — `Vehicle` rows are individual units with `mileage`, `condition`, `VehicleStatus.SOLD`, `registrationNumber` and `vendorId`. The mobile app needs a **new catalog layer** on top. See document 05 for the schema gap analysis.

---

## 2. Problem statement

Indian car buyers researching a purchase face:

1. **Fragmented data** — specs, prices and variant lists are scattered across manufacturer sites, dealer quotes and review blogs.
2. **Biased content** — most comparison sites are funded by dealer lead fees and rank accordingly.
3. **Comparison friction** — comparing three cars means three browser tabs and manual note-taking.
4. **Price opacity** — ex-showroom vs on-road price confusion across states.

## 3. Goals and non-goals

### 3.1 Goals (MVP)

| ID | Goal | Measure |
|---|---|---|
| G1 | Let a user find a relevant car in under 60 seconds | Median time from app open to first Car Details view |
| G2 | Make comparison the signature feature | ≥ 35% of sessions include a compare action |
| G3 | Build a shortlist worth returning for | ≥ 25% of registered users save ≥ 1 car |
| G4 | Ship both stores from one codebase | Single Flutter repo, ≥ 95% shared code |
| G5 | Work on a weak connection | Catalog browsable from cache offline |
| G6 | Adapt to tablets, not just scale up | Rail navigation and multi-column grids at ≥ 600 dp; no stretched phone layouts |

### 3.2 Non-goals (explicitly out of MVP)

- Payments, bookings, or reserving a physical vehicle
- Used-car listings or user-to-user selling
- Loan/EMI application or credit checks (EMI *calculator* is Phase 2)
- Insurance quotes
- Dealer-facing or vendor-facing app (web admin already exists)
- Desktop/web builds (tablet IS in scope — see G6)

---

## 4. Target users

### Persona A — "First-time buyer" (primary, ~60%)
25–34, metro/tier-1, budget ₹8–15 Lakh, researching 4–8 weeks, high anxiety about overpaying. Needs: plain-language specs, honest comparison, what "on-road" really costs.

### Persona B — "Upgrader" (~30%)
32–45, owns a car, budget ₹15–30 Lakh, decided on segment not model. Needs: fast side-by-side on 2–3 shortlisted cars, feature-level differences.

### Persona C — "EV-curious" (~10%)
28–45, considering first EV. Needs: real range, charging time, EV vs hybrid vs petrol running cost. The dedicated **EV & Hybrid** screen serves this persona.

---

## 5. Market and localisation requirements

| Requirement | Specification |
|---|---|
| Currency | INR only. Display in **Lakh** (`₹11.00 – 20.15 Lakh`), never raw rupees in list views |
| Number format | Indian grouping (`12,684` not `12,684`; `1,00,000` for full rupee values) |
| Price types | **Ex-showroom** is the default shown. On-road price must be labelled and state-dependent |
| Language | English (MVP). String externalisation required from day one for Hindi + Tamil in Phase 2 |
| Date/time | `dd MMM yyyy`, IST (`Asia/Kolkata`) |
| Phone | +91, 10-digit validation |

> **Backend blocker:** existing schema defaults are `Vehicle.currency = "USD"`, `Location.country = "US"`, `Location.timezone = "America/New_York"`. These must change before the mobile app ships. Tracked in document 05.

---

## 6. Feature requirements

Screen IDs match the approved mockup. `P0` = MVP must-have, `P1` = fast-follow, `P2` = later.

### 6.1 S-01 Home

| ID | Requirement | Pri |
|---|---|---|
| FR-01.1 | Hero banner: headline, subcopy, primary CTA "Explore Cars" | P0 |
| FR-01.2 | Four quick-action tiles: New Cars, Compare, Body Type, EV & Hybrid | P0 |
| FR-01.3 | "Popular Cars" horizontal carousel, min 10 items, each with image, name, price-from, save toggle | P0 |
| FR-01.4 | "View All" links to Explore with the matching filter pre-applied | P0 |
| FR-01.5 | Notification bell with unread badge | P1 |
| FR-01.6 | Hamburger opens drawer with secondary nav (About, How It Works, FAQs, Contact) | P0 |
| FR-01.7 | Content loads from cache first, refreshes in background; pull-to-refresh | P0 |

### 6.2 S-02 Explore Cars (Listing)

| ID | Requirement | Pri |
|---|---|---|
| FR-02.1 | Search field with debounced (300 ms) query, placeholder shows example models | P0 |
| FR-02.2 | Filter chip row: All Cars, Popular, New Launch, Upcoming — single-select | P0 |
| FR-02.3 | Result count label ("126 Cars Found") updates with filters | P0 |
| FR-02.4 | Sort control: Popular, Price low→high, Price high→low, Newest, Rating | P0 |
| FR-02.5 | Result row: thumbnail, model name, price range, star rating + review count, save toggle | P0 |
| FR-02.6 | Infinite scroll, page size 20, skeleton loaders | P0 |
| FR-02.7 | Opens Filters sheet (S-14) from an icon in the search bar | P0 |
| FR-02.8 | Empty state with "Clear filters" action; offline state uses cached page 1 | P0 |
| FR-02.9 | Recent searches persisted locally, max 10 | P1 |

### 6.3 S-03 Car Details

| ID | Requirement | Pri |
|---|---|---|
| FR-03.1 | Image gallery, swipeable, counter ("1/12"), pinch-to-zoom, min 5 images | P0 |
| FR-03.2 | Header: model name, body-type badge, fuel-type badge(s) | P0 |
| FR-03.3 | Rating with review count, tappable to Reviews tab | P0 |
| FR-03.4 | Price range with "Ex-showroom Price" label and an info affordance explaining it | P0 |
| FR-03.5 | Four tabs: Overview, Specs, Variants, Reviews | P0 |
| FR-03.6 | Key-spec strip: Engine, Mileage, Transmission (icon + value + label) | P0 |
| FR-03.7 | Sticky bottom bar: "Compare" (primary) and "Add to Saved" (secondary) | P0 |
| FR-03.8 | Share produces a deep link; back and favourite in the app bar | P0 |
| FR-03.9 | Specs tab grouped (Engine, Dimensions, Features, Safety) and collapsible | P0 |
| FR-03.10 | Variants tab lists each variant with price, fuel, transmission, key differentiator | P0 |
| FR-03.11 | Reviews tab: rating breakdown 5→1, list, "Write a review" (auth-gated) | P1 |

### 6.4 S-04 Compare Cars

| ID | Requirement | Pri |
|---|---|---|
| FR-04.1 | Minimum 2, maximum 4 cars in a comparison | P0 |
| FR-04.2 | Each slot shows thumbnail, name, price, and a remove control | P0 |
| FR-04.3 | Empty slot opens a car picker | P0 |
| FR-04.4 | Key Specs table: Engine, Power, Mileage, Transmission, Boot Space, Safety Rating | P0 |
| FR-04.5 | **Differences must be visually distinguishable** — better value highlighted per row | P0 |
| FR-04.6 | "Show differences only" toggle | P1 |
| FR-04.7 | Comparison persists across app restarts (local) | P0 |
| FR-04.8 | Share comparison as a deep link; export as image | P2 |
| FR-04.9 | Spec rows must come from a **canonical spec key set** so cells always align | P0 |

### 6.5 S-05 Body Type

| ID | Requirement | Pri |
|---|---|---|
| FR-05.1 | Grid of body types, each with silhouette image, name, live car count | P0 |
| FR-05.2 | Types: SUV, Hatchback, Sedan, MUV, Coupe, Convertible (extensible) | P0 |
| FR-05.3 | Tap navigates to Explore filtered by that body type | P0 |

### 6.6 S-06 EV & Hybrid

| ID | Requirement | Pri |
|---|---|---|
| FR-06.1 | Segmented control: All / Electric (EV) / Hybrid | P0 |
| FR-06.2 | Card shows powertrain badge and **range in km** (EV) or efficiency (hybrid) | P0 |
| FR-06.3 | Green accent treatment distinguishes this section | P0 |
| FR-06.4 | Charging time and battery capacity on detail | P1 |

### 6.7 S-07 About Us, S-08 Contact Us, S-09 FAQs, S-10 How It Works

| ID | Requirement | Pri |
|---|---|---|
| FR-07.1 | About: brand statement + three value pillars (Comprehensive Data, Unbiased Comparisons, Buyer Focused) | P0 |
| FR-08.1 | Contact form: Name, Email, Phone (optional), Message — all validated client and server side | P0 |
| FR-08.2 | Contact shows support email and phone as tappable actions | P0 |
| FR-08.3 | Submission is rate-limited and spam-protected; success and failure states explicit | P0 |
| FR-09.1 | FAQ accordion, single-expand, grouped by category, sourced from the API not hardcoded | P0 |
| FR-10.1 | How It Works: four numbered steps (Explore, Compare, Shortlist, Decide) | P0 |

### 6.8 S-11 Login / Register

| ID | Requirement | Pri |
|---|---|---|
| FR-11.1 | Email or mobile + password login | P0 |
| FR-11.2 | **Continue with Google** | P0 |
| FR-11.3 | **Continue with Apple** — mandatory on iOS whenever Google sign-in is offered (App Store Guideline 4.8) | P0 |
| FR-11.4 | Forgot password flow via email OTP or reset link | P0 |
| FR-11.5 | Register with name, email, phone, password; password strength rules enforced | P0 |
| FR-11.6 | **Guest-first** — the app is fully browsable without an account. Auth is requested only at Save, Enquire and Review | P0 |
| FR-11.7 | Session persists via refresh token in secure storage; silent refresh | P0 |
| FR-11.8 | Account deletion available in-app (App Store Guideline 5.1.1(v)) | P0 |

### 6.9 S-12 Profile, S-13 Saved Cars

| ID | Requirement | Pri |
|---|---|---|
| FR-12.1 | Avatar, name, email, verified badge | P0 |
| FR-12.2 | Menu: My Saved Cars, Compare List, My Enquiries, Notification Settings, App Settings, Help & Support, Logout | P0 |
| FR-12.3 | Logout clears tokens and local user data, keeps anonymous cache | P0 |
| FR-13.1 | Saved list with remove-from-saved; sync across devices when signed in | P0 |
| FR-13.2 | Guest saves held locally and **merged** into the account on first sign-in | P0 |
| FR-13.3 | Empty state with a CTA into Explore | P0 |

### 6.10 S-14 Filters

| ID | Requirement | Pri |
|---|---|---|
| FR-14.1 | Price range dual-handle slider, ₹5–50 Lakh, ₹0.5 Lakh steps | P0 |
| FR-14.2 | Fuel type multi-select: Petrol, Diesel, CNG, Electric, Hybrid | P0 |
| FR-14.3 | Transmission multi-select: Manual, Automatic | P0 |
| FR-14.4 | Brand multi-select dropdown | P0 |
| FR-14.5 | Body type, seating capacity, mileage minimum | P1 |
| FR-14.6 | Reset and Apply; live result count on Apply button | P0 |
| FR-14.7 | Active filter count badge shown on the Explore filter icon | P0 |

---

## 7. Cross-cutting requirements

| ID | Requirement |
|---|---|
| X-1 | Every list has defined **loading, empty, error and offline** states. No silent blank screens |
| X-2 | All destructive actions (remove saved, logout, delete account) confirm first |
| X-3 | Cold start to first meaningful paint ≤ 2.0 s on a mid-range Android device |
| X-4 | Catalog content cached and readable offline; writes queue and retry |
| X-5 | Accessibility: min 4.5:1 text contrast, 48×48 dp touch targets, full screen-reader labels, respects OS text scaling to 200% |
| X-6 | Analytics on every primary action; crash reporting on both platforms |
| X-7 | Force-update mechanism for breaking API changes |
| X-8 | Dark theme is the only theme in MVP; the token system must not prevent a light theme later |

---

## 8. Success metrics

| Metric | Target (90 days post-launch) |
|---|---|
| D1 / D7 / D30 retention | 35% / 18% / 9% |
| Sessions with a compare action | ≥ 35% |
| Registered users with ≥ 1 saved car | ≥ 25% |
| Median time to first Car Details | ≤ 60 s |
| Crash-free sessions | ≥ 99.5% |
| Store rating | ≥ 4.3 |
| Contact/enquiry submissions | ≥ 3% of MAU |

## 9. Analytics event spec (core set)

`app_open`, `screen_view{screen}`, `search_performed{query,results}`, `filter_applied{filters,results}`, `car_viewed{modelId,source}`, `compare_added{modelId,slotCount}`, `compare_viewed{modelIds}`, `car_saved{modelId}`, `car_unsaved{modelId}`, `enquiry_submitted{modelId}`, `auth_started{method}`, `auth_completed{method}`, `share_clicked{type,id}`.

## 10. Compliance and legal

| Area | Requirement |
|---|---|
| Data accuracy | Every price and spec screen carries a disclaimer: figures are indicative, ex-showroom, and subject to change. Dealer confirmation is final |
| Privacy | India DPDP Act 2023 — explicit consent, stated purpose, deletion on request. Privacy policy URL required by both stores |
| Apple | Sign in with Apple required alongside Google; in-app account deletion; no private APIs |
| Google Play | Data Safety form; target API level current; no background location |
| Brand assets | Manufacturer logos and images used under fair-use/editorial terms — legal review required before launch |

## 11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| **Catalog data does not exist yet** — backend is inventory-shaped, not catalog-shaped | Blocks the whole app | Schema work in document 05 is on the critical path; start it first |
| Spec data quality / coverage | Comparison is the headline feature and breaks with gaps | Canonical spec key set + "not available" rendering + admin completeness report |
| Manufacturer image licensing | Store takedown | Legal review; fall back to own photography |
| Apple rejection on sign-in or deletion | Launch delay | Build FR-11.3 and FR-11.8 in Phase 5, not at the end |
| Scope creep toward marketplace features | Dilutes the product | Non-goals in §3.2 are contractual |

## 12. Open questions

1. Is the catalog seeded manually by the content team, or scraped/licensed from a data provider? This changes Phase 1 substantially.
2. Does "Compare List" in Profile mean saved comparisons (server-side) or just the current one?
3. Should enquiries attach to a **model line** or to a specific **variant**? The existing `Enquiry` model requires a `vehicleId`.
4. Is on-road price in MVP scope? It requires per-state RTO and insurance rules.
5. Who owns content moderation for user reviews?
