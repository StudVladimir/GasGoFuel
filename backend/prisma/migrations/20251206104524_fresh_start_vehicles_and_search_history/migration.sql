/*
  Warnings:

  - You are about to drop the `fuel_price` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `fuel_station` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `trip_plan` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `trip_refuel` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `trip_request` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `vehicle` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."fuel_price" DROP CONSTRAINT "fuel_price_station_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."trip_plan" DROP CONSTRAINT "trip_plan_trip_request_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."trip_refuel" DROP CONSTRAINT "trip_refuel_station_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."trip_refuel" DROP CONSTRAINT "trip_refuel_trip_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."trip_request" DROP CONSTRAINT "trip_request_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."trip_request" DROP CONSTRAINT "trip_request_vehicle_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."vehicle" DROP CONSTRAINT "vehicle_user_id_fkey";

-- DropTable
DROP TABLE "public"."fuel_price";

-- DropTable
DROP TABLE "public"."fuel_station";

-- DropTable
DROP TABLE "public"."trip_plan";

-- DropTable
DROP TABLE "public"."trip_refuel";

-- DropTable
DROP TABLE "public"."trip_request";

-- DropTable
DROP TABLE "public"."users";

-- DropTable
DROP TABLE "public"."vehicle";

-- DropEnum
DROP TYPE "public"."TripStatus";

-- CreateTable
CREATE TABLE "vehicles" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "engineType" TEXT NOT NULL,
    "fuelType" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "efficiencyLPer100Km" DECIMAL(5,2) NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_history" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "vehicleId" INTEGER,
    "vehicleName" TEXT,
    "distance" DECIMAL(10,2),
    "duration" DECIMAL(10,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vehicles_userId_idx" ON "vehicles"("userId");

-- CreateIndex
CREATE INDEX "search_history_userId_createdAt_idx" ON "search_history"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_history" ADD CONSTRAINT "search_history_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
