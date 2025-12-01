// routes/plan.d.ts
import type { Router, Request } from "express";

export type FuelType = "95" | "98" | "diesel";

/**
 * Minimal GeoJSON LineString used by the route planner.
 * OSRM uses [longitude, latitude] coordinate order.
 */
export interface RouteGeometry {
  type?: "LineString" | string;
  coordinates: [number, number][];
}

/**
 * Fuel price map by fuel type.
 */
export interface FuelPrices {
  [key: string]: number | undefined;
  "95"?: number;
  "98"?: number;
  diesel?: number;
}

/**
 * Station as expected by the algorithm.
 * Extend with your own fields if needed.
 */
export interface Station {
  id: string | number;
  name?: string;
  latitude: number;
  longitude: number;
  distanceAlongRouteMeters?: number;
  fuelPrices: FuelPrices;
  [key: string]: any;
}

/**
 * Body expected by POST /api/plan
 */
export interface PlanRequestBody {
  geometry: RouteGeometry;
  stations?: Station[];
  fuelType: FuelType;
  consumption: number;      // L/100km
  tankCapacity: number;     // liters
  currentFuel: number;      // liters
  radiusMeters?: number;    // optional, defaults to 3000
}

/**
 * A single fuel stop in the computed plan.
 */
export interface PlanStop {
  stationId: string | number;
  stationName: string;
  latitude: number;
  longitude: number;
  buyLiters: number;
  pricePerLiter: number;
  cost: number;
  reason:
    | "final_stop"
    | "cheaper_ahead"
    | "pass_through_expensive"
    | "fill_before_expensive"
    | "fill_tank"
    | string;
}

/**
 * Waypoint coordinates for navigation.
 */
export interface PlanWaypoint {
  latitude: number;
  longitude: number;
}

/**
 * Successful refueling plan response.
 * (Error responses may add other fields, but this is the main shape.)
 */
export interface PlanResponse {
  feasible: boolean;
  noRefuelingNeeded?: boolean;
  cannotReachFirstStation?: boolean;
  planStops?: PlanStop[];
  waypoints?: PlanWaypoint[];
  totalCost?: number;
  totalLiters?: number;
  averagePricePerLiter?: number;
  message: string;
  tripInfo?: {
    distanceKm: string;
    fuelNeededLiters: string;
    currentFuelLiters: string;
    remainingFuelLiters: string;
  };
  [key: string]: any; // to accommodate various error/extra fields
}

/**
 * Typed Express request for POST /api/plan
 */
export interface PlanRequest extends Request {
  body: PlanRequestBody;
}

/**
 * Module export: Express router.
 */
declare const router: Router;
export default router;
