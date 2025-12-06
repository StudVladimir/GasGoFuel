const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * POST /api/geocode
 * 
 * Converts a text address, city name, or place into geographic coordinates.
 * Uses Nominatim (OpenStreetMap) geocoding service.
 * 
 * @body {string} q - Query string (address, city, place name, or coordinates)
 * 
 * @returns {Object} Geocoding result
 * @returns {number} latitude - Latitude coordinate
 * @returns {number} longitude - Longitude coordinate
 * @returns {string} display_name - Full formatted address
 * @returns {Object} raw - Raw response from Nominatim API
 * 
 * @example
 * Request:  { "q": "Helsinki, Finland" }
 * Response: { "latitude": 60.1695, "longitude": 24.9354, "display_name": "...", "raw": {...} }
 */
router.post('/', async (req, res) => {
  try {
    const { q } = req.body;

    // Validation: Check if query is provided
    if (!q) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Query parameter "q" is required',
        hint: 'Provide an address, city name, or place to geocode',
        example: { q: 'Helsinki, Finland' }
      });
    }

    // Validation: Check if query is a string
    if (typeof q !== 'string') {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Query parameter "q" must be a string',
        received: typeof q,
        example: { q: 'Tampere, Finland' }
      });
    }

    // Validation: Check if query is not empty or only whitespace
    const trimmedQuery = q.trim();
    if (trimmedQuery.length === 0) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Query parameter "q" cannot be empty or contain only whitespace',
        hint: 'Provide a valid address or place name'
      });
    }

    // Validation: Check minimum length (at least 2 characters)
    if (trimmedQuery.length < 2) {
      return res.status(400).json({
        error: 'Validation Error',
        message: 'Query parameter "q" must be at least 2 characters long',
        received: trimmedQuery.length,
        hint: 'Use a more specific search term'
      });
    }

    const url = 'https://nominatim.openstreetmap.org/search';

    console.log(`[Geocode API] Geocoding query: "${trimmedQuery}"`);

    // Request to Nominatim API
    const response = await axios.get(url, {
      params: {
        q: trimmedQuery,
        format: 'json',
        addressdetails: 1,
        limit: 1,
      },
      headers: {
        // Nominatim requires a valid User-Agent
        'User-Agent': 'GasGoFuel/1.0 (dev)'
      },
      timeout: 10000, // 10 seconds timeout
    });

    // Check if results were found
    if (!response.data || response.data.length === 0) {
      console.log(`[Geocode API] No results found for: "${trimmedQuery}"`);
      return res.status(404).json({
        error: 'Not Found',
        message: 'No geocoding results found for the provided query',
        query: trimmedQuery,
        hint: 'Try a more specific address or check spelling',
        suggestions: [
          'Include city and country: "Helsinki, Finland"',
          'Use full address: "Kalevankaari 1, Tampere"',
          'Try alternative spelling or language'
        ]
      });
    }

    const result = response.data[0];

    // Validate that coordinates are present in response
    if (!result.lat || !result.lon) {
      return res.status(500).json({
        error: 'Geocoding Error',
        message: 'Nominatim response missing coordinates',
        hint: 'Try a different search term'
      });
    }

    console.log(`[Geocode API] Found: ${result.display_name} [${result.lat}, ${result.lon}]`);

    // IMPORTANT: Return original format to maintain frontend compatibility
    res.json({
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
      display_name: result.display_name,
      raw: result,
    });

  } catch (err) {
    // Error handling
    console.error('[Geocode API] Error:', err.message);

    // Timeout error
    if (err.code === 'ECONNABORTED') {
      return res.status(504).json({
        error: 'Gateway Timeout',
        message: 'Nominatim API did not respond in time',
        hint: 'Try again in a few seconds'
      });
    }

    // Network error
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Could not connect to Nominatim API',
        hint: 'Check your internet connection or try again later'
      });
    }

    // Rate limiting (HTTP 429)
    if (err.response && err.response.status === 429) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded for Nominatim API',
        hint: 'Wait a moment before making another geocoding request',
        retryAfter: err.response.headers['retry-after'] || '60 seconds'
      });
    }

    // Nominatim API error
    if (err.response) {
      return res.status(err.response.status || 500).json({
        error: 'Nominatim API Error',
        message: 'Error getting geocoding data from Nominatim',
        details: err.response.data || err.message,
        statusCode: err.response.status
      });
    }

    // General error
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred during geocoding',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// GET /api/geocode/search - Returns multiple results for autocomplete
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Query parameter required' });
    }

    const trimmedQuery = q.trim();
    if (trimmedQuery.length < 3) {
      return res.json([]);
    }

    const url = 'https://nominatim.openstreetmap.org/search';

    const response = await axios.get(url, {
      params: {
        q: trimmedQuery,
        format: 'json',
        addressdetails: 1,
        limit: 5,
      },
      headers: {
        'User-Agent': 'GasGoFuel/1.0 (dev)'
      },
      timeout: 10000,
    });

    const results = response.data.map((item) => ({
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon),
      display_name: item.display_name,
    }));

    res.json(results);

  } catch (err) {
    console.error('[Geocode Search API] Error:', err.message);
    res.status(500).json({ error: 'Geocoding search failed' });
  }
});

module.exports = router;
