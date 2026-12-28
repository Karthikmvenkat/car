CREATE TABLE "SiteBranding" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "siteName" TEXT NOT NULL,
  "websiteTitle" TEXT NOT NULL,
  "adminTitle" TEXT NOT NULL,
  "iconPng" BYTEA,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedById" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SiteBranding_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SiteBranding_singleton" CHECK ("id" = 'default'),
  CONSTRAINT "SiteBranding_positive_version" CHECK ("version" >= 1)
);
