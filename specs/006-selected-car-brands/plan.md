# Implementation plan
1. Add singleton VehicleBrandSelection model/migration, a strict DTO and versioned private GET/POST /brands/vehicle-selection. Keep the existing public brand endpoints unchanged.
2. Add the selection dialog in Brands & Models; replace the Add Car make source with the saved list and remove Other make. Preserve original UI styles and record the two source changes plus one added component in ui-changes.json.
3. Enforce the allowlist at configurator and legacy create admission. Existing inventory editing/publication remains unchanged.
4. Verify role boundaries, raw input validation, concurrent saves, persistence, audit rollback, dropdown/reload/empty-state behaviour, selected-create success, unselected rejection and no unwanted brand creation.
5. Apply the additive migration only to the owned local preview and update its API/web copies. Production requires the reviewed migration and a clean Prisma generation before deployment.
