-- AlterTable
ALTER TABLE "search_history" ADD COLUMN     "fuelLevel" TEXT;

-- AlterTable
ALTER TABLE "vehicles" ADD COLUMN     "tankCapacityL" DECIMAL(5,1) NOT NULL DEFAULT 50.0;

-- CreateTable
CREATE TABLE "fuel_station" (
    "id" SERIAL NOT NULL,
    "google_place_id" TEXT,
    "brand" TEXT,
    "name" TEXT NOT NULL,
    "location" geometry NOT NULL,
    "country" TEXT NOT NULL,

    CONSTRAINT "fuel_station_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fuel_price" (
    "id" SERIAL NOT NULL,
    "station_id" INTEGER NOT NULL,
    "price_per_litre" DECIMAL(10,3) NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fuel_price_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "fuel_price" ADD CONSTRAINT "fuel_price_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "fuel_station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
