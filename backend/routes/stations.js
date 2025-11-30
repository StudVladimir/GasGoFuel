const express = require('express');
const axios = require('axios');
const { fetchPricesForStations } = require('../services/fuelPrices');
const router = express.Router();

/**
 * POST /api/stations
 * 
 * Finds fuel stations along a route within a specified radius.
 * Uses Overpass API (OpenStreetMap) to find stations and calculates
 * their distance to the route and position along the route.
 * 
 * @body {Object} geometry - GeoJSON LineString representing the route
 * @body {string} geometry.type - Must be "LineString"
 * @body {Array} geometry.coordinates - Array of [longitude, latitude] pairs
 * @body {number} [radiusMeters=3000] - Search radius in meters (100-50000)
 * 
 * @returns {Object} Result object
 * @returns {Array} stations - Array of fuel stations with prices and distances
 * @returns {number} stations[].id - Station ID from OpenStreetMap
 * @returns {number} stations[].latitude - Station latitude
 * @returns {number} stations[].longitude - Station longitude
 * @returns {string} stations[].name - Station name
 * @returns {number} stations[].distanceToRouteMeters - Distance from station to route
 * @returns {number} stations[].distanceAlongRouteMeters - Position along route
 * @returns {Object} stations[].fuelPrices - Fuel prices (mock data)
 */
router.post('/', async (req, res) => {
  try {
    const { geometry, radiusMeters = 3000 } = req.body;

    // ===== VALIDATION SECTION =====

    // Validation: Check if geometry is provided
    if (!geometry) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'geometry is required',
        hint: 'Provide a GeoJSON LineString with route coordinates',
        example: {
          geometry: {
            type: 'LineString',
            coordinates: [[24.9354, 60.1695], [23.7610, 61.4978]]
          }
        }
      });
    }

    // Validation: Check geometry structure
    if (!geometry.coordinates || !Array.isArray(geometry.coordinates)) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'geometry must contain a coordinates array',
        hint: 'Ensure geometry follows GeoJSON LineString format'
      });
    }

    // Validation: Check minimum number of coordinates
    if (geometry.coordinates.length < 2) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'geometry.coordinates must contain at least 2 points',
        received: geometry.coordinates.length,
        hint: 'A route needs at least origin and destination'
      });
    }

    // Validation: Check radiusMeters range
    const radius = Number(radiusMeters);
    if (isNaN(radius)) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'radiusMeters must be a valid number',
        received: radiusMeters,
        hint: 'Use a number between 100 and 50000 (meters)'
      });
    }

    if (radius < 100 || radius > 50000) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'radiusMeters must be between 100 and 50000 meters',
        received: radius,
        hint: 'Use 100m minimum (very close) to 50km maximum'
      });
    }

    // Validation: Check each coordinate pair
    for (let i = 0; i < geometry.coordinates.length; i++) {
      const coord = geometry.coordinates[i];
      
      if (!Array.isArray(coord) || coord.length < 2) {
        return res.status(400).json({ 
          error: 'Validation Error',
          message: `coordinates[${i}] must be an array of [longitude, latitude]`,
          received: coord,
          hint: 'Each coordinate must be [longitude, latitude] format'
        });
      }

      const [lon, lat] = coord;
      
      if (typeof lon !== 'number' || typeof lat !== 'number' || isNaN(lon) || isNaN(lat)) {
        return res.status(400).json({ 
          error: 'Validation Error',
          message: `coordinates[${i}] contains invalid numbers`,
          received: { longitude: lon, latitude: lat },
          hint: 'Coordinates must be valid numbers'
        });
      }

      if (lat < -90 || lat > 90) {
        return res.status(400).json({ 
          error: 'Validation Error',
          message: `coordinates[${i}] latitude out of range`,
          received: lat,
          hint: 'Latitude must be between -90 and 90'
        });
      }

      if (lon < -180 || lon > 180) {
        return res.status(400).json({ 
          error: 'Validation Error',
          message: `coordinates[${i}] longitude out of range`,
          received: lon,
          hint: 'Longitude must be between -180 and 180'
        });
      }
    }

    // ===== BOUNDING BOX COMPUTATION =====

    // Compute bounding box for the geometry
    const lats = geometry.coordinates.map((c) => c[1]);
    const lons = geometry.coordinates.map((c) => c[0]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    // Sanity check: bbox should be valid
    if (!isFinite(minLat) || !isFinite(maxLat) || !isFinite(minLon) || !isFinite(maxLon)) {
      return res.status(400).json({ 
        error: 'Validation Error',
        message: 'Could not compute valid bounding box from coordinates',
        hint: 'Check that all coordinates are valid numbers'
      });
    }

    // Convert radiusMeters to degrees roughly (latitude)
    // 1 degree latitude ≈ 111km, so we divide by 111000
    const bufferDeg = radius / 111000;

    const south = minLat - bufferDeg;
    const north = maxLat + bufferDeg;
    const west = minLon - bufferDeg;
    const east = maxLon + bufferDeg;

    console.log(`[Stations API] Searching for stations in bbox [${south.toFixed(4)}, ${west.toFixed(4)}, ${north.toFixed(4)}, ${east.toFixed(4)}] with radius ${radius}m`);

    // ===== OVERPASS API REQUEST =====

    // Build Overpass QL query to find fuel stations in bbox
    const query = `
[out:json][timeout:25];
(
  node["amenity"="fuel"](${south},${west},${north},${east});
  way["amenity"="fuel"](${south},${west},${north},${east});
  relation["amenity"="fuel"](${south},${west},${north},${east});
);
out center;
`;

    // Request to Overpass API
    const url = 'https://overpass-api.de/api/interpreter';
    const response = await axios.post(url, query, {
      headers: { 'Content-Type': 'text/plain' },
      timeout: 30000, // 30 seconds timeout (Overpass can be slow)
    });

    // Check Overpass response
    if (!response.data || !response.data.elements) {
      console.log(`[Stations API] Overpass returned no elements`);
      return res.json({ stations: [] });
    }

    // ===== PARSE STATIONS FROM OVERPASS =====

    const stationsMap = new Map();
    response.data.elements.forEach((el) => {
      let lat = el.lat;
      let lon = el.lon;
      
      // For ways and relations, coordinates are in 'center' field
      if (!lat || !lon) {
        if (el.center) {
          lat = el.center.lat;
          lon = el.center.lon;
        }
      }
      
      // Skip if no coordinates found
      if (!lat || !lon) return;

      const name = (el.tags && (el.tags.name || el.tags.brand || el.tags.operator)) || 'Fuel Station';
      const key = `${el.type}/${el.id}`;
      
      // Avoid duplicates
      if (!stationsMap.has(key)) {
        stationsMap.set(key, {
          id: el.id,
          osm_type: el.type,
          latitude: lat,
          longitude: lon,
          name,
          tags: el.tags || {},
        });
      }
    });

    let stations = Array.from(stationsMap.values());
    console.log(`[Stations API] Overpass returned ${stations.length} stations in bbox (before distance filtering)`);

    // If no stations found, return early
    if (stations.length === 0) {
      return res.json({ stations: [] });
    }

    // ===== DISTANCE CALCULATIONS =====

    // Helper: convert lat/lon to planar meters (equirectangular approximation)
    const R = 6371000; // Earth radius in meters
    const deg2rad = Math.PI / 180;
    
    function latLonToXY(lat, lon) {
      const x = lon * deg2rad * R * Math.cos(lat * deg2rad);
      const y = lat * deg2rad * R;
      return { x, y };
    }

    // Precompute polyline points in XY and cumulative distances along route
    const route = geometry.coordinates.map(([lon, lat]) => ({ lat, lon }));
    const routeXY = route.map(p => latLonToXY(p.lat, p.lon));
    const segLengths = [];
    let cum = [0];
    
    for (let i = 0; i < routeXY.length - 1; i++) {
      const a = routeXY[i];
      const b = routeXY[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const L = Math.sqrt(dx * dx + dy * dy);
      segLengths.push(L);
      cum.push((cum[cum.length - 1] || 0) + L);
    }

    // For each station compute min distance to polyline and distance along route
    stations = stations.map(s => {
      const pXY = latLonToXY(s.latitude, s.longitude);
      let minDist = Infinity;
      let bestAlong = 0;

      for (let i = 0; i < routeXY.length - 1; i++) {
        const a = routeXY[i];
        const b = routeXY[i + 1];
        const vx = b.x - a.x;
        const vy = b.y - a.y;
        const wx = pXY.x - a.x;
        const wy = pXY.y - a.y;
        const vlen2 = vx * vx + vy * vy;
        
        // Project point onto line segment
        const t = vlen2 === 0 ? 0 : Math.max(0, Math.min(1, (vx * wx + vy * wy) / vlen2));
        const projx = a.x + t * vx;
        const projy = a.y + t * vy;
        const dx = pXY.x - projx;
        const dy = pXY.y - projy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < minDist) {
          minDist = dist;
          bestAlong = (cum[i] || 0) + t * (segLengths[i] || 0);
        }
      }

      return { 
        ...s, 
        distanceToRouteMeters: Math.round(minDist), 
        distanceAlongRouteMeters: Math.round(bestAlong) 
      };
    });

    // Filter by radiusMeters and sort by distanceAlongRouteMeters
    stations = stations
      .filter(s => s.distanceToRouteMeters <= radius)
      .sort((a, b) => a.distanceAlongRouteMeters - b.distanceAlongRouteMeters);

    console.log(`[Stations API] After filtering: ${stations.length} stations within ${radius}m of route`);

    // ===== ATTACH FUEL PRICES =====

    // Fetch fuel prices for all stations
    // Currently uses mock data from fuelPrices service
    // When real API is available, update the service implementation
    stations = await fetchPricesForStations(stations);

    // IMPORTANT: Return original format { stations: [...] } for frontend compatibility
    res.json({ stations });

  } catch (err) {
    // Error handling
    console.error('[Stations API] Error:', err.message);
    
    // Timeout error
    if (err.code === 'ECONNABORTED') {
      return res.status(504).json({ 
        error: 'Gateway Timeout',
        message: 'Overpass API did not respond in time',
        hint: 'The route area might be too large, try a smaller radius or try again later'
      });
    }

    // Network error
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'Service Unavailable',
        message: 'Could not connect to Overpass API',
        hint: 'Check your internet connection or try again later'
      });
    }

    // Rate limiting (HTTP 429) or Too Many Requests from Overpass
    if (err.response && err.response.status === 429) {
      return res.status(429).json({ 
        error: 'Too Many Requests',
        message: 'Rate limit exceeded for Overpass API',
        hint: 'Wait a moment before making another stations request',
        retryAfter: err.response.headers['retry-after'] || '60 seconds'
      });
    }

    // Overpass API specific errors
    if (err.response && err.response.status === 504) {
      return res.status(504).json({ 
        error: 'Gateway Timeout',
        message: 'Overpass API query took too long',
        hint: 'Try reducing the search radius or simplifying the route'
      });
    }

    // Overpass API error
    if (err.response) {
      return res.status(err.response.status || 500).json({ 
        error: 'Overpass API Error',
        message: 'Error getting stations data from Overpass',
        details: err.response.data || err.message,
        statusCode: err.response.status
      });
    }

    // General error
    res.status(500).json({ 
      error: 'Internal Server Error',
      message: 'An unexpected error occurred while fetching stations',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

module.exports = router;
