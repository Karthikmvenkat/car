# Admin workflow
Open Admin > Settings > Website & admin branding. Enter the site name, website tab title and admin tab title. Upload a square PNG/JPEG/WebP up to512KB, or choose Use default icon. Save branding. The shared browser icon and relevant header/login/footer name update; other tabs refresh from the shared profile on focus or a save storage event.
Reload branding loads the latest profile after another administrator changes it; stale saves return a conflict rather than overwrite changes. Legacy tabs below this editor remain previews. Search/social previews continue using the published metadata.
Deployment requires migration20261023020000_site_branding and clean Prisma generation before starting the updated API. No production deployment/migration was performed.
