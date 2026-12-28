CREATE TABLE "QuotationSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "values" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedById" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "QuotationSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "QuotationSettings_singleton" CHECK ("id" = 'default'),
    CONSTRAINT "QuotationSettings_positive_version" CHECK ("version" >= 1)
);
