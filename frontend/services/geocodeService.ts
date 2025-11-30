import { config } from '../config';
import { GeocodeResult } from '../types';

const baseURL = config.baseUrl;

/**
 * Geocode an address to coordinates
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  const response = await fetch(`${baseURL}/api/geocode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: address }),
  });

  if (!response.ok) {
    const json = await response.json();
    throw new Error(json.error || 'Geocoding failed');
  }

  return await response.json();
}

/**
 * Geocode both origin and destination addresses
 */
export async function geocodeBothAddresses(
  origin: string,
  destination: string
): Promise<{ origin: GeocodeResult; destination: GeocodeResult }> {
  const [originResult, destinationResult] = await Promise.all([
    geocodeAddress(origin),
    geocodeAddress(destination),
  ]);

  return {
    origin: originResult,
    destination: destinationResult,
  };
}
