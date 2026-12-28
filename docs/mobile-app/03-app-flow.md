# PrimeDrive4U — App Flow

| Field | Value |
|---|---|
| Document | 03 of 06 — Application Flow |
| Status | Draft v1.0 |
| Date | 2026-12-28 |
| Depends on | 01-prd.md, 02-technical-requirements.md |

---

## 1. Navigation model

Five root destinations, each owning an independent navigation stack (`go_router` `StatefulShellRoute`). The chrome adapts: a **persistent bottom tab bar** on compact widths (< 600 dp), and a **NavigationRail** on medium and expanded widths — collapsed at 600–904 dp, extended with labels at ≥ 905 dp. Branch stacks are preserved across switches on every form factor. Content screens (About, FAQ, How It Works, Contact) live in a **drawer** opened from Home, and push onto the active stack.

```
                        ┌─────────── App Shell ───────────┐
                        │   Bottom Nav (always visible)   │
                        └─────────────────────────────────┘
   ┌──────────┬──────────┬───────────┬──────────┬──────────┐
   │   Home   │ Explore  │  Compare  │  Saved   │ Profile  │
   │  (S-01)  │  (S-02)  │  (S-04)   │  (S-13)  │  (S-12)  │
   └────┬─────┴────┬─────┴─────┬─────┴────┬─────┴────┬─────┘
        │          │           │          │          │
   ┌────▼────┐ ┌───▼────┐  ┌───▼────┐ ┌───▼────┐ ┌───▼──────┐
   │ Drawer  │ │Filters │  │Car     │ │Car     │ │Settings  │
   │ Body    │ │(S-14)  │  │Picker  │ │Details │ │Enquiries │
   │ Type    │ │Car     │  │Car     │ │        │ │Help      │
   │ EV/Hyb  │ │Details │  │Details │ │        │ │          │
   │ About   │ │(S-03)  │  │        │ │        │ │          │
   │ FAQ     │ │        │  │        │ │        │ │          │
   │ HowWorks│ │        │  │        │ │        │ │          │
   │ Contact │ │        │  │        │ │        │ │          │
   └─────────┘ └────────┘  └────────┘ └────────┘ └──────────┘

   Modal (outside shell): Login/Register (S-11), Image Gallery, Filters sheet
```

**Bottom nav is hidden** on: Login/Register, full-screen image gallery, and the Filters sheet.

---

## 2. Route table

| Route | Screen | Auth | Presentation |
|---|---|---|---|
| `/` | S-01 Home | guest | tab root |
| `/explore` | S-02 Explore Cars | guest | tab root |
| `/explore/filters` | S-14 Filters | guest | bottom sheet, full-height |
| `/car/:slug` | S-03 Car Details | guest | push |
| `/car/:slug/gallery/:index` | Image Gallery | guest | fullscreen modal |
| `/compare` | S-04 Compare Cars | guest | tab root |
| `/compare/picker` | Car Picker | guest | bottom sheet |
| `/body-types` | S-05 Body Type | guest | push |
| `/ev-hybrid` | S-06 EV & Hybrid | guest | push |
| `/saved` | S-13 Saved Cars | guest* | tab root |
| `/profile` | S-12 Profile | guest* | tab root |
| `/login` | S-11 Login | — | fullscreen modal |
| `/register` | Register | — | push from login |
| `/forgot-password` | Forgot Password | — | push from login |
| `/about` | S-07 About Us | guest | push |
| `/contact` | S-08 Contact Us | guest | push |
| `/faqs` | S-09 FAQs | guest | push |
| `/how-it-works` | S-10 How It Works | guest | push |
| `/profile/enquiries` | My Enquiries | **required** | push |
| `/profile/settings` | App Settings | guest | push |
| `/profile/notifications` | Notification Settings | **required** | push |

`guest*` — renders a sign-in prompt in place of content when unauthenticated, rather than redirecting.

---

## 3. Core journeys

### 3.1 First launch (cold, no account)

```
Splash (≤800ms, logo + brand)
  │
  ├─► fetch /app/config ──► force-update required? ──► Blocking update screen
  │
  ├─► no cached catalog? ──► prefetch popular + body types in background
  │
  ▼
Home (S-01)  ── guest session, full browse available
```

No onboarding carousel and no forced sign-up. The PRD's guest-first rule (FR-11.6) means the user reaches value before any friction.

### 3.2 Discovery → Detail (primary journey)

```
Home ──tap "Explore Cars"──► Explore (S-02)
Home ──tap Popular card ───► Car Details (S-03)
Home ──tap "Body Type" ────► Body Types (S-05) ──tap SUV──► Explore (filtered)
Home ──tap "EV & Hybrid" ──► EV/Hybrid (S-06) ──tap card──► Car Details

Explore ──search / chip / filter──► result list ──tap row──► Car Details
```

**Explore filter state** is held in a single `ExploreQuery` object (query, chip, sort, filters, cursor). Changing any field resets the cursor and refetches. The query survives tab switches but resets on app restart.

### 3.3 Compare (signature journey)

```
Car Details ──tap "Compare"──┐
Explore row ──long-press ────┤
Saved row ──"Compare" ───────┤
                             ▼
             ┌─────────────────────────────────┐
             │ slots < 4 ? add : show "Replace │
             │ which car?" picker              │
             └───────────┬─────────────────────┘
                         ▼
             Toast: "Added to compare (2/4)"  [View]
                         │
                         ▼
             Compare tab (S-04) — badge on tab icon
```

**Rules:**
- Minimum 2 to render the table; with 1 selected show "Add one more car to compare".
- Maximum 4. Attempting a 5th prompts replacement.
- Selection persists in Drift across restarts (FR-04.7).
- Removing a slot re-renders immediately; dropping below 2 returns to the empty-state prompt.
- Spec rows are driven by the **canonical spec key set** — if a car lacks a value the cell renders "—", never collapsing the row and never misaligning columns.

### 3.4 Save / shortlist, including guest merge

```
Tap ♡ (guest)
  └─► save to local Drift table, heart fills immediately (optimistic)
      └─► no auth prompt on first save — do not interrupt discovery

Tap ♡ (guest, 3rd save)
  └─► save + soft prompt: "Sign in to keep your shortlist across devices"
      [Not now] [Sign in]

Sign in (any entry point)
  └─► POST /saved-cars/merge { localIds[] }
      └─► server unions local + remote, returns canonical list
          └─► local table replaced with server truth
```

Merge is union, never overwrite. A conflict (saved locally, deleted remotely) resolves as **saved**.

### 3.5 Authentication

```
Gated action (Enquire / Review / My Enquiries / Notification Settings)
  │
  ▼
/login (fullscreen modal, with `returnTo` route stored)
  │
  ├─ Email + password ──► POST /auth/login ──┐
  ├─ Continue with Google ──► /auth/google ──┤
  ├─ Continue with Apple ──► /auth/apple ────┤  (iOS only, mandatory)
  └─ Register ──► /auth/register ────────────┤
                                             ▼
                              tokens → secure storage
                                             │
                              saved-cars merge (3.4)
                                             │
                              pop modal → resume `returnTo`
```

Failure paths: invalid credentials → inline field error, no screen change. Network failure → banner + Retry, form state preserved. Cancelled social sign-in → silent return, no error toast.

### 3.6 Enquiry / Contact

```
Car Details ──"Enquire"──► auth check ──► Enquiry form (prefilled from profile)
Drawer ──"Contact Us"──► S-08 (open to all, no auth)

Submit ──► online?  ──yes──► POST ──► success screen + "We'll be in touch"
             └──no──► queued in outbox ──► "Saved — we'll send this when you're back online"
                                            └─► connectivity returns ──► auto-send ──► local notification
```

### 3.7 Session expiry (background)

```
Any request ──► 401
  └─► refresh single-flight
       ├─ success ──► retry original, user sees nothing
       └─ failure ──► clear session, keep local saves,
                      next gated action routes to /login
```

The user is **never** logged out mid-browse with a disruptive dialog.

---

## 4. Screen state matrix

Every data-backed screen implements all five states. This is a build requirement, not a suggestion.

| Screen | Loading | Empty | Error | Offline | Success |
|---|---|---|---|---|---|
| Home | Skeleton hero + 3 shimmer cards | — (always has content) | Retry banner, cached below | Cached + banner | Full |
| Explore | 6 shimmer rows | "No cars match" + Clear filters | Inline retry | Cached page 1 + banner | Paged list |
| Car Details | Shimmer gallery + blocks | — | Full-screen retry | Cached detail + banner | Tabs |
| Compare | Shimmer table | "Add 2 cars to compare" + Browse | Retry | Works fully (local) | Table |
| Body Types | Shimmer grid | — | Retry | Cached | Grid |
| EV/Hybrid | Shimmer cards | "None in this filter" | Retry | Cached | List |
| Saved | Shimmer rows | "No saved cars yet" + Explore | Retry | Local truth | List |
| FAQs | Shimmer accordions | "No FAQs" | Retry | Cached | Accordion |
| Profile | Shimmer header | Signed-out prompt | Retry | Cached profile | Menu |
| Reviews | Shimmer list | "No reviews yet" + Write one | Retry | Cached page 1 | Paged |

---

## 5. Back-button and gesture behaviour

| Context | Android back | iOS swipe |
|---|---|---|
| Tab root, not Home | Switch to Home tab | n/a |
| Home tab root | Confirm-exit snackbar ("Press back again to exit") | n/a |
| Pushed screen | Pop | Pop |
| Bottom sheet / modal | Dismiss | Drag-down dismiss |
| Filters sheet with unsaved changes | Confirm discard | Confirm discard |
| Login modal | Dismiss, cancel the gated action | Dismiss |
| Image gallery | Close gallery | Drag-down to close |

Deep nav stacks are preserved per tab across tab switches.

---

## 6. Deep links

Scheme `primedrive4u://` and universal/app links on `https://primedrive4u.com`.

| Link | Destination | Unauthenticated |
|---|---|---|
| `/car/:slug` | Car Details | Opens |
| `/compare?ids=a,b,c` | Compare, pre-populated | Opens |
| `/explore?body=suv&fuel=electric` | Explore, filters applied | Opens |
| `/ev-hybrid` | EV & Hybrid | Opens |
| `/profile/enquiries` | My Enquiries | Routes to login, then resumes |

Unknown or malformed links fall back to Home rather than erroring. Link params are validated against known enums before routing (TRD S-7).

---

## 7. Notification flows

| Trigger | Payload | Tap action |
|---|---|---|
| New car launched in a saved brand | `{type: "launch", slug}` | Car Details |
| Price change on a saved car | `{type: "price", slug}` | Car Details |
| Enquiry response | `{type: "enquiry", id}` | My Enquiries |
| Editorial / promo | `{type: "url", path}` | Validated in-app route |

Permission is requested **contextually** — on the first save, or from Notification Settings — never on first launch.

---

## 8. Flow-level acceptance criteria

1. A new user reaches a Car Details screen within 3 taps of cold start.
2. A comparison of 2 cars is achievable in ≤ 6 taps from Home.
3. No screen in the guest journey presents a sign-in wall.
4. Killing the app mid-comparison and relaunching restores the same comparison.
5. Airplane mode after a warm start leaves Home, Explore, Car Details, Saved and Compare usable.
6. Signing in after guest-saving 3 cars results in exactly those 3 cars server-side.
7. Every error state offers a way forward — retry, clear filters, or go back.
