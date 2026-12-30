# PrimeDrive4U — Mobile App Documentation

Planning set for the **PrimeDrive4U** Flutter app (Android + iOS), a car discovery and comparison platform for the Indian market.

Read in order — each document depends on the ones before it.

| # | Document | Covers |
|---|---|---|
| 01 | [Product Requirements](01-prd.md) | Scope, personas, per-screen functional requirements, metrics, compliance, risks |
| 02 | [Technical Requirements](02-technical-requirements.md) | Flutter architecture, stack choices, API contract, auth, offline, performance, security, testing, CI |
| 03 | [App Flow](03-app-flow.md) | Navigation model, route table, core journeys, state matrix, deep links |
| 04 | [UI/UX Design & Spacing](04-ui-ux-design-spec.md) | Design tokens, grid, typography, per-component dp specs, per-screen spacing, motion, contrast audit |
| 05 | [Backend Schema](05-backend-schema.md) | Gap analysis, Prisma models, API shapes, indexing, seed requirements, migration plan |
| 06 | [Implementation Plan](06-implementation-plan.md) | Phases, tasks, estimates, definition of done, risk register, next actions |

## The two findings that matter most

**1. The existing backend is marketplace-shaped; the app is catalog-shaped.**
`Vehicle` models an individual physical car (mileage, condition, SOLD, vendor). The app browses *model lines* with price ranges, variants, ratings and aligned spec comparison. Document 05 adds a catalog layer alongside the inventory layer rather than distorting either.

**2. Content is the critical path, not code.**
A credible MVP needs ~126 models, ~600 variants, ~24,000 spec values and ~630 licensed images. That work must start in week 1 and run in parallel, or the app ships empty.

## Open questions blocking approval

1. Catalog data sourced manually or licensed from a provider?
2. Does "Compare List" mean saved comparisons or the current one?
3. Do enquiries attach to a model line or a specific variant?
4. Is on-road price in MVP scope?
5. Who moderates user reviews?
