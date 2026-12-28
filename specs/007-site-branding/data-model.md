# Data model
SiteBranding singleton id=default, siteName<=60, websiteTitle/adminTitle<=120, optional iconPng bytes (normalized128x128 PNG), version>=1, updatedById/time. Database singleton/version constraints. Missing row -> public defaults/version0/hasIcon=false. Public profile responses exclude icon bytes and actor details.
Audit SITE_BRANDING_UPDATED stores actor, version and hasIcon only. Save and audit share a serializable transaction; failed audits roll back and stale concurrent updates fail409. Stored icon is preserved on omitted input or cleared on explicit empty string.
