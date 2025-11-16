/**
 * Real Fuel Prices API Integration Example
 * 
 * This file shows how to replace mock data with a real API.
 * Uncomment and modify this code when you have a real API available.
 */

const axios = require('axios');
const { API_CONFIG } = require('../data/mockPrices');

/**
 * Example: Fetch prices from a real API for a single station
 * 
 * @param {Object} station - Station object
 * @returns {Promise<Object>} Fuel prices
 */
async function fetchRealPricesForStation(station) {
  try {
    // Example API call structure
    const response = await axios.get(
      `https://api.example.com/v1/prices/station/${station.id}`,
      {
        headers: {
          'Authorization': `Bearer ${API_CONFIG.auth.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      }
    );

    // Transform API response to our format
    return {
      '95': response.data.prices.gasoline_95,
      '98': response.data.prices.gasoline_98,
      'diesel': response.data.prices.diesel,
      currency: response.data.currency || 'EUR',
      lastUpdated: response.data.last_updated,
      source: 'api',
      provider: response.data.provider
    };
  } catch (error) {
    console.error(`Failed to fetch prices for station ${station.id}:`, error.message);
    
    // Fallback to mock data if API fails
    const { generateMockPrices } = require('./fuelPrices');
    return generateMockPrices(station);
  }
}

/**
 * Example: Batch fetch prices for multiple stations
 * 
 * @param {Array} stations - Array of station objects
 * @returns {Promise<Array>} Stations with fuel prices
 */
async function fetchRealPricesForStations(stations) {
  try {
    // Option 1: Batch API call (if API supports it)
    const stationIds = stations.map(s => s.id);
    
    const response = await axios.post(
      'https://api.example.com/v1/prices/batch',
      { station_ids: stationIds },
      {
        headers: {
          'Authorization': `Bearer ${API_CONFIG.auth.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    // Map API results back to stations
    const pricesMap = new Map();
    response.data.stations.forEach(s => {
      pricesMap.set(s.id, {
        '95': s.prices.gasoline_95,
        '98': s.prices.gasoline_98,
        'diesel': s.prices.diesel,
        currency: s.currency || 'EUR',
        lastUpdated: s.last_updated,
        source: 'api'
      });
    });

    return stations.map(station => ({
      ...station,
      fuelPrices: pricesMap.get(station.id) || generateMockPrices(station)
    }));

  } catch (error) {
    console.error('Batch API call failed:', error.message);
    
    // Option 2: Individual calls with rate limiting
    return await fetchPricesIndividually(stations);
  }
}

/**
 * Fetch prices individually with rate limiting
 */
async function fetchPricesIndividually(stations) {
  const results = [];
  const delayMs = 1000 / (API_CONFIG.rateLimit.maxRequestsPerMinute / 60);

  for (const station of stations) {
    const prices = await fetchRealPricesForStation(station);
    results.push({ ...station, fuelPrices: prices });
    
    // Add delay to respect rate limits
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }

  return results;
}

/**
 * How to enable real API in fuelPrices.js:
 * 
 * 1. Replace this line in fuelPrices.js:
 *    return generateMockPrices(station);
 * 
 *    With:
 *    return await fetchRealPricesForStation(station);
 * 
 * 2. Add API key to environment variables:
 *    FUEL_API_KEY=your_api_key_here
 * 
 * 3. Update API_CONFIG in data/mockPrices.js with real endpoint URLs
 * 
 * 4. Test with a few stations first before enabling for all
 */

module.exports = {
  fetchRealPricesForStation,
  fetchRealPricesForStations
};
