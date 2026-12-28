-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN "requestedBrandIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
