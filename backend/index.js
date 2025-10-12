const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

const directionsRoute = require('./routes/directions');

app.use(cors());
app.use(express.json());

app.get('/api/message', (req, res) => {
  res.json({ message: 'Hello from backend!' });
});

app.use('/api/directions', directionsRoute);

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});