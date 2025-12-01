// routes/stations.d.ts
import type { Router, Request } from "express";

/**
 * GeoJSON LineString describing the route.
 * Coordinates are [longitude, latitude] pairs.
 */
export interface RouteGeometry {
  type?: "LineString" | string;
  coordinates: [number, number][];
}

/**
 * Fuel prices per fuel type.
 * Matches the shape used by the pricing logic.
 */
export interface FuelPrices {
  [key: string]: number | undefined;
  "95"?: number;
  "98"?: number;
  diesel?: number;
}

/**
 * Station object returned from /api/stations
 */
export interface Station {
  id: number | string;
  osm_type?: string;
  latitude: number;
  longitude: number;
  name: string;
  tags?: Record<string, any>;

  // Computed in this endpoint
  distanceToRouteMeters: number;
  distanceAlongRouteMeters: number;

  // Enriched by fetchPricesForStations
  fuelPrices?: FuelPrices;

  // Allow extra fields if added later
  [key: string]: any;
}

/**
 * Body expected by POST /api/stations
 */
export interface StationsRequestBody {
  geometry: RouteGeometry;
  radiusMeters?: number; // defaults to 3000
}

/**
 * Successful response shape from /api/stations
 */
export interface StationsResponse {
  stations: Station[];
}

/**
 * Typed Express request for POST /api/stations
 */
export interface StationsRequest extends Request {
  body: StationsRequestBody;
}

/**
 * Module export: Express Router
 */
declare const router: Router;
export default router;
