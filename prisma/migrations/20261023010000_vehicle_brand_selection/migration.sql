CREATE TABLE "VehicleBrandSelection" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "brandNames" TEXT[] NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedById" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VehicleBrandSelection_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "VehicleBrandSelection_singleton" CHECK ("id" = 'default'),
  CONSTRAINT "VehicleBrandSelection_positive_version" CHECK ("version" >= 1)
);
