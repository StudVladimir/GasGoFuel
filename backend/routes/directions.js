const express = require('express');
const axios = require('axios');
const router = express.Router();

// POST /api/directions
router.post('/', async (req, res) => {
  const { origin, destination, waypoints = [] } = req.body;
  
  if (!origin || !destination) {
    return res.status(400).json({ error: 'origin and destination are required' });
  }

  const coords = [
    `${origin.longitude},${origin.latitude}`,
    ...waypoints.map(pt => `${pt.longitude},${pt.latitude}`),
    `${destination.longitude},${destination.latitude}`,
  ].join(';');

  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`;

  try {
    const response = await axios.get(url);
    res.json(response.data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch route from OSRM' });
  }
});

module.exports = router;