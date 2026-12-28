# API contract
GET /api/brands/vehicle-selection -> {brandNames:string[],version:number,availableBrandNames:string[]}. availableBrandNames are existing database names for editor suggestions; the frontend also uses its existing static India catalogue. No row -> brandNames=[],version=0.
POST same path, HTTP200: {brandNames:string[],expectedVersion:number}. Same inventory roles as existing brand mutations. Trim/collapse whitespace; reject blanks, duplicates after case folding, more than100names, names over60characters, nonstrings, noninteger/raw-string versions and unknown fields. Success increments version and atomically audits.409 for stale/racing updates;401/403 for unauthorised callers. Both routes use private,no-store.

POST /api/admin/configurator/vehicles and POST /api/vehicles now require a selected brand. Unselected makes return400 with setup guidance before vehicle/brand/model insertion. Existing request/response formats are unchanged.
