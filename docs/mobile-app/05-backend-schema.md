# PrimeDrive4U — Backend Schema

| Field | Value |
|---|---|
| Document | 05 of 06 — Backend Schema |
| Status | Draft v1.0 |
| Date | 2026-12-28 |
| Stack | NestJS 10 + Prisma + PostgreSQL (existing `apps/api`) |
| Depends on | 01-prd.md, 02-technical-requirements.md |

---

## 1. The core problem

The existing `prisma/schema.prisma` (904 lines, 40+ models) is built for a **used/new car marketplace**: a `Vehicle` row is one physical unit, with `mileage`, `condition`, `VehicleStatus.SOLD`, `registrationNumber`, `exteriorColor` and a `vendorId`.

The mobile app is a **catalog and comparison product**: the thing a user browses is a *model line* — "Hyundai Creta", priced `₹11.00 – 20.15 Lakh`, available in 14 variants, rated 4.5 by 12,684 people.

These are different entities. The app cannot be built on `Vehicle` without distorting it.

### 1.1 Gap analysis

| Mockup needs | Exists today | Verdict |
|---|---|---|
| Price **range** per model | `Vehicle.price Int` (single, `currency` default `"USD"`) | **New** — derive from variants |
| Aggregate rating + review count | `Testimonial` only (site-wide) | **New** — `ModelReview` |
| Variant list with per-variant price | `Vehicle.variant String?` | **New** — `CatalogVariant` |
| Aligned spec comparison | `Vehicle.specifications Json?` (unstructured) | **New** — canonical `SpecDefinition` |
| Body-type counts | derivable from `Vehicle.bodyStyle` (free text) | **New** — `BodyType` lookup |
| EV range / battery / charge time | not modelled | **New** — `EvSpec` fields |
| New Launch / Upcoming | not modelled | **New** — `launchStatus` |
| Compare list (2–4) | not modelled | Client-local + optional server |
| Saved cars (model-level) | `Favorite` is **vehicle-level** | **New** — `SavedCar` |
| Contact form (no vehicle) | `Enquiry.vehicleId` is **required** | **New** — `ContactMessage` |
| Refresh tokens | JWT only, no rotation | **New** — `RefreshToken` |
| Sign in with Apple | `/auth/google` only | **New** — `appleSub` |
| Push device registration | not modelled | **New** — `UserDevice` |
| FAQs, page content | `FAQ`, `PageContent` | **Reuse as-is** |
| Brands | `Brand` | **Reuse, extend** |
| Users, roles | `User`, `Role` | **Reuse, extend** |

### 1.2 Design decision

**Add a catalog layer alongside the inventory layer; do not merge them.**

```
   CATALOG (new — what the app browses)        INVENTORY (existing — what dealers sell)
   ┌─────────────────────────────┐             ┌──────────────────────────┐
   │ Brand ──< Model             │             │ Brand ──< Model ──< Vehicle
   │            │                │             │                      │  (one physical unit)
   │            ├─< CatalogVariant│◄───────────┤  Vehicle.variantId (optional link)
   │            ├─< ModelMedia    │             │                      ├─< VehicleImage
   │            ├─< ModelReview   │             │                      └─< VehicleColour
   │            └─< SavedCar      │             └──────────────────────────┘
   │ CatalogVariant ──< VariantSpec │
   │ SpecDefinition ──< VariantSpec │
   └─────────────────────────────┘
```

`Brand` and `Model` are **shared** between the two layers — they already exist and already relate correctly. The catalog extends `Model`; the inventory keeps `Vehicle`. An optional `Vehicle.variantId` lets a dealer listing point at a catalog variant later, without coupling the two now.

---

## 2. Prisma schema additions

> Append to `prisma/schema.prisma`. Nothing below renames or drops an existing model.

### 2.1 Enums

```prisma
enum FuelType {
  PETROL
  DIESEL
  CNG
  ELECTRIC
  HYBRID
  PLUGIN_HYBRID
}

enum TransmissionType {
  MANUAL
  AUTOMATIC
  AMT
  CVT
  DCT
}

enum DriveTrain {
  FWD
  RWD
  AWD
  FOUR_WD
}

enum LaunchStatus {
  ON_SALE        // currently sold
  NEW_LAUNCH     // launched within the last 90 days
  UPCOMING       // announced, not yet on sale
  DISCONTINUED   // hidden from browse, kept for history
}

enum SpecValueType {
  TEXT
  NUMBER
  BOOLEAN
  ENUM
}

enum ReviewStatus {
  PENDING
  APPROVED
  REJECTED
}

enum DevicePlatform {
  ANDROID
  IOS
}
```

### 2.2 Body type lookup

Replaces free-text `bodyStyle` with a controlled vocabulary, so S-05's grid and counts are reliable.

```prisma
model BodyType {
  id          String   @id @default(cuid())
  slug        String   @unique          // "suv", "hatchback", "sedan", "muv"
  name        String   @unique          // "SUV"
  description String?
  iconUrl     String?                   // silhouette asset for S-05
  order       Int      @default(0)
  active      Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  models      Model[]

  @@index([active, order])
}
```

### 2.3 Catalog fields on `Model`

```prisma
// --- ADD to the existing `model Model` block ---
//
//  slug         String    (exists, unique per brand)
//  bodyStyle    String?   (exists — DEPRECATE in favour of bodyTypeId)

  bodyTypeId        String?
  bodyType          BodyType?    @relation(fields: [bodyTypeId], references: [id])

  tagline           String?
  description       String?       @db.Text
  heroImageUrl      String?

  launchStatus      LaunchStatus  @default(ON_SALE)
  launchDate        DateTime?

  // Denormalised aggregates — recomputed whenever a variant or review changes.
  // Stored in PAISE (integer). 11,00,000 rupees = 110000000 paise.
  priceMinPaise     BigInt?
  priceMaxPaise     BigInt?
  currency          String        @default("INR")
  ratingAverage     Decimal?      @db.Decimal(2, 1)   // 0.0 – 5.0
  ratingCount       Int           @default(0)
  variantCount      Int           @default(0)

  // Headline specs shown on the list row and the detail key-spec strip,
  // denormalised from the base variant so list queries need no joins.
  displayEngine     String?       // "1.5 L"
  displayMileage    String?       // "17.4 km/l"
  displayTransmission String?     // "MT / AT"
  fuelTypes         FuelType[]    @default([])
  transmissions     TransmissionType[] @default([])
  seatingCapacities Int[]         @default([])

  popularityScore   Int           @default(0)   // drives the "Popular" chip + default sort
  isPublished       Boolean       @default(false)
  publishedAt       DateTime?

  variants          CatalogVariant[]
  media             ModelMedia[]
  reviews           ModelReview[]
  savedBy           SavedCar[]

  @@index([isPublished, launchStatus])
  @@index([bodyTypeId])
  @@index([popularityScore])
  @@index([priceMinPaise, priceMaxPaise])
  @@index([ratingAverage])
```

> **Why `BigInt` paise and not `Decimal` rupees:** integer money has no rounding error, sorts and ranges cleanly in SQL, and leaves Lakh formatting entirely to the client (TRD §4.2).

### 2.4 Variants

```prisma
model CatalogVariant {
  id              String            @id @default(cuid())
  modelId         String
  slug            String
  name            String                              // "SX (O) Turbo DCT"
  pricePaise      BigInt                              // ex-showroom, Delhi baseline
  currency        String            @default("INR")

  fuelType        FuelType
  transmission    TransmissionType
  driveTrain      DriveTrain?

  engineCc        Int?
  enginePowerPs   Decimal?          @db.Decimal(6, 1)
  engineTorqueNm  Decimal?          @db.Decimal(6, 1)
  mileageKmpl     Decimal?          @db.Decimal(4, 1)
  seatingCapacity Int?
  bootSpaceL      Int?
  fuelTankL       Decimal?          @db.Decimal(4, 1)
  safetyRating    Int?                                // NCAP stars, 0–5

  // EV / hybrid — null for ICE
  batteryKwh      Decimal?          @db.Decimal(5, 1)
  rangeKm         Int?
  chargeTimeDcMin Int?
  chargeTimeAcMin Int?

  isBaseVariant   Boolean           @default(false)   // drives Model.display* fields
  isActive        Boolean           @default(true)
  order           Int               @default(0)
  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  model           Model             @relation(fields: [modelId], references: [id], onDelete: Cascade)
  specs           VariantSpec[]

  @@unique([modelId, slug])
  @@index([modelId, isActive])
  @@index([fuelType])
  @@index([pricePaise])
}
```

### 2.5 Canonical specs — the backbone of Compare

The Compare table (FR-04.9) only aligns if every car is described with the **same keys**. Free-form JSON cannot guarantee that; a spec dictionary can.

```prisma
model SpecGroup {
  id        String             @id @default(cuid())
  slug      String             @unique     // "engine", "dimensions", "safety", "comfort"
  name      String
  order     Int                @default(0)
  createdAt DateTime           @default(now())

  specs     SpecDefinition[]

  @@index([order])
}

model SpecDefinition {
  id              String        @id @default(cuid())
  groupId         String
  key             String        @unique    // "engine_displacement", "boot_space"
  label           String                   // "Engine"
  unit            String?                  // "L", "PS", "km/l", "litres"
  valueType       SpecValueType @default(TEXT)
  // For NUMBER specs: does a higher value win in the Compare highlight?
  higherIsBetter  Boolean?
  isComparable    Boolean       @default(true)
  isKeySpec       Boolean       @default(false)  // shown in the S-04 "Key Specs" table
  order           Int           @default(0)
  createdAt       DateTime      @default(now())

  group           SpecGroup     @relation(fields: [groupId], references: [id])
  values          VariantSpec[]

  @@index([groupId, order])
  @@index([isKeySpec])
}

model VariantSpec {
  id            String         @id @default(cuid())
  variantId     String
  definitionId  String
  valueText     String?
  valueNumber   Decimal?       @db.Decimal(12, 3)
  valueBoolean  Boolean?

  variant       CatalogVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)
  definition    SpecDefinition @relation(fields: [definitionId], references: [id])

  @@unique([variantId, definitionId])
  @@index([variantId])
  @@index([definitionId])
}
```

**Seed set for the S-04 Key Specs table** (`isKeySpec = true`): `engine_displacement` (L), `max_power` (PS, higher better), `mileage` (km/l, higher better), `transmission` (text), `boot_space` (L, higher better), `safety_rating` (stars, higher better). These six are exactly the rows in the mockup.

### 2.6 Catalog media

Separate from `VehicleImage`, which belongs to a physical unit.

```prisma
model ModelMedia {
  id         String   @id @default(cuid())
  modelId    String
  url        String
  storageKey String?
  alt        String   @default("")
  kind       String   @default("exterior")  // exterior | interior | colour | 360
  colourName String?
  colourHex  String?
  order      Int      @default(0)
  isPrimary  Boolean  @default(false)
  createdAt  DateTime @default(now())

  model      Model    @relation(fields: [modelId], references: [id], onDelete: Cascade)

  @@index([modelId, order])
  @@index([modelId, isPrimary])
}
```

### 2.7 Reviews

```prisma
model ModelReview {
  id         String       @id @default(cuid())
  modelId    String
  userId     String?
  authorName String                                 // denormalised; survives account deletion
  rating     Int                                    // 1–5, validated in the service
  title      String?
  body       String       @db.Text
  status     ReviewStatus @default(PENDING)
  ownsCar    Boolean      @default(false)
  helpfulCount Int        @default(0)
  createdAt  DateTime     @default(now())
  updatedAt  DateTime     @updatedAt

  model      Model        @relation(fields: [modelId], references: [id], onDelete: Cascade)
  user       User?        @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@unique([modelId, userId])            // one review per user per model
  @@index([modelId, status, createdAt])
  @@index([userId])
}
```

### 2.8 Saved cars (model-level)

`Favorite` already exists but points at `Vehicle`. Saving a *model* is a different act, so it gets its own table rather than a nullable column bolted onto `Favorite`.

```prisma
model SavedCar {
  id        String   @id @default(cuid())
  userId    String
  modelId   String
  createdAt DateTime @default(now())

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  model     Model    @relation(fields: [modelId], references: [id], onDelete: Cascade)

  @@unique([userId, modelId])
  @@index([userId, createdAt])
  @@index([modelId])
}
```

The guest→account merge (FR-13.2) is `createMany` with `skipDuplicates: true` on `[userId, modelId]` — the unique constraint makes the union idempotent and safe to retry.

### 2.9 Contact messages

`Enquiry.vehicleId` is **required**, so the Contact Us form (S-08) cannot use it.

```prisma
model ContactMessage {
  id         String   @id @default(cuid())
  userId     String?
  name       String
  email      String
  phone      String?
  message    String   @db.Text
  source     String   @default("mobile_app")
  ipHash     String?                              // hashed, for rate limiting — not raw IP
  handled    Boolean  @default(false)
  handledById String?
  createdAt  DateTime @default(now())

  user       User?    @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([handled, createdAt])
  @@index([email])
}
```

### 2.10 Auth: refresh tokens and social identity

```prisma
model RefreshToken {
  id          String   @id @default(cuid())
  userId      String
  tokenHash   String   @unique            // SHA-256 of the token; never the token itself
  familyId    String                      // rotation family — reuse revokes the whole family
  expiresAt   DateTime
  revokedAt   DateTime?
  replacedById String?
  deviceId    String?
  userAgent   String?
  createdAt   DateTime @default(now())

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([familyId])
  @@index([expiresAt])
}

// --- ADD to the existing `model User` block ---
  googleSub       String?   @unique
  appleSub        String?   @unique
  avatarUrl       String?
  phoneVerified   Boolean   @default(false)
  deletedAt       DateTime?            // soft delete for FR-11.8
  lastSeenAt      DateTime?

  savedCars       SavedCar[]
  reviews         ModelReview[]
  devices         UserDevice[]
  refreshTokens   RefreshToken[]
  contactMessages ContactMessage[]
```

### 2.11 Devices and app config

```prisma
model UserDevice {
  id          String         @id @default(cuid())
  userId      String
  fcmToken    String         @unique
  platform    DevicePlatform
  appVersion  String
  osVersion   String?
  deviceModel String?
  pushEnabled Boolean        @default(true)
  lastSeenAt  DateTime       @default(now())
  createdAt   DateTime       @default(now())

  user        User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model AppConfig {
  id                String   @id @default("singleton")
  minSupportedAndroid String @default("1.0.0")
  minSupportedIos     String @default("1.0.0")
  latestAndroid       String @default("1.0.0")
  latestIos           String @default("1.0.0")
  forceUpdateMessage  String?
  priceDisclaimer     String  @db.Text
  featureFlags        Json    @default("{}")
  updatedAt           DateTime @updatedAt
}
```

---

## 3. Localisation migration (existing models)

These defaults are wrong for an Indian product and must change before launch.

| Model.field | Current | Target | Migration |
|---|---|---|---|
| `Vehicle.currency` | `"USD"` | `"INR"` | `ALTER COLUMN SET DEFAULT 'INR'`; backfill existing rows |
| `Location.country` | `"US"` | `"IN"` | Same |
| `Location.timezone` | `"America/New_York"` | `"Asia/Kolkata"` | Same |
| `Location.state` | `String?` | required for India (RTO) | Backfill, then tighten |
| `Vehicle.price` | `Int` (rupees?) | clarify unit; align on paise | **Audit existing rows first** |

> `Vehicle.price Int` is ambiguous today. Confirm whether stored values are rupees or cents before writing the migration — getting this wrong silently changes every price by 100×.

---

## 4. Derived-field maintenance

`Model.priceMinPaise`, `priceMaxPaise`, `variantCount`, `ratingAverage`, `ratingCount` and the `display*` fields are denormalised so the Explore list (FR-02.5) is a single indexed query with no aggregation.

**Recompute triggers:**

| Event | Recompute |
|---|---|
| Variant created / updated / deleted | price range, `variantCount`, `fuelTypes`, `transmissions`, `display*` |
| Review approved / deleted | `ratingAverage`, `ratingCount` |
| Nightly job | all of the above, as a reconciliation safety net |

Implement as a NestJS service method (`CatalogAggregateService.recomputeModel(modelId)`) called inside the same transaction as the mutation. **Do not use database triggers** — they are invisible to the application and untestable in the existing Jest suite.

---

## 5. API contract summary

Full route list is in document 02 §4.1. Shapes the mobile app depends on:

```jsonc
// GET /api/v1/catalog/models?bodyType=suv&fuel=PETROL,DIESEL
//     &priceMin=500000000&priceMax=5000000000&sort=popular&limit=20&cursor=...
{
  "data": [{
    "id": "ckx...",
    "slug": "hyundai-creta",
    "brand": { "slug": "hyundai", "name": "Hyundai", "logoUrl": "..." },
    "name": "Creta",
    "displayName": "Hyundai Creta",
    "heroImageUrl": "https://cdn.../creta.webp",
    "bodyType": { "slug": "suv", "name": "SUV" },
    "priceMinPaise": "110000000",      // string — BigInt is not JSON-safe
    "priceMaxPaise": "201500000",
    "currency": "INR",
    "ratingAverage": 4.5,
    "ratingCount": 12684,
    "fuelTypes": ["PETROL", "DIESEL"],
    "launchStatus": "ON_SALE",
    "displayEngine": "1.5 L",
    "displayMileage": "17.4 km/l",
    "displayTransmission": "MT / AT",
    "isSaved": false                    // only when authenticated
  }],
  "meta": { "nextCursor": "eyJ...", "total": 126 }
}
```

```jsonc
// POST /api/v1/catalog/compare  { "modelIds": ["a","b"] }
// Returns a MATRIX, not a list — rows are guaranteed aligned and ordered.
{
  "models": [ { "id": "a", "displayName": "Hyundai Creta", ... },
              { "id": "b", "displayName": "Tata Nexon", ... } ],
  "groups": [{
    "slug": "key_specs",
    "name": "Key Specs",
    "rows": [{
      "key": "engine_displacement",
      "label": "Engine",
      "unit": "L",
      "higherIsBetter": null,
      "values": ["1.5", "1.2"],        // index-aligned with `models`; null => render "—"
      "bestIndex": null                 // index of the winning cell, or null
    }]
  }]
}
```

**`bestIndex` is computed server-side.** Putting that logic in the client would duplicate it across two platforms and let them disagree.

### 5.1 BigInt serialisation

Prisma returns `BigInt`, which `JSON.stringify` throws on. Register a global interceptor that serialises `BigInt` to `string`, and have the Flutter DTO parse `String → int`. Decide this once, centrally — scattering `.toString()` through controllers guarantees a missed one.

---

## 6. Indexing and performance

| Query | Index |
|---|---|
| Explore, default sort | `@@index([isPublished, launchStatus])` + `popularityScore` |
| Price-range filter | `@@index([priceMinPaise, priceMaxPaise])` |
| Body-type filter | `@@index([bodyTypeId])` |
| Fuel filter | GIN on `fuelTypes` — `CREATE INDEX ... USING GIN ("fuelTypes")` |
| Text search | `pg_trgm` GIN on `Model.name` + `Brand.name`; move to full-text if quality demands |
| Compare matrix | `VariantSpec @@index([variantId])` with `definitionId` joined from a cached dictionary |
| Saved list | `SavedCar @@index([userId, createdAt])` |

The spec dictionary (`SpecGroup` + `SpecDefinition`) is small and nearly static — **cache it in memory** on boot and invalidate on admin write. It is read on every compare request.

**Budget:** catalog list p95 ≤ 400 ms (TRD §7). Explore with filters must stay a single query — no N+1 across variants.

---

## 7. Seed data required before the app can be built

| Table | Minimum for a credible MVP |
|---|---|
| `BodyType` | 6 rows with silhouette assets (SUV, Hatchback, Sedan, MUV, Coupe, Convertible) |
| `SpecGroup` | 5 (Engine, Performance, Dimensions, Safety, Comfort) |
| `SpecDefinition` | ~40, of which 6 flagged `isKeySpec` |
| `Brand` | ~20 Indian-market brands with logos |
| `Model` | **≥ 126** published models — the mockup states "126 Cars Found" and the app looks broken below ~50 |
| `CatalogVariant` | ≥ 5 per model (~600 rows) |
| `VariantSpec` | ~40 per variant — **~24,000 rows** |
| `ModelMedia` | ≥ 5 images per model (~630 assets) |
| `FAQ` | ~12 (existing table) |

> This is the single largest risk in the programme. ~24,000 spec values and ~630 licensed images do not appear by accident. Resolve PRD open question #1 — manual content team vs licensed data feed — **before** Phase 1 starts, because the answer changes the schema's write path and the whole timeline.

---

## 8. Migration plan

| Step | Action | Reversible |
|---|---|---|
| 1 | Add enums + `BodyType`, `SpecGroup`, `SpecDefinition` (empty) | yes |
| 2 | Seed body types and the spec dictionary | yes |
| 3 | Add `CatalogVariant`, `VariantSpec`, `ModelMedia`, `ModelReview` | yes |
| 4 | Add catalog columns to `Model` — all nullable, no default churn | yes |
| 5 | Add `SavedCar`, `ContactMessage`, `RefreshToken`, `UserDevice`, `AppConfig` | yes |
| 6 | Add `User` columns (`googleSub`, `appleSub`, `avatarUrl`, `deletedAt`) | yes |
| 7 | Backfill `Model.bodyTypeId` from existing `bodyStyle` text | yes |
| 8 | INR/IST localisation migration (§3) | **audit first** |
| 9 | Import catalog content | — |
| 10 | Deprecate `Model.bodyStyle` once reads are migrated | after a release |

Every step is an independent `prisma migrate` so a failure rolls back cleanly. Steps 1–7 are additive and deployable behind the existing API without touching the web admin.

**Test coverage:** the repo already runs 536 API tests including Postgres-backed suites (`apps/api/test/database/`). Each new module needs a matching `*.spec.ts` and `database/*.postgres.spec.ts` before merge — that is the house standard here, not an extra.
