ALTER TABLE "Location" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Location" ADD CONSTRAINT "Location_version_positive" CHECK ("version" > 0);
CREATE TABLE "_VehicleLocations" (
  "A" TEXT NOT NULL,
  "B" TEXT NOT NULL,
  CONSTRAINT "_VehicleLocations_A_fkey" FOREIGN KEY ("A") REFERENCES "Location"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "_VehicleLocations_B_fkey" FOREIGN KEY ("B") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "_VehicleLocations_AB_unique" ON "_VehicleLocations"("A", "B");
CREATE INDEX "_VehicleLocations_B_index" ON "_VehicleLocations"("B");
INSERT INTO "_VehicleLocations" ("A", "B") SELECT "locationId", "id" FROM "Vehicle" WHERE "locationId" IS NOT NULL ON CONFLICT DO NOTHING;
