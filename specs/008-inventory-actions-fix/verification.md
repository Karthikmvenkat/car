# Admin inventory action repairs

Verified 25 October 2026 for the reported Add car brand / Delete car failures.

## Findings and changes

- Brands & Models rendered a read-only records table and allowed-brand selector, with no brand creation form. Added a role-aware Add brand form using the existing POST /brands endpoint and existing styles. Successful creation refreshes the table/selector. Staff explicitly selects the brand in the allowed list before it appears in Add Car; creation does not enable every brand.
- Brand names are trimmed/bounded, slugs are validated and duplicate unique-key failures return a useful HTTP 409 rather than HTTP 500.
- Vehicle Inventory had no Delete action despite an existing protected endpoint. Added a confirmed, role-aware delete action with pending, success and error feedback.
- The private inventory query excluded vehicles without colours or pipeline jobs. Removed that exclusion so ordinary legacy vehicles can also be managed. Public visibility rules are unchanged; the existing 200-row query bound remains.
- Deletion refuses a currently running asset job. Foreign-key protection for customer enquiries/test drives now returns an actionable HTTP 409 advising staff to unpublish from Review. Existing customer records are not removed to force deletion. Immutable quotation snapshots/PDF storage have no vehicle foreign key and remain retained.

## Verification

- API and frontend TypeScript compilation passed.
- All 474 API tests across 12 suites passed, including five new inventory action service cases. The initial sandbox run could not access loopback HTTP; the same suite passed with local networking permitted. Evidence: .cache/inventory-actions-unit-results.json.
- Desktop and mobile real-browser checks on the existing isolated local preview passed: create/refresh, duplicate message, explicit allowed-brand selection reaching Add Car, deletion cancellation, customer-enquiry protection, deletion/reload, retained quotation request. Only owned synthetic records were removed; prior allowed-brand values were restored.
- New reusable e2e/inventory-actions.browser.spec.ts passed on desktop Chromium and mobile Chromium against a fresh disposable PostgreSQL database: 2 passed, zero retries. Run 531fe6e3-e409-4d61-a2b4-c41cbd594d00. Harness confirmed owned services stopped and schema removed; disposable database stopped.
- UI source integrity passed: 78 original files preserved, 14 recorded corrections, 7 recorded additions across the existing feature history. The original baseline was not rewritten.
- Updated the existing local preview source copy and compiled API (api-v7); it remains running at http://192.168.0.4:57319. No production migration, hosting change, merge or push was performed.

The UI regression checks retained a quotation request after deletion; they did not regenerate or compare all historical PDF bytes. Earlier immutable PDF coverage remains in the quotation suite. No full-site browser-suite rerun is claimed for this focused fix.
