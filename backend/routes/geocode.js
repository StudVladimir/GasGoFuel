const express = require('express');
const axios = require('axios');
const router = express.Router();

// POST /api/geocode
// body: { q: 'address or city or full place' }
router.post('/', async (req, res) => {
  const { q } = req.body;
  if (!q) {
    return res.status(400).json({ error: 'q (query) is required' });
  }

  const url = 'https://nominatim.openstreetmap.org/search';

  try {
    const response = await axios.get(url, {
      params: {
        q,
        format: 'json',
        addressdetails: 1,
        limit: 1,
      },
      headers: {
        // Nominatim requires a valid User-Agent. Replace with your app/contact if needed.
        'User-Agent': 'GasGoFuel/1.0 (dev)'
      }
    });

    if (!response.data || response.data.length === 0) {
      return res.status(404).json({ error: 'No geocoding results' });
    }

    const r = response.data[0];
    res.json({
      latitude: parseFloat(r.lat),
      longitude: parseFloat(r.lon),
      display_name: r.display_name,
      raw: r,
    });
  } catch (err) {
    console.error('Geocoding error', err && err.message);
    res.status(500).json({ error: 'Geocoding failed' });
  }
});

module.exports = router;
