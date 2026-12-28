# API contract
GET /api/site-branding: public,no-store -> {siteName,websiteTitle,adminTitle,version,hasIcon}.
GET /api/site-branding/icon: public PNG bytes, no-store, nosniff and cross-origin resource header;404 if no custom icon. The client selects its default SVG when hasIcon=false and versions custom URLs for refresh.
POST /api/site-branding: current ACTIVE ADMIN/SUPER_ADMIN,HTTP200,private/no-store. Body {siteName:string1..60,websiteTitle:string1..120,adminTitle:string1..120,expectedVersion:integer>=0,iconDataUrl?:string<=700000}. Names/titles trim and reject ASCII controls; numeric coercion/unknown fields/null icon are rejected.
iconDataUrl accepts decoded PNG/JPEG/WebP <=512KB/16MP/one frame and is normalized to128x128 PNG. Empty string clears; omitted preserves. Remote URLs and SVG are not accepted. Response matches the public profile, never raw bytes or actor metadata.409 on stale/version race,401/403 for denied saves,400 for invalid content.
