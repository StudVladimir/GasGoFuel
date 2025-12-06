import { config } from '../config';
import { GeocodeResult } from '../types';

const baseURL = config.baseUrl;

/**
 * Search for multiple location suggestions (for autocomplete)
 */
export async function searchLocations(query: string): Promise<GeocodeResult[]> {
  if (query.length < 3) {
    return [];
  }

  try {
    const response = await fetch(`${baseURL}/api/geocode/search?q=${encodeURIComponent(query)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Location search failed');
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error('Location search error:', error);
    return [];
  }
}

/**
 * Geocode a single address
 */
export async function geocodeAddress(address: string): Promise<any> {
  const response = await fetch(`${baseURL}/api/geocode`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ q: address }),
  });

  if (!response.ok) {
    throw new Error('Geocoding failed');
  }

  return await response.json();
}

/**
 * Geocode both origin and destination addresses
 */
export async function geocodeBothAddresses(origin: string, destination: string): Promise<any> {
  const [originResult, destinationResult] = await Promise.all([
    geocodeAddress(origin),
    geocodeAddress(destination),
  ]);

  return {
    origin: originResult,
    destination: destinationResult,
  };
}
