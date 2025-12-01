// routes/directions.d.ts
import type { Router, Request } from "express";

export interface Coordinate {
    latitude: number;
    longitude: number;
}

export interface DirectionsRequestBody {
    origin: Coordinate;
    destination: Coordinate;
    waypoints?: Coordinate[];
}

/**
 * Shapes for the subset of the OSRM response you actually use.
 * Extend these if you need more fields later.
 */
export interface OsrmRouteStep {
    distance: number;
    duration: number;
    name: string;
    maneuver: {
        location: [number, number];
        type: string;
        modifier?: string;
    };
    geometry?: any;
}

export interface OsrmRouteLeg {
    distance: number;
    duration: number;
    summary: string;
    steps: OsrmRouteStep[];
}

export interface OsrmRoute {
    geometry: {
        type: "LineString";
        coordinates: [number, number][];
    };
    distance: number;
    duration: number;
    legs: OsrmRouteLeg[];
    weight: number;
    weight_name: string;
}

export interface OsrmRouteResponse {
    code: string;
    routes: OsrmRoute[];
    waypoints: Array<{
        name: string;
        location: [number, number];
    }>;
}

/**
 * Typed version of the Express Request for this route.
 */
export interface DirectionsRequest extends Request {
    body: DirectionsRequestBody;
}

/**
 * The module exports an Express Router.
 */
declare const router: Router;
export default router;
