import { config } from '../config';
import { Coordinates, DirectionsResponse, PlanRequest, PlanResponse, RouteSegment } from '../types';

const baseURL = config.baseUrl;

/**
 * Get directions between two points, optionally including waypoints
 */
export async function getDirections(
  origin: Coordinates,
  destination: Coordinates,
  waypoints?: Coordinates[]
): Promise<DirectionsResponse> {
  const response = await fetch(`${baseURL}/api/directions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      origin, 
      destination,
      waypoints: waypoints || []
    }),
  });

  if (!response.ok) {
    const json = await response.json();
    throw new Error(json.error || 'Directions API failed');
  }

  return await response.json();
}

/**
 * Get fuel stop plan for a route
 */
export async function getFuelPlan(request: PlanRequest): Promise<PlanResponse> {
  const response = await fetch(`${baseURL}/api/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('[plan] HTTP error:', response.status, errorData);
    
    // More specific error messages
    if (response.status === 504) {
      throw new Error(errorData.message || 'Request timed out. Try reducing search radius.');
    } else if (response.status === 503) {
      throw new Error('Service temporarily unavailable. Please try again.');
    } else if (response.status === 400) {
      throw new Error(errorData.message || 'Invalid request parameters');
    }
    
    throw new Error(errorData.message || `Plan API error: ${response.status}`);
  }

  return await response.json();
}

/**
 * Decode polyline geometry to coordinates array
 */
export function decodePolyline(encoded: string): RouteSegment[] {
  const coords: RouteSegment[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coords.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }

  return coords;
}
