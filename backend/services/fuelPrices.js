/**
 * Fuel Prices Service
 * 
 * This module handles fuel price retrieval for gas stations.
 * Currently uses MOCK data with deterministic prices based on station coordinates.
 * 
 * TODO: Replace with real API integration when available
 * Possible APIs to consider:
 * - https://www.polttoaine.net/ (Finland)
 * - https://fuelo.net/api (Europe)
 * - https://www.globalpetrolprices.com/ (Global)
 */

const { 
  PRICE_CONFIG, 
  PRICE_PATTERNS, 
  CURRENCY,
  STATIC_PRICES 
} = require('../data/mockPrices');

/**
 * Generate a deterministic seed from station data
 * Same station will always produce the same seed
 */
function makeDeterministicSeed(station) {
  const idNum = (typeof station.id === 'number') 
    ? station.id 
    : parseInt(String(station.id).replace(/\D/g, '') || '0', 10);
  
  const latPart = Math.round((station.latitude % 1) * 1e6);
  const lonPart = Math.round((station.longitude % 1) * 1e6);
  
  return idNum ^ latPart ^ lonPart;
}

/**
 * Seeded random number generator (Linear Congruential Generator)
 * Produces consistent pseudo-random numbers from a seed
 */
function seededRandom(seed) {
  let t = seed >>> 0;
  return function() {
    t = (t * 1664525 + 1013904223) % 0x100000000;
    return t / 0x100000000;
  };
}

/**
 * Generate mock fuel prices for a station
 * Prices are deterministic based on station location
 */
function generateMockPrices(station) {
  // Check if station has static prices defined
  if (STATIC_PRICES[station.id]) {
    return { ...STATIC_PRICES[station.id] };
  }
  
  const seed = makeDeterministicSeed(station) || 1;
  const rnd = seededRandom(seed);
  
  // Generate base price for 95 octane
  const config95 = PRICE_CONFIG['95'];
  const base95 = +(config95.min + rnd() * (config95.max - config95.min)).toFixed(3);
  
  // 98 octane is slightly more expensive
  const markup = PRICE_PATTERNS.octane98Markup;
  const price98 = +(base95 + markup.min + rnd() * (markup.max - markup.min)).toFixed(3);
  
  // Diesel is slightly cheaper
  const discount = PRICE_PATTERNS.dieselDiscount;
  const diesel = +(base95 - discount.min - rnd() * (discount.max - discount.min)).toFixed(3);
  
  return {
    '95': base95,
    '98': price98,
    'diesel': diesel,
    currency: CURRENCY.code,
    lastUpdated: new Date().toISOString(),
    source: 'mock',
    note: 'Mock prices - replace with real API data in production'
  };
}

/**
 * Fetch fuel prices for a single station
 * 
 * @param {Object} station - Station object with id, latitude, longitude
 * @returns {Promise<Object>} Fuel prices object
 * 
 * TODO: Replace this with real API call
 * Example real implementation:
 * 
 * async function fetchRealPrices(station) {
 *   const response = await fetch(`https://api.example.com/prices?station=${station.id}`);
 *   const data = await response.json();
 *   return {
 *     '95': data.prices.gasoline95,
 *     '98': data.prices.gasoline98,
 *     'diesel': data.prices.diesel,
 *     currency: 'EUR',
 *     lastUpdated: data.updated,
 *     source: 'api'
 *   };
 * }
 */
async function fetchPricesForStation(station) {
  // Currently returns mock data
  // When real API is available, replace this function
  return generateMockPrices(station);
}

/**
 * Fetch fuel prices for multiple stations
 * 
 * @param {Array} stations - Array of station objects
 * @returns {Promise<Array>} Stations with attached fuel prices
 * 
 * TODO: When real API is available, consider batch requests
 * to avoid rate limiting and improve performance
 */
async function fetchPricesForStations(stations) {
  // For mock data, we can process all at once
  // For real API, you might want to batch requests or add delays
  
  const stationsWithPrices = stations.map(station => {
    const fuelPrices = generateMockPrices(station);
    return { ...station, fuelPrices };
  });
  
  return stationsWithPrices;
  
  /* Real API batch example:
  const batchSize = 10;
  const results = [];
  
  for (let i = 0; i < stations.length; i += batchSize) {
    const batch = stations.slice(i, i + batchSize);
    const promises = batch.map(s => fetchRealPrices(s));
    const prices = await Promise.all(promises);
    results.push(...prices);
    
    // Add delay to avoid rate limiting
    if (i + batchSize < stations.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
  */
}

/**
 * Update mock price configuration
 * Useful for testing different price scenarios
 */
function updateMockConfig(newConfig) {
  if (newConfig.priceRanges) {
    Object.assign(PRICE_CONFIG, newConfig.priceRanges);
  }
  if (newConfig.patterns) {
    Object.assign(PRICE_PATTERNS, newConfig.patterns);
  }
}

/**
 * Get current mock configuration
 */
function getMockConfig() {
  return { 
    priceRanges: { ...PRICE_CONFIG },
    patterns: { ...PRICE_PATTERNS },
    currency: { ...CURRENCY }
  };
}

module.exports = {
  fetchPricesForStation,
  fetchPricesForStations,
  generateMockPrices,
  updateMockConfig,
  getMockConfig
};
