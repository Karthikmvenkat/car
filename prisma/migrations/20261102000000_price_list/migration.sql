-- CreateTable
CREATE TABLE "PriceListRow" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "fuelType" TEXT NOT NULL,
    "transmission" TEXT NOT NULL,
    "colour" TEXT NOT NULL DEFAULT '',
    "registration" TEXT NOT NULL DEFAULT '',
    "stock" TEXT NOT NULL DEFAULT '',
    "exShowroom" INTEGER NOT NULL,
    "tcs" INTEGER NOT NULL DEFAULT 0,
    "insurance1Plus3" INTEGER NOT NULL DEFAULT 0,
    "insurance3Plus3" INTEGER NOT NULL DEFAULT 0,
    "registrationPy" INTEGER NOT NULL DEFAULT 0,
    "registrationBh" INTEGER NOT NULL DEFAULT 0,
    "registrationTn" INTEGER NOT NULL DEFAULT 0,
    "tempCharges" INTEGER NOT NULL DEFAULT 0,
    "fastTag" INTEGER NOT NULL DEFAULT 0,
    "extendedWarranty" INTEGER NOT NULL DEFAULT 0,
    "accessories" INTEGER NOT NULL DEFAULT 0,
    "transportCharges" INTEGER NOT NULL DEFAULT 0,
    "affidavit" INTEGER NOT NULL DEFAULT 0,
    "sourceFile" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceListRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PriceListRow_make_model_variant_year_fuelType_transmission_c_key" ON "PriceListRow"("make", "model", "variant", "year", "fuelType", "transmission", "colour");

-- CreateIndex
CREATE INDEX "PriceListRow_make_model_idx" ON "PriceListRow"("make", "model");
