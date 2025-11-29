/**
 * Mock Fuel Prices Data
 * 
 * This file contains test/mock data for fuel prices.
 * Edit these values to test different pricing scenarios.
 * 
 * In production, this data should be replaced with real API calls.
 */

/**
 * Price configuration for different fuel types
 * All prices in EUR per liter
 */
const PRICE_CONFIG = {
  // Minimum and maximum prices for each fuel type
  '95': {
    min: 1.20,   // Minimum price for 95 octane
    max: 1.70,   // Maximum price for 95 octane
    description: '95 octane gasoline'
  },
  
  '98': {
    min: 1.26,   // Minimum price for 98 octane
    max: 1.82,   // Maximum price for 98 octane
    description: '98 octane gasoline (premium)'
  },
  
  'diesel': {
    min: 1.10,   // Minimum price for diesel
    max: 1.60,   // Maximum price for diesel
    description: 'Diesel fuel'
  },
  
  'e85': {
    min: 0.90,   // Minimum price for E85
    max: 1.30,   // Maximum price for E85
    description: 'E85 bioethanol (optional)'
  }
};

/**
 * Pricing patterns
 * How different fuel types relate to each other
 */
const PRICE_PATTERNS = {
  // 98 octane is typically 6-12 cents more expensive than 95
  octane98Markup: {
    min: 0.06,
    max: 0.12
  },
  
  // Diesel is typically 8-12 cents cheaper than 95
  dieselDiscount: {
    min: 0.08,
    max: 0.12
  },
  
  // E85 is typically 20-30 cents cheaper than 95
  e85Discount: {
    min: 0.20,
    max: 0.30
  }
};

/**
 * Regional price modifiers (for future use)
 * When you have real API, you might want different prices by region
 */
const REGIONAL_MODIFIERS = {
  'helsinki': 1.05,      // 5% more expensive in capital
  'tampere': 1.02,       // 2% more expensive in large cities
  'rural': 0.98,         // 2% cheaper in rural areas
  'highway': 1.10,       // 10% more expensive on highways
  'default': 1.00        // Base price
};

/**
 * Seasonal modifiers (for future use)
 * Fuel prices often vary by season
 */
const SEASONAL_MODIFIERS = {
  'summer': 1.05,        // +5% in summer (high demand)
  'winter': 0.95,        // -5% in winter
  'default': 1.00        // Base price
};

/**
 * Brand/chain specific modifiers (for future use)
 * Different brands might have different pricing strategies
 */
const BRAND_MODIFIERS = {
  'neste': 1.02,         // Neste slightly more expensive
  'st1': 1.00,           // ST1 baseline
  'abc': 0.98,           // ABC/S-Market slightly cheaper
  'teboil': 1.01,        // Teboil
  'shell': 1.03,         // Shell premium pricing
  'default': 1.00        // Unknown brands
};

/**
 * Example: Static prices for specific stations
 * If you want to hardcode prices for testing specific scenarios
 */
const STATIC_PRICES = {
  // Example: station with ID 123456 always has these prices
  // '123456': {
  //   '95': 1.459,
  //   '98': 1.589,
  //   'diesel': 1.389,
  //   currency: 'EUR',
  //   source: 'static',
  //   lastUpdated: '2025-11-09T12:00:00Z'
  // }
};

/**
 * Currency configuration
 */
const CURRENCY = {
  code: 'EUR',
  symbol: '€',
  name: 'Euro'
};

/**
 * API configuration (for future real API integration)
 */
const API_CONFIG = {
  // Example API endpoints (not real)
  endpoints: {
    singleStation: 'https://api.example.com/v1/prices/station/:id',
    batchStations: 'https://api.example.com/v1/prices/batch',
    regionPrices: 'https://api.example.com/v1/prices/region/:region'
  },
  
  // API authentication (if needed)
  auth: {
    apiKey: process.env.FUEL_API_KEY || '',
    type: 'bearer' // or 'basic', 'api-key', etc.
  },
  
  // Rate limiting
  rateLimit: {
    maxRequestsPerMinute: 60,
    maxRequestsPerHour: 1000
  },
  
  // Caching strategy
  cache: {
    enabled: true,
    ttl: 3600, // Cache for 1 hour (prices don't change often)
  }
};

module.exports = {
  PRICE_CONFIG,
  PRICE_PATTERNS,
  REGIONAL_MODIFIERS,
  SEASONAL_MODIFIERS,
  BRAND_MODIFIERS,
  STATIC_PRICES,
  CURRENCY,
  API_CONFIG
};
