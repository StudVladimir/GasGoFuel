const express = require('express');
const axios = require('axios');
const router = express.Router();

// POST /api/stations
// body: { geometry: { type: 'LineString', coordinates: [[lon,lat], ...] }, radiusMeters?: number }
router.post('/', async (req, res) => {
  const { geometry, radiusMeters = 3000 } = req.body;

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

  let stations = Array.from(stationsMap.values());
  console.log(`[stations] overpass returned ${stations.length} raw stations for bbox [${south},${west},${north},${east}] (radiusMeters=${radiusMeters})`);

    // Helper: convert lat/lon to planar meters (equirectangular approx)
    const R = 6371000; // earth radius meters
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

      return { ...s, distanceToRouteMeters: Math.round(minDist), distanceAlongRouteMeters: Math.round(bestAlong) };
    });

    // Filter by radiusMeters and sort by distanceAlongRouteMeters
    stations = stations.filter(s => s.distanceToRouteMeters <= (radiusMeters || 0)).sort((a, b) => a.distanceAlongRouteMeters - b.distanceAlongRouteMeters);

    res.json({ stations });
  } catch (err) {
    console.error('Overpass error', err && err.message);
    res.status(500).json({ error: 'Failed to fetch stations from Overpass' });
  }
});

module.exports = router;
