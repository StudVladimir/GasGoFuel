// routes/geocode.d.ts
import type { Router, Request } from "express";

/**
 * Body expected by POST /api/geocode
 */
export interface GeocodeRequestBody {
  q: string;
}

/**
 * Shape of a single Nominatim geocode result.
 * This matches the API response closely.
 */
export interface NominatimResult {
  place_id: number;
  licence?: string;
  osm_type?: string;
  osm_id?: number;
  boundingbox?: [string, string, string, string];
  lat: string;
  lon: string;
  display_name: string;
  class?: string;
  type?: string;
  importance?: number;
  address?: Record<string, any>;
  [key: string]: any;
}

/**
 * Shape of the response returned by your endpoint.
 */
export interface GeocodeResponse {
  latitude: number;
  longitude: number;
  display_name: string;
  raw: NominatimResult;
}

/**
 * Typed Express request for POST /api/geocode
 */
export interface GeocodeRequest extends Request {
  body: GeocodeRequestBody;
}

/**
 * Module export
 */
declare const router: Router;
export default router;
