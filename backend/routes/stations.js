const express = require('express');
const axios = require('axios');
const router = express.Router();

// POST /api/stations
// body: { geometry: { type: 'LineString', coordinates: [[lon,lat], ...] }, radiusMeters?: number }
router.post('/', async (req, res) => {
  const { geometry, radiusMeters = 300 } = req.body;

  if (!geometry || !geometry.coordinates || !Array.isArray(geometry.coordinates)) {
    return res.status(400).json({ error: 'geometry (GeoJSON LineString) with coordinates is required' });
  }

  // compute bbox for the geometry
  const lats = geometry.coordinates.map((c) => c[1]);
  const lons = geometry.coordinates.map((c) => c[0]);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  // convert radiusMeters to degrees roughly (latitude)
  const bufferDeg = (radiusMeters || 0) / 111000; // approx

  const south = minLat - bufferDeg;
  const north = maxLat + bufferDeg;
  const west = minLon - bufferDeg;
  const east = maxLon + bufferDeg;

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

  try {
    const url = 'https://overpass-api.de/api/interpreter';
    const response = await axios.post(url, query, {
      headers: { 'Content-Type': 'text/plain' },
    });

    if (!response.data || !response.data.elements) {
      return res.json({ stations: [] });
    }

    const stationsMap = new Map();
    response.data.elements.forEach((el) => {
      let lat = el.lat;
      let lon = el.lon;
      if (!lat || !lon) {
        if (el.center) {
          lat = el.center.lat;
          lon = el.center.lon;
        }
      }
      if (!lat || !lon) return;

      const name = (el.tags && (el.tags.name || el.tags.brand || el.tags.operator)) || 'Fuel';
      const key = `${el.type}/${el.id}`;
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

    const stations = Array.from(stationsMap.values());
    res.json({ stations });
  } catch (err) {
    console.error('Overpass error', err && err.message);
    res.status(500).json({ error: 'Failed to fetch stations from Overpass' });
  }
});

module.exports = router;
