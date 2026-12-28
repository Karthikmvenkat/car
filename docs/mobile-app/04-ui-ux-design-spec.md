# PrimeDrive4U — UI/UX Design & Spacing Specification

| Field | Value |
|---|---|
| Document | 04 of 06 — UI/UX Design & Spacing |
| Status | Draft v1.0 |
| Date | 2026-12-28 |
| Source | Approved 14-screen mockup |
| Units | **dp** (Flutter logical pixels). 1 dp = 1 px @1x |

---

## 1. Design principles

1. **Dark, high-contrast, automotive.** Near-black canvas; content reads as illuminated against it.
2. **Green means action, red means brand.** Every actionable affordance is green. Red is identity and decoration only — see the contrast audit in §3.4.
3. **The car is the hero.** Imagery gets the largest surface on every screen; chrome is thin.
4. **One primary action per screen.** Secondary actions are outlined or ghost.
5. **4 dp rhythm.** Every dimension is a multiple of 4.

---

## 2. Grid and layout

| Token | Value | Use |
|---|---|---|
| `screenPaddingH` | **16 dp** | Left/right gutter on every screen |
| `screenPaddingTop` | 8 dp below app bar | |
| `screenPaddingBottom` | 16 dp + safe area + 64 (nav) | Scroll content bottom inset |
| Columns | 4 | Phone grid |
| Gutter | 16 dp | Between grid columns |
| Max content width | 480 dp | Centred beyond this (large phones/tablets) |
| Section gap | **32 dp** | Between major sections |
| Block gap | **24 dp** | Between related blocks in a section |
| Item gap | **12 dp** | Between list rows / cards |
| Inline gap | **8 dp** | Icon↔label, chip↔chip |

**Reference widths:** 360 dp (small Android), 390 dp (iPhone 14/15), 430 dp (Pro Max). All layouts must be verified at 360 dp — the tightest realistic case.

### 2.1 Breakpoints and size classes

| Class | Width | Navigation | Gutter | Prose cap | List cap |
|---|---|---|---|---|---|
| compact | < 600 dp | Bottom bar | 16 dp | none | none |
| medium | 600–904 dp | Rail, collapsed | 24 dp | 640 dp | 760 dp |
| expanded | ≥ 905 dp | Rail, extended | 32 dp | 760 dp | 1040 dp |

**Column counts by class:**

| Grid | compact | medium | expanded |
|---|---|---|---|
| Body-type cards (S-05) | 2 | 3 | 4 |
| Car result grid (S-02) | 1 (list rows) | 2 | 3 |
| Quick actions (S-01) | 4 | 4 | 6 |
| Compare slots visible (S-04) | 2 | 3 | 4 |

**Heights by class:** Home hero 200 / 260 / 320 dp; Car Details gallery 280 / 360 / 420 dp.

**Two-pane:** Car Details splits into gallery-left / content-right at expanded only.

These live in `lib/app/theme/app_breakpoints.dart`. A screen never hard-codes a column count or a gutter — it asks `AppBreakpoints`.

> Prose and forms are capped and centred rather than stretched. A 1024 dp-wide contact form with 52 dp fields spanning the full width is the single most common tablet mistake.

---

## 3. Colour tokens

### 3.1 Core palette

| Token | Hex | Use |
|---|---|---|
| `bg` | `#000000` | App canvas |
| `bgElevated` | `#0C0C0E` | Sheets, app bar over scroll |
| `surface` | `#141416` | Cards, fields, list rows |
| `surfaceAlt` | `#1C1C1F` | Nested surfaces, unselected chips |
| `border` | `#27272A` | 1 dp hairlines, card outlines |
| `borderStrong` | `#3F3F46` | Dividers in tables, sheet handle |
| **`primary`** | **`#A3E635`** | All CTAs, active nav, selected chips, highlights |
| `primaryPressed` | `#8BC926` | Pressed state |
| `primaryMuted` | `#A3E6351F` | 12% fill behind selected items |
| `onPrimary` | `#07090A` | **Text/icons on green — near-black, never white** |
| **`accent`** | **`#E11D30`** | Logo slashes, speed streaks, destructive labels |
| `accentMuted` | `#E11D301F` | Destructive backgrounds |
| `textPrimary` | `#FFFFFF` | Headings, values |
| `textSecondary` | `#A1A1AA` | Supporting copy, labels |
| `textTertiary` | `#8E8E99` | Metadata, counts, placeholders |
| `success` | `#A3E635` | Same as primary |
| `warning` | `#F5A524` | Caution states |
| `error` | `#FF5A63` | **Error text — lighter than `accent`, see §3.4** |

> **Action:** `primary` and `accent` are specified as the closest reproducible values to the mockup. Before build, sample the exact hex from the final logo asset and update these two tokens only — everything else derives from them.

### 3.2 Gradients and texture

| Token | Definition | Use |
|---|---|---|
| `heroOverlay` | Linear, `#000000E6` → `#00000000`, top→bottom, 0–60% | Text legibility over car imagery |
| `carbonTexture` | 4 dp diagonal weave, `#FFFFFF08` over `bg` | App bar and hero backdrops only, never behind body text |
| `speedStreak` | 18° diagonal, `accent` → transparent, 2–4 dp strokes | Decorative. `Semantics(excludeSemantics: true)` |
| `evGlow` | Radial, `#A3E63526` → transparent, r 180 | EV & Hybrid hero only |

### 3.3 Semantic elevation (dark theme)

Dark UI reads depth through **surface lightness and hairlines**, not drop shadows.

| Level | Surface | Border | Shadow |
|---|---|---|---|
| 0 — canvas | `bg` | — | none |
| 1 — card | `surface` | 1 dp `border` | none |
| 2 — sheet/dialog | `bgElevated` | 1 dp `border` | `0 -8 24 #00000099` |
| 3 — primary CTA | `primary` | — | `0 4 16 #A3E63540` (glow) |

### 3.4 Contrast audit — measured, not assumed

| Pair | Ratio | WCAG AA | Verdict |
|---|---|---|---|
| `primary` #A3E635 on `bg` | **13.9:1** | Pass AAA | Safe at any size |
| `onPrimary` #07090A on `primary` | **13.5:1** | Pass AAA | Safe |
| `textPrimary` on `bg` | **21:1** | Pass AAA | Safe |
| `textSecondary` #A1A1AA on `bg` | **8.3:1** | Pass AAA | Safe |
| `textTertiary` #8E8E99 on `bg` | **6.2:1** | Pass AA | Safe |
| **`accent` #E11D30 on `bg`** | **4.4:1** | **FAILS** normal text (needs 4.5) | **Decoration and ≥18.66 dp bold only** |
| `error` #FF5A63 on `bg` | **6.9:1** | Pass AA | Use for all error copy |

**Two binding rules follow:**
1. **Never set body text in `accent`.** The "Logout" row, error messages and any red label at normal weight use `error` (#FF5A63). `accent` is reserved for the logo, streaks, and large bold display text.
2. **Colour is never the only signal.** The Compare table's "better value" highlight pairs green with a bold weight and a ▲ marker (TRD A-6).

---

## 4. Typography

**Family:** `Inter` (variable) for all UI. Fallback `SF Pro` (iOS) / `Roboto` (Android). Numerals: **tabular lining** for all prices, specs and counts so columns align in the Compare table.

| Style | Size / Line | Weight | Tracking | Use |
|---|---|---|---|---|
| `displayL` | 32 / 38 | 800 | −0.02em | Hero headline ("Find, Compare & Discover") |
| `h1` | 28 / 34 | 700 | −0.02em | Screen titles ("Explore Cars", "Contact Us") |
| `h2` | 24 / 30 | 700 | −0.01em | Section headers |
| `h3` | 20 / 26 | 600 | 0 | Card titles, car name on detail |
| `title` | 17 / 24 | 600 | 0 | List row titles, dialog titles |
| `bodyL` | 16 / 24 | 400 | 0 | Primary body copy |
| `bodyM` | 14 / 20 | 400 | 0 | Secondary copy, descriptions |
| `label` | 13 / 18 | 500 | 0 | Field labels, chips, buttons (small) |
| `button` | 15 / 20 | 600 | +0.01em | Button labels |
| `caption` | 12 / 16 | 400 | 0 | Metadata, review counts, helper text |
| `overline` | 11 / 14 | 600 | +0.08em | Badges, nav labels, "EX-SHOWROOM PRICE" |
| `priceL` | 22 / 28 | 700 | −0.01em | Detail price range |
| `priceM` | 15 / 20 | 600 | 0 | List row price |

**Scaling rule:** all text uses `MediaQuery.textScaler`, clamped to **1.0–2.0**. No `Text` inside a fixed-height box — use `minHeight` constraints so 200% scaling grows the container (TRD A-4).

---

## 5. Spacing, radius and sizing scale

### 5.1 Spacing

| Token | dp | Typical use |
|---|---|---|
| `s0` | 0 | — |
| `s1` | 4 | Icon↔badge, tight inline |
| `s2` | 8 | Icon↔label, chip gap |
| `s3` | 12 | List item gap, card inner padding (compact) |
| `s4` | **16** | Screen gutter, card inner padding (default) |
| `s5` | 20 | Sheet padding |
| `s6` | **24** | Block gap |
| `s7` | 32 | Section gap |
| `s8` | 40 | Hero top/bottom |
| `s9` | 48 | Large empty-state padding |
| `s10` | 64 | Splash/onboarding breathing room |

### 5.2 Radius

| Token | dp | Applies to |
|---|---|---|
| `rXs` | 6 | Badges, small tags |
| `rSm` | 8 | Thumbnails, chips (square variant) |
| `rMd` | **12** | Fields, buttons, cards (default) |
| `rLg` | 16 | Large cards, image containers |
| `rXl` | 20 | Bottom sheets (top corners only) |
| `rFull` | 999 | Pills, filter chips, hero CTA, avatars |

### 5.3 Sizing

| Token | dp | Use |
|---|---|---|
| `iconXs` | 16 | Inline meta icons |
| `iconSm` | 20 | Field leading icons, star rating |
| `iconMd` | **24** | App bar, nav, standard |
| `iconLg` | 32 | Quick-action tiles, step icons |
| `touchMin` | **48 × 48** | Every interactive element, no exceptions |
| `hairline` | 1 | Borders, dividers |
| `focusRing` | 1.5 | Focused field border |

---

## 6. Component specifications

### 6.1 App bar
Height **56**; `bg` with `carbonTexture`; bottom hairline `border` appears only once scrolled. Horizontal padding 16. Logo height 24, left-aligned (or centred when a back button is present). Leading/trailing icon buttons 24 dp icon in a 48×48 tap area; visually inset 12 dp. Title `h1` when the screen has no logo (Explore Cars, Contact Us, Saved Cars), left-aligned, with 8 dp below the bar.

### 6.2 Bottom navigation
Height **64** + bottom safe area. Background `bgElevated`, top hairline `#1F1F22`. Five equal items. Icon 24, label `overline` 11/14 w600, 4 dp gap. Active: icon and label `primary`. Inactive: `textTertiary`. No pill indicator — colour and a 2 dp top accent bar (24 dp wide, `primary`, radius full) mark the active tab. Badge for Compare count: 16 dp circle, `accent` fill, `onPrimary` text 10 w700, offset (+10, −6).

### 6.3 Buttons

| Variant | Height | Radius | Padding H | Fill | Label |
|---|---|---|---|---|---|
| Primary (hero) | 48 | `rFull` | 24 | `primary` + glow | `button` / `onPrimary` |
| Primary (form) | 52 | `rMd` | 24 | `primary` | `button` / `onPrimary` |
| Secondary | 48 | `rMd` | 20 | transparent, 1 dp `primary` | `button` / `primary` |
| Ghost | 44 | `rMd` | 16 | transparent | `button` / `textSecondary` |
| Destructive | 48 | `rMd` | 20 | `accentMuted` | `button` / `error` |
| Icon | 48×48 | `rFull` | — | transparent → `surfaceAlt` on press | icon 24 |

Full-width buttons span `screenPaddingH` to `screenPaddingH`. Disabled: 38% opacity, no glow. Pressed: `primaryPressed` + 0.98 scale over 100 ms.

### 6.4 Search field
Height **48**, radius `rMd`, fill `surface`, border 1 dp `border` → `primary` at 1.5 dp on focus. Leading search icon 20 at 14 dp inset, 10 dp gap to text. Trailing filter icon 20 in a 48 dp tap area. Placeholder `bodyM` / `textTertiary`. Clear button appears once non-empty.

### 6.5 Filter chip
Height **32**, radius `rFull`, padding H 14. Unselected: `surfaceAlt` fill, 1 dp `border`, `label`/`textSecondary`. Selected: `primary` fill, no border, `label`/`onPrimary`. Row scrolls horizontally with 8 dp gaps, 16 dp leading/trailing padding, and does **not** wrap.

### 6.6 Car list row (Explore, Saved)
Total height **88**, vertical padding 10, horizontal 12, `surface`, radius `rMd`, 12 dp between rows.

```
┌─────────────────────────────────────────────────┐
│ ┌──────────┐  Hyundai Creta                 ♡  │  ← title `title`, heart 48 tap
│ │  96×68   │  ₹11.00 – 20.15 Lakh              │  ← price `priceM` white
│ │  rSm     │  ★ 4.5 (12.6K)                    │  ← caption / textSecondary
│ └──────────┘                                    │
└─────────────────────────────────────────────────┘
  96      12            flex                  48
```
Image 96×68, radius `rSm`, `BoxFit.cover`, `surfaceAlt` placeholder. Text column gap 4. Title truncates to 1 line with ellipsis.

### 6.7 Car card (Home carousel)
Width **150**, image 150×100 radius `rLg` top, body padding 10, `surface`, radius `rLg`. Title `label` 1 line, price `caption`/`textSecondary`. Heart 32 dp overlay top-right of image, inset 6, on a `#00000066` scrim circle. Carousel: height 190, 12 dp gaps, 16 dp leading/trailing padding, `BouncingScrollPhysics`.

### 6.8 Quick-action tile (Home)
4 across: width `(screenW − 32 − 3×12) / 4`, aspect 1:1.15. `surface`, radius `rMd`, icon 32 centred with 8 dp above the `caption` label, 1 dp `border`. Icons tinted `primary`, except EV which uses `primary` at full saturation.

### 6.9 Spec table (Compare)
Outer container: 1 dp `primary` border, radius `rMd`, `surface` fill, clipped. Header row "Key Specs": height 40, `primaryMuted` fill, `label`/`primary`, padding H 14. Data rows: height **44**, bottom hairline `borderStrong` (omitted on last). Label column **38%** of width, `label`/`textSecondary`, left-aligned. Value columns split the remaining 62% equally, `label`/`textPrimary`, **centre-aligned, tabular numerals**. Winning cell: `textPrimary` at w700 plus a 12 dp ▲ in `primary`, 4 dp leading. Missing value: "—" in `textTertiary`.

### 6.10 Compare slot
Width `(screenW − 32 − 12) / 2`, height 132. `surface`, radius `rMd`, 1 dp `border`. Image 100 tall `BoxFit.contain` with 8 dp padding, name `label` 1 line centred, price `caption`/`textSecondary`. Remove control: 24 dp ✕ in a 40 dp tap area, top-right inset 4, `surfaceAlt` circle, `textSecondary` glyph. Empty slot: dashed 1 dp `borderStrong`, centred + icon 28 `primary`, label "Add car".

### 6.11 Body-type card
2 across, width `(screenW − 32 − 12) / 2`, aspect 1:0.86. `surface`, radius `rMd`. Silhouette image fills the top ~60% with 12 dp padding. Name `label`/`textPrimary`, count `caption`/`textSecondary` 2 dp below, chevron 16 `textTertiary` right-aligned. Padding 12.

### 6.12 Accordion (FAQs)
Collapsed header: height **52**, padding H 16, `surface`, radius `rMd`, question `bodyM`/`textPrimary`, chevron 20 `textSecondary` rotating 180° over 200 ms. Expanded header: `primary` fill, question `bodyM` w600/`onPrimary`. Body: `surfaceAlt`, padding 16, answer `bodyM`/`textSecondary` line-height 20. Items 12 dp apart. **Single-expand** — opening one closes the others.

### 6.13 Form field
Height **52** (single-line) / min 104 (multiline). `surface`, radius `rMd`, 1 dp `border` → 1.5 dp `primary` on focus → 1.5 dp `error` when invalid. Leading icon 20 at 16 dp inset, 12 dp gap. Text `bodyM`/`textPrimary`, placeholder `textTertiary`. Error text `caption`/`error`, 6 dp below, 16 dp indent. Fields 14 dp apart. Trailing affordances (password reveal) in a 48 dp tap area.

### 6.14 Step item (How It Works)
Number badge: 28 dp circle, `primary` fill, number `label` w700/`onPrimary`. 14 dp gap to a 24 dp icon, 14 dp gap to the text column. Title `title`, body `bodyM`/`textSecondary` 4 dp below. Items 24 dp apart, connected by a 1 dp `borderStrong` vertical rule running from badge to badge.

### 6.15 Range slider (Filters)
Track height 4, radius full, inactive `surfaceAlt`, active `primary`. Thumbs 20 dp circles, `primary` fill, 2 dp `bg` ring, 48 dp tap area. Value labels `label`/`textPrimary` above, left and right aligned to the track ends.

### 6.16 Bottom sheet
Top radius `rXl` (20), `bgElevated`, 1 dp top `border`. Drag handle 36×4, `borderStrong`, radius full, 12 dp from top, centred. Content padding 20 horizontal, 8 top, 20 + safe area bottom. Header row: title `h2` + 24 dp close ✕ in a 48 dp tap area. Scrim `#000000B3`. Max height 90% of the screen.

### 6.17 Badges and pills
Body-type / fuel badge: height 24, radius `rXs`, padding H 8, `primaryMuted` fill, `overline`/`primary`. Rating: ★ 14 `#F5A524` + value `caption` w600/`textPrimary` + count `caption`/`textTertiary`.

### 6.18 Skeletons
`surfaceAlt` base with a shimmer sweep `#FFFFFF0D`, 1200 ms, left→right. Shapes mirror real content geometry exactly — same heights, same radii — so there is no layout shift on load.

---

## 7. Screen spacing annotations

### S-01 Home
App bar 56 → hero 8 top. Hero: headline `displayL` 16 gutter, subcopy `bodyM`/`textSecondary` 8 below, CTA 24 below, hero image bleeds to the right edge (no gutter) and is 200 tall. 32 → quick-action row. 32 → "Popular Cars" header row (`h2` + "View All" `label`/`primary`), 16 → carousel. Bottom inset 64 + safe area.

### S-02 Explore
Title `h1` 16/8. 16 → search 48. 16 → chip row 32. 16 → count label `bodyM`/`textSecondary` on the left, Sort control on the right, same baseline. 12 → list. Rows 12 apart. Bottom inset 64 + safe area.

### S-03 Car Details
Gallery 280 tall, full-bleed, with a 1/12 counter pill (height 24, `#00000099`, radius full, inset 12 bottom-right) and overlaid back/favourite/share at 16 inset. Content starts 20 below. Name `h3`; badges 10 below; rating 10 below; price `priceL` 14 below with `overline` label 4 below that; 20 → tab bar (height 44, 2 dp `primary` indicator); 20 → key-spec strip (3 columns, each icon 24 + value `title` + label `caption`, dividers 1 dp `border`); 24 → tab content. Sticky bottom bar: height 72 incl. padding, `bgElevated`, top hairline, two buttons split 50/50 with a 12 dp gap and 16 dp gutters.

### S-04 Compare
Title `h1` 16/8. 16 → slot row (2 slots, 12 gap). 20 → spec table. 24 → bottom.

### S-05 Body Type
Title `h1`. 16 → 2-column grid, 12 dp gutters, 12 dp row gap.

### S-06 EV & Hybrid
Title `h1`. 12 → segmented control (height 36, radius full, `surfaceAlt` track, `primary` selected pill, 3 dp inset). 16 → hero glow block 140 tall. 16 → card list, 12 apart.

### S-07 About
Logo block 120 tall centred, 24 → headline `h2` centred, 12 → body `bodyM`/`textSecondary` centred, line-height 22, max width 320. 32 → pillar rows (icon 24 in a 40 dp `primaryMuted` rounded square, 14 gap, label `bodyM`), 14 apart.

### S-08 Contact
Title `h1`, 8 → subcopy `bodyM`/`textSecondary`. 24 → fields (52 each, 14 apart; message field 104). 24 → Send 52 full-width. 24 → contact rows (icon 20 + `bodyM`), 14 apart.

### S-09 FAQs / S-10 How It Works
FAQ: title `h1`, 20 → accordion list, items 12 apart.
How It Works: title `h1`, 24 → steps 24 apart, 32 → decorative car image, full-bleed, 160 tall.

### S-11 Login
Logo 32 from top, 32 → "Welcome Back" `h1` centred, 6 → subcopy `bodyM`/`textSecondary`. 28 → fields 14 apart. 10 → "Forgot Password?" `label`/`primary` right-aligned. 20 → Login 52. 20 → "or continue with" divider (hairline + 12 dp side padding around the label). 16 → social buttons 52, 12 apart, 1 dp `border`, logo 20 + 12 gap, label `button`/`textPrimary`. 24 → register prompt centred.

### S-12 Profile
Header block 140: avatar 72 circle with 2 dp `primary` ring and a 20 dp verified badge at the lower-right; name `h3` 12 below; email `bodyM`/`textSecondary` 2 below. 24 → menu rows (height 56, `surface`, radius `rMd`, icon 20 + 14 gap + label `bodyM` + chevron 16), 10 apart. Logout row uses `error` for icon and label.

### S-13 Saved Cars
Identical to S-02 rows; heart renders filled `primary`. Title `h1`, 16 → list.

### S-14 Filters
Sheet. Header "Filters" `h2` + ✕. 24 → group: label `title`, 12 → control. Groups 24 apart. Chip groups wrap with 8 dp run spacing. Footer: hairline above, 16 padding, Reset (secondary, 40% width) + Apply (primary, 60%) with a 12 dp gap, 52 tall.

---

## 8. Motion

| Token | Duration | Curve | Use |
|---|---|---|---|
| `fast` | 120 ms | `easeOut` | Press feedback, ripples |
| `base` | 220 ms | `easeOutCubic` | Chip select, accordion, toggles |
| `slow` | 320 ms | `easeInOutCubic` | Page transitions, sheets |
| `shimmer` | 1200 ms | `linear`, loop | Skeletons |

Page transitions: horizontal slide (24 dp travel) + fade. Tab switches: cross-fade only, no slide. Card → detail: shared-element transition on the car image. Sheets: slide up from the bottom with the scrim fading in parallel.

**All decorative motion is disabled when `MediaQuery.disableAnimations` is true.**

---

## 9. Imagery rules

| Rule | Specification |
|---|---|
| Aspect | Thumbnails 3:2; detail gallery 16:9; body-type silhouettes 2:1 |
| Fit | `cover` for thumbnails and hero, `contain` for compare slots and silhouettes |
| Placeholder | `surfaceAlt` block at the exact final geometry — never a spinner, never a layout shift |
| Failure | `surfaceAlt` + 24 dp car glyph in `textTertiary`; never a broken-image icon |
| Delivery | WebP, served at 1×/2×/3× via a width query param; request the display width, never full-res |
| Treatment | Cars sit on transparent or dark backgrounds; a subtle `#A3E63514` ground glow is permitted on hero shots |

---

## 10. Iconography

Line icons, **2 dp stroke, 24 dp grid, round caps and joins**. One family throughout (Lucide or Phosphor Regular). Filled variants are used only for the active bottom-nav item and a saved heart. Never mix families. Brand logos (Google, Apple) are the official marks at their required clear space.

---

## 11. Content and copy rules

| Rule | Example |
|---|---|
| Prices always carry their basis | `₹11.00 – 20.15 Lakh` with `EX-SHOWROOM PRICE` beneath |
| Lakh to 2 decimals, always | `₹8.15 Lakh`, not `₹8.1 Lakh` |
| Counts abbreviate above 1,000 | `12.6K`, not `12,684`, in list rows; full value on detail |
| Ranges use an en dash with spaces | `₹11.00 – 20.15 Lakh` |
| Empty values render an em dash | `—`, never `N/A` or blank |
| Sentence case for all UI copy | "Add to saved", not "Add To Saved" |
| Errors state the fix | "Enter a 10-digit mobile number", not "Invalid input" |

---

## 12. Implementation notes for Flutter

1. Tokens live in `lib/app/theme/` as `AppColors`, `AppSpacing`, `AppRadius`, `AppTypography` — plain `abstract final class` holders with `static const` fields. **No magic numbers in widget files.**
2. Build a real `ThemeData` (`colorScheme`, `textTheme`, `inputDecorationTheme`, `filledButtonTheme`, `navigationBarTheme`) so Material defaults never leak through.
3. Every component in §6 is a widget in `core/widgets/` with a golden test at 360 dp and 430 dp, at 1.0× and 2.0× text scale.
4. Spacing is applied with `Gap(AppSpacing.s4)` or `Padding`, never `SizedBox(height: 16)` scattered inline.
5. Dark-only in MVP, but tokens are defined through `ColorScheme.dark()` so a light theme is a token swap, not a rewrite.
6. Verify the 360 dp layout for every screen before marking it done — the Compare table and the 4-up quick actions are the two that break first.
