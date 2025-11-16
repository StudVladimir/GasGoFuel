import express, { Request, Response } from 'express';
import cors from 'cors';
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";

//
import directionsRoute from './routes/directions';
import geocodeRoute from './routes/geocode';
import stationsRoute from './routes/stations';
import planRoute from './routes/plan';


const app = express();
const PORT = 3000;

app.use(cors());

app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(express.json());

// Example endpoint
app.get('/api/message', (req: Request, res: Response) => {
  res.json({ message: 'Hello from backend!' });
});


app.use('/api/directions', directionsRoute);
app.use('/api/geocode', geocodeRoute);
app.use('/api/stations', stationsRoute);
app.use('/api/plan', planRoute);

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});


