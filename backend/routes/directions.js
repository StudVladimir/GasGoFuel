const express = require('express');
const axios = require('axios');
const router = express.Router();

/**
 * POST /api/directions
 * 
 * Calculates a route between two points with optional intermediate stops (waypoints).
 * Uses OSRM (Open Source Routing Machine) API for route calculation.
 * 
 * @body {Object} origin - Starting point of the route
 * @body {number} origin.latitude - Latitude of the starting point (-90 to 90)
 * @body {number} origin.longitude - Longitude of the starting point (-180 to 180)
 * @body {Object} destination - End point of the route
 * @body {number} destination.latitude - Latitude of the destination
 * @body {number} destination.longitude - Longitude of the destination
 * @body {Array} [waypoints] - Array of intermediate points (optional)
 * 
 * @returns {Object} OSRM API response (same format as OSRM returns)
 * @returns {Array} routes - Array of possible routes
 * @returns {Object} routes[].geometry - GeoJSON coordinates of the route
 * @returns {number} routes[].distance - Distance in meters
 * @returns {number} routes[].duration - Time in seconds
 * @returns {Array} routes[].legs - Route segments between points
 * @returns {Array} routes[].legs[].steps - Turn-by-turn navigation instructions
 */
router.post('/', async (req, res) => {
  try {
    const { origin, destination, waypoints = [] } = req.body;
    
    // Validation: Check for required fields
    if (!origin || !destination) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'Both origin and destination are required',
        details: {
          origin: origin ? '✓ accepted' : '✗ missing',
          destination: destination ? '✓ accepted' : '✗ missing'
        }
      });
    }

    // Validation: Check origin structure
    if (!origin.latitude || !origin.longitude) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'origin must contain latitude and longitude',
        details: {
          latitude: origin.latitude ? '✓ accepted' : '✗ missing',
          longitude: origin.longitude ? '✓ accepted' : '✗ missing'
        }
      });
    }

    // Validation: Check destination structure
    if (!destination.latitude || !destination.longitude) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'destination must contain latitude and longitude',
        details: {
          latitude: destination.latitude ? '✓ accepted' : '✗ missing',
          longitude: destination.longitude ? '✓ accepted' : '✗ missing'
        }
      });
    }

    // Helper function to validate coordinates
    const validateCoordinates = (point, name) => {
      const lat = parseFloat(point.latitude);
      const lon = parseFloat(point.longitude);
      
      if (isNaN(lat) || isNaN(lon)) {
        throw new Error(`${name}: coordinates must be valid numbers`);
      }
      
      if (lat < -90 || lat > 90) {
        throw new Error(`${name}: latitude must be between -90 and 90 (got: ${lat})`);
      }
      
      if (lon < -180 || lon > 180) {
        throw new Error(`${name}: longitude must be between -180 and 180 (got: ${lon})`);
      }
      
      return { lat, lon };
    };

    // Validate origin and destination coordinates
    let originCoords, destCoords;
    try {
      originCoords = validateCoordinates(origin, 'origin');
      destCoords = validateCoordinates(destination, 'destination');
    } catch (validationError) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: validationError.message,
        hint: 'Ensure coordinates are valid numbers within range'
      });
    }

    // Validate waypoints (if provided)
    const waypointCoords = [];
    if (waypoints && waypoints.length > 0) {
      for (let i = 0; i < waypoints.length; i++) {
        const wp = waypoints[i];
        if (!wp.latitude || !wp.longitude) {
          return res.status(400).json({ 
            error: 'Validation Error',
            message: `waypoints[${i}] must contain latitude and longitude`,
            details: {
              index: i,
              latitude: wp.latitude ? '✓ accepted' : '✗ missing',
              longitude: wp.longitude ? '✓ accepted' : '✗ missing'
            }
          });
        }
        
        try {
          const coords = validateCoordinates(wp, `waypoints[${i}]`);
          waypointCoords.push(coords);
        } catch (validationError) {
          return res.status(400).json({ 
            error: 'Validation Error',
            message: validationError.message,
            waypointIndex: i
          });
        }
      }
    }

    // Build coordinates string for OSRM API
    // Format: "longitude,latitude;longitude,latitude;..."
    // IMPORTANT: OSRM uses [longitude, latitude] format, NOT [latitude, longitude]!
    const coords = [
      `${originCoords.lon},${originCoords.lat}`,
      ...waypointCoords.map(pt => `${pt.lon},${pt.lat}`),
      `${destCoords.lon},${destCoords.lat}`,
    ].join(';');

    // Build URL for OSRM API
    // overview=full - get full route geometry
    // geometries=geojson - use GeoJSON format for coordinates
    // steps=true - get turn-by-turn instructions
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`;

    console.log(`[Directions API] Requesting route: ${origin.latitude},${origin.longitude} → ${destination.latitude},${destination.longitude}`);
    if (waypoints.length > 0) {
      console.log(`[Directions API] Waypoints: ${waypoints.length}`);
    }

    // Request to OSRM API
    const response = await axios.get(url, {
      timeout: 10000, // 10 seconds timeout
      headers: {
        'User-Agent': 'GasGoFuel/1.0'
      }
    });

    // Check OSRM response
    if (!response.data || !response.data.routes || response.data.routes.length === 0) {
      return res.status(404).json({ 
        error: 'Route Not Found',
        message: 'OSRM could not calculate a route between the specified points',
        hint: 'Ensure coordinates are on roads (not in ocean or inaccessible areas)',
        osrmCode: response.data?.code || 'unknown'
      });
    }

    console.log(`[Directions API] Route calculated successfully. Distance: ${(response.data.routes[0].distance / 1000).toFixed(2)} km`);

    // IMPORTANT: Return OSRM response directly (same format as before)
    // Do NOT wrap it in { success: true, data: ... } to maintain compatibility with frontend
    res.json(response.data);

  } catch (err) {
    // Error handling
    console.error('[Directions API] Error:', err.message);
    
    // Timeout error
    if (err.code === 'ECONNABORTED') {
      return res.status(504).json({ 
        error: 'Gateway Timeout',
        message: 'OSRM API did not respond in time',
        hint: 'Try again in a few seconds'
      });
    }

    // Network error
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'Service Unavailable',
        message: 'Could not connect to OSRM API',
        hint: 'Check your internet connection or try again later'
      });
    }

    // OSRM API error
    if (err.response) {
      return res.status(err.response.status || 500).json({ 
        error: 'OSRM API Error',
        message: 'Error getting route from OSRM',
        details: err.response.data || err.message,
        statusCode: err.response.status
      });
    }

    // General error
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'An unexpected error occurred while calculating the route',
      details: err.message
    });
  }
});

module.exports = router;