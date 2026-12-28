# Editable website and admin branding

Confirmed 2026-10-23: the operator chose editable branding in Admin Settings.

Administrators save one operator-wide profile with site name, website browser-tab title, admin browser-tab title and optional icon. Persist across sessions/devices. Apply the name/icon to public navigation/footer and admin navigation/login; preserve normal public page-specific names while using the saved site name. Homepage uses the website title; all /admin routes use the admin title.

Only current ACTIVE ADMIN/SUPER_ADMIN can save; other staff/customers cannot. Public reads expose only intended public branding. A missing record uses CarPal defaults and an existing-car-symbol SVG. Save uses expectedVersion and atomic audit; stale updates409.

Icons: PNG/JPEG/WebP, <=512KB decoded/700000dataURL characters, <=16megapixels, one frame. Validate actual image bytes, rotate, contain in128x128 and re-encode PNG without metadata. Reject SVG/remote URLs/invalid data. Omitted icon preserves the current icon; empty string resets to default. No remote image downloads.

Runtime browser titles/icons refresh on save, storage events and window focus. Existing search/social metadata remains the published static metadata; this feature does not promise runtime SEO/social-crawler updates. Existing legacy Settings tabs remain clearly marked preview-only. Do not change car records, brand selections, quotations, payment settings or quote/company defaults.
