# Admin locations and multiple car locations

User request: show a location picker like the supplied Trichy screenshot on the public homepage; manage available locations in the backend; choose one or multiple locations when adding a car.

## Requirements and decisions

- Inventory managers/admins manage named locations at Admin → Locations. Optional city/address/state details, India defaults, active/deactivated state, versioned edits and atomic audits. Deactivation retains history and assignments; no location hard-delete UI is introduced.
- Public picker uses active locations from the backend. Start at All locations, remember the visitor's choice locally, refresh location lists after staff saves and on focus, and support desktop/mobile with the existing Chakra Associates theme. No location detection, maps API or hard-coded Trichy record.
- Selected location scopes public homepage/browse vehicle data. Unknown/inactive filter IDs fail closed, and all existing AVAILABLE + PUBLISHED visibility rules remain enforced. A multi-location car appears once per result set.
- New configurator car creation requires one to fifty distinct active location IDs, with the frontend offering checkboxes. No selection or unavailable IDs are rejected. Existing single-location API compatibility remains; a supplied legacy location is validated and synchronized.
- Staff can revise assignments from the car Review page with a stale-update check. Deactivated locations cannot be newly assigned. Customer-facing car details show active availability locations.
- Add a many-to-many relation while retaining the old primary location field. Migration backfills existing primary assignments; no existing car, brand, enquiry, booking or quotation is removed.
- Deploy/migrate only the existing guarded local preview and fresh isolated test databases. Preserve the user's local inventory as it exists at deployment; never seed test cars into the persistent preview. No cloud deployment or production database access is authorized by this work.

## Contracts

- GET /api/locations: active id/name/city only, public, no-store.
- GET /api/locations/admin: inventory roles only, editable fields and version, private/no-store.
- POST /api/locations and PUT /api/locations/:id: inventory roles; strict raw DTOs, expectedVersion, normalized bounded names and case-insensitive duplicate protection; concurrent or stale changes return 409. Recheck current persisted role/status inside the transaction.
- PUT /api/locations/vehicles/:id: inventory roles; locationIds and expectedLocationIds; transactional assignment and audit, reject stale (409) or inactive/unknown selections (400).
- POST /api/admin/configurator/vehicles: required locationIds array. Existing other fields/workflow unchanged.
- GET /api/configurator/vehicles?locationId=:id: optional location filter; validates an active location before querying. Public listing/detail responses include minimal active location metadata.

## Acceptance and verification

Test validation/coercion, all role boundaries, stale and concurrent updates, audit rollback, deactivation, existing visibility boundaries, one/multiple assignments, customer filtering and reload persistence on desktop/mobile, and no horizontal overflow. Preserve the original UI baseline and record only requested corrections/additions. Keep test fixtures out of the persistent local business preview.
