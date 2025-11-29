const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

const directionsRoute = require('./routes/directions');
const geocodeRoute = require('./routes/geocode');
const stationsRoute = require('./routes/stations');
const planRoute = require('./routes/plan');

app.use(cors());
// Increase JSON payload limit to handle large route geometries
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from backend!' });
});

app.use('/api/directions', directionsRoute);
app.use('/api/geocode', geocodeRoute);
app.use('/api/stations', stationsRoute);
app.use('/api/plan', planRoute);

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});