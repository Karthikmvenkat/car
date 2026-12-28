# Implementation plan
1. Add singleton SiteBranding table and additive migration, strict DTO, bounded icon normalizer, public GET profile/icon and admin-only versioned save with current-role recheck/audit.
2. Add shared frontend provider and live settings form. Preserve original design; use a trusted repository SVG fallback and normalized API PNG for custom uploads. Ignore stale profile/form loads.
3. Apply branding to navigation/footer, admin/login and browser title/favicon. Observe Next head changes and use the actual window pathname to avoid metadata/pathname commit races. Keep route-specific titles.
4. Test persistence, reset/retain icon, concurrent saves, denied roles, strict types, safe normalization, navigation and cross-tab updates on desktop/mobile.
5. Update only the isolated local preview database/API/source copies. Capture UI changes in ui-changes.json; keep published metadata and other settings workflows unchanged.
