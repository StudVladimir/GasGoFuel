CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateEnum
CREATE TYPE "TripStatus" AS ENUM ('PENDING', 'CALCULATED', 'COMPLETED');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstname" TEXT NOT NULL,
    "lastname" TEXT NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "engine_type" TEXT NOT NULL,
    "fuel_type" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "efficiency_l_per_100km" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trip_request" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "vehicle_id" INTEGER NOT NULL,
    "origin" geometry NOT NULL,
    "destination" geometry NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "TripStatus" NOT NULL,

    CONSTRAINT "trip_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trip_plan" (
    "id" SERIAL NOT NULL,
    "trip_request_id" INTEGER NOT NULL,
    "total_cost" DECIMAL(10,2) NOT NULL,
    "total_distance_km" DECIMAL(10,2) NOT NULL,
    "route_geometry" geometry NOT NULL,

    CONSTRAINT "trip_plan_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "trip_refuel" (
    "id" SERIAL NOT NULL,
    "trip_plan_id" INTEGER NOT NULL,
    "station_id" INTEGER NOT NULL,
    "order_index" INTEGER NOT NULL,
    "litres" DECIMAL(10,2) NOT NULL,
    "cost" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "trip_refuel_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "vehicle" ADD CONSTRAINT "vehicle_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_request" ADD CONSTRAINT "trip_request_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_request" ADD CONSTRAINT "trip_request_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_plan" ADD CONSTRAINT "trip_plan_trip_request_id_fkey" FOREIGN KEY ("trip_request_id") REFERENCES "trip_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fuel_price" ADD CONSTRAINT "fuel_price_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "fuel_station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_refuel" ADD CONSTRAINT "trip_refuel_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "fuel_station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trip_refuel" ADD CONSTRAINT "trip_refuel_trip_plan_id_fkey" FOREIGN KEY ("trip_plan_id") REFERENCES "trip_plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

