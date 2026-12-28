# Verification — location management and multi-location cars

Verified 26 October 2026.

## Implemented

- Admin Locations menu with create/edit, active state, strict validation, version conflicts, persisted role/status checks, duplicate protection and transactional auditing.
- Active public location picker with pin, remembered selection, refresh after administration/focus, stale-response protection and responsive header layout. All locations is the default. No reference-image city was fabricated as a real branch.
- Public homepage/browse requests are scoped by selected location and retain the existing publication/availability boundary. Switching location clears obsolete pagination while keeping explicit browse filters visible; homepage search inputs reset for the new location.
- New configurator cars require one or multiple active locations. Review supports safe reassignment. Legacy primary-location create/update stays synchronized; the migration backfills old primary assignments without deleting them.
- Public car details expose minimal active location names. Inactive locations are removed from the public picker and rejected for new assignments/filter IDs. Historic assignments remain stored; deactivating a place is not an implicit deletion/unpublication of its cars.

## Checks

- API, frontend and E2E TypeScript compilation passed. Fresh Prisma client generation in an isolated cache succeeded and matched the installed engine. Normal Windows generation updated the model bindings but encountered the previously observed locked engine-DLL rename; real database/API tests confirmed usable bindings.
- Full API suite: 489 passed in 13 suites. Two additional focused cases were added subsequently; final locations suite: 17 passed, covering raw validation, control characters, active assignment policy and legacy compatibility.
- Real PostgreSQL regression: 51 passed in 7 suites, including concurrent create/update, current-role/status checks and audit rollback. Disposable database/schema cleanup confirmed.
- Full Playwright run 235e0395-98a9-4e56-9879-e4985297ad08: 162 passed, two quotation tests failed because substring email locators also selected the LAN-quotation test record. Application submission persisted correctly. Updated those test locators to exact email matching rather than changing application behavior.
- Final focused run be95ccf3-674d-4861-ad73-675152306900: 13 passed, zero retries, 1.8 minutes. Includes both previously failing quotation workflows, public/API location permissions and visibility, concurrent assignments, legacy single-location create/update, complete desktop/mobile location creation and multiple-location car creation, review changes, persisted filtering, pagination reset with retained make filter, and deactivation. Owned schema/services removed and disposable database stopped.
- Production static build succeeded in an isolated source copy, including /admin/locations. Evidence: .cache/locations-production-result.json and its referenced build.log. Private environment files were not copied, and placeholder public API URLs were used for this build check; it is not a deployed release.
- Existing local preview: readonly desktop/mobile browser checks passed for header picker, Locations form, empty setup guidance in Add Car and no document-width overflow/runtime errors. Screenshots inspected in .cache/local-preview/locations-*.png.
- Original UI baseline preserved. Final correction manifest/checker pass: 50 original files, 42 recorded corrections, 14 recorded additions across feature history.

## Local rollout and data

An ignored local PostgreSQL backup was saved before applying the additive migration to the verified loopback preview only. At that point there was one existing car and zero locations. That car was retained; no synthetic locations/cars were seeded into the persistent preview. Browser writes used fresh isolated test schemas. Brands, customers, enquiries, bookings, settings and quotation history were not cleared.

The final local API is compiled in .cache/local-preview/api-v10; the verified preview source copy was refreshed and its owned API process restarted. Website: http://10.168.68.112:57319. No cloud/production migration, purchase, DNS change, merge or push was performed.

## Operator setup

1. Open Admin → Locations and add the real places served, for example Trichy; leave Active enabled. City defaults to the location name if omitted. Addresses/state are optional.
2. In Add Vehicle, select one or more Available locations before saving.
3. For an existing car, open Inventory → Review → Car locations and save the selected places.
4. Customers choose their place in the website header to view matching cars. Select All locations to remove the geographic filter.
