# Quotation feature verification
2026-10-22, codex/005-quotation-requests. User chose priced PDF after staff preparation/review. Spec Kit specification, 8/8 quality checklist, research, design/contracts/tasks and consistency review completed; hooks absent. Preview shown before UI implementation.

## Implemented workflow
- Customer Request quotation action on the existing car/configurator panel; required phone/email/contact consent, validation/retry key and persisted confirmation popup.
- Dedicated sales-only Requested quotations menu and paginated row list with vehicle/variant/colour snapshot, contact details, status and actions. Personal telephone/email contact is staff initiated.
- Staff preparation, review and creation of immutable priced INR quotation revisions; historical PDF bytes/hash retained privately. Editing a previous revision copies only editable fields. Server computes paise totals and checks current identity/version atomically with audit.
- Public replay/conflict checks, persistent contact quota, no public request lookup or PDF route, private no-store downloads and server-only PDF filenames.
- Additive request/revision/throttle migration; licensed Noto Sans font packaged with its OFL, PDFKit/fontkit declared in API and function manifests. Font SHA256: b85c38ecea8a7cfb39c24e395a4007474fa5a4fc864f6ee33309eb4948d232d5. Source: https://github.com/notofonts/noto-fonts/tree/main/hinted/ttf/NotoSans . Customer source PDF and banking/customer details were not copied to repository/fixtures/defaults.

## Results
| Check | Result |
|---|---|
| Initial targeted quotation scenarios |11 passed (9 API, desktop/mobile full workflow), run85bf5543-1d15-43d6-8bb6-0689ea56109b |
| API suites |445 passed,9suites |
| Real PostgreSQL suites |38 passed,4suites; includes request concurrency/quota, revision concurrency, exact totals, audit rollback, current actor/status and corrupted-file denial |
| API/web/E2E typechecks |Passed |
| UI source integrity |86 original files preserved,6 recorded corrections (including earlier four),2 explicit additions. Existing CSS/design tokens unchanged; original capture/history retained |
| PDF validation |Synthetic normal quote1page, exact INR10,85,000.50; long quote20rows/5pages; parsed all rows/footer counts and checked character bounds; rendered and visually inspected |
| Final full regression |146 passed,0failed,0skipped,0flaky; retries disabled;28API+59desktop+59mobile;8.6minutes;run ef86899b-4c79-4bed-9db1-e84cd976ccdc |

Final full report: [HTML](D:/car/.cache/e2e/ef86899b-4c79-4bed-9db1-e84cd976ccdc/report/index.html), [JSON](D:/car/.cache/e2e/ef86899b-4c79-4bed-9db1-e84cd976ccdc/summary.json), [owned-service/schema cleanup](D:/car/.cache/e2e/ef86899b-4c79-4bed-9db1-e84cd976ccdc/lifecycle.json). Screenshot evidence for the customer popup/admin row list/review is retained for both devices under that run's results directory. Owned API/Next/schema/PostgreSQL processes were cleaned up and fixture password files removed. Existing unrelated work was preserved.

Post-run formatting touched only new feature source/tests, followed by successful type/source-integrity checks. The terms-heading keep-together layout adjustment was separately rendered and checked against the final normal/long PDF character bounds; it does not change the financial workflow.

An initial broad run was stopped via its verified owned Playwright child after37passes so the final run includes second-revision prefill/download verification and final request-key safeguards. Its API/Next/schema/PostgreSQL cleanup completed. It is not counted as a successful complete run.

## Operational boundaries
No production migration, customer import, personal contact delivery, payment collection or deployment. Apply the reviewed additive migration and regenerate the client before starting updated API instances. Package apps/api/assets/fonts with the runtime; Docker already copies the API directory and function build now copies the asset folder. The feature's versioned quote limit is INR2crore,20line items and2MiB per PDF. Layout is English first; unsupported glyphs return a validation error requesting transliteration instead of silently losing text. Seller/customer name/location and pricing/terms are staff-entered; no bank details or automatic tax assumptions. Contact quota is persistent, while general network-level anti-abuse/monitoring/retention remains an operational responsibility. Historical revisions remain readable after expiry, with their original validity shown.

The installed Windows Prisma engine is locked by an existing process: generation updated the client code/types but reported an engine DLL replacement error. No unrelated process was stopped. Fresh generation in .cache/quotation-generate succeeded and its engine SHA256 matches the installed engine. Successful isolated migration/API/E2E/database execution verifies current model access; a clean generation before production startup remains required.

## HTTP LAN quotation fix
The customer form now falls back from secure-context-only crypto.randomUUID to a UUID v4 built with crypto.getRandomValues. Key creation runs inside the submission error handler, and unchanged retries retain their key. No visual changes.

Verified through the running Wi-Fi HTTP URL: isSecureContext=false, randomUUID=undefined, getRandomValues=function; a real quotation persisted successfully without browser runtime errors. Added desktop/mobile regression coverage for the unavailable API, valid UUID v4 keys, and repeat submissions producing one database row. Both tests passed (run 73f6b1b2-70c3-4c1f-8d91-81021f28bdd0). Web/E2E typechecks and UI source integrity passed. The complete 146-test suite was not rerun for this focused fix.


## Reference model revision - 2026-10-23
The earlier exclusion of sample banking/corporate defaults is superseded by the operator's explicit selection to reuse those details. Only the company name, addresses, bank credentials, registration identifiers and logo were extracted; customer data and source car prices are not application defaults. The source car photo is confined to the illustrative preview, not reused on other inventory.

Template v2 implements the two-column sample model, optional staff car-photo upload, reviewed bank/registration fields and company footer. Image input is restricted/re-encoded; no URL fetch or payment execution. Existing revision PDF bytes remain immutable. No database migration is needed for these optional JSON snapshot fields.

Validation: 21 quotation API unit tests passed; API compilation, web/E2E typechecks and source-integrity check passed. Final desktop/mobile staff preparation-review-second-revision-download tests both passed in run 0878da76-281b-4998-8fce-445d18d3955f; owned schema/services/PostgreSQL cleaned up. Initial run 377cc5a7-f304-4b18-8257-17d577c1d863 exposed an exact-label lookup issue on a prefilled textarea; explicit accessible field labels fixed it. The complete regression suite was not rerun for this scoped revision.

Rendered and visually inspected the one-page reference-style preview (total INR37,01,301.00), standard quote and all five pages of a long 20-item synthetic quote; checked page borders/character bounds and no clipped content. Preview uses a synthetic customer and demonstrates staff-entered source example amounts. Live local admin login, preserved requests, prefilled business fields and photo input also verified. The existing local database is retained. Staff must sign in again after API session-key refresh. No deployment, merge, push or customer contact delivery.

Additional bold font SHA256: c976e4b1b99edc88775377fcc21692ca4bfa46b6d6ca6522bfda505b28ff9d6a (Noto Sans Bold, same upstream OFL licence).


## Reusable common settings - 2026-10-23
Implemented persisted company-wide settings and an editable dialog in Requested quotations. Profiles contain issuer/company/contact/banking/registration/terms/validity only. Fresh drafts fetch them from the API, while explicit Apply saved common details supports previous revisions without altering customer/car/price/photo context or stored PDF bytes. Bootstrap business values were moved from the web bundle source into the guarded API workflow.

Validation: all449 API tests passed (9suites), all40 real PostgreSQL tests passed (4suites), and3 focused Playwright checks passed in run b6c3546a-8206-476a-a572-6ef8e8ab14d7 (API permissions/strict input/concurrent settings save plus desktop/mobile save-edit-reload-reuse/old-PDF preservation). All owned test schemas/services/PostgreSQL processes were cleaned up. API/web/E2E typechecks, UI integrity and whitespace checks passed. Full browser regression was not rerun. Initial sandbox API run failed due blocked loopback/junction operations; rerun with local permissions passed all tests.

Additive migration 20261023000000_quotation_settings was applied only to the existing isolated localhost preview after validating its owned database/schema. Existing requests and login configuration retained. Live local shared-details editor verified without saving synthetic settings or changing requests. The new migration is still required for other environments; no production database change, deployment, push or merge.

The previously noted Windows Prisma DLL lock remains: normal generation updated client models/types but could not replace the locked engine. Fresh cache generation succeeded and its engine hash matches the installed engine; database/API/Playwright runs confirm the new model is usable. A clean normal generation is required before production startup.


## Option 2 PDF design - 2026-10-23
Replaced the renderer with the new supplied model: navy company header, blue cost table with separate inclusions column/alternating rows, highlighted total, customer/vehicle/delivery cards, payment-and-terms panels and company/footer details. New revisions are templateVersion3. Shared settings, staff price review, exact integer paise totals, optional validated photo and historical stored PDF bytes are preserved. No UI source or schema migration changes in this follow-up.

Visually inspected the final one-page preview and all4pages of the long20-item fixture. Confirmed the preview total INR37,01,301.00 and all long-quote text within margins; repeated headings/page numbering render without blank footer pages or clipping. Source font warnings/unsupported source rupee glyph were not copied; amounts are explicitly INR and use the embedded licensed fonts. Company/customer/price values remain dynamic.

21quotation unit tests passed; API compilation/E2E typecheck, UI integrity and whitespace checks passed. Both desktop/mobile staff generation-review-second-revision-download checks passed in run2905ece1-aa04-4553-b9cf-89cf0f076815; owned test services/schema/PostgreSQL cleaned up. Broader suites were not rerun for this renderer-only change.

Updated only the existing local API and retained its database, saved settings and login configuration. New PDFs use Option2; previously downloaded/stored revisions remain unchanged. No production migration, deployment, push or merge. Final preview: output/pdf/quotation-option-2-preview.pdf.
