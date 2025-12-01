import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";

function logger(req: Request, res: Response, next: NextFunction): void {
  console.log(`${req.method} ${req.url}`);
  next();
}


//
import directionsRoute from './routes/directions';
import geocodeRoute from './routes/geocode';
import stationsRoute from './routes/stations';
import planRoute from './routes/plan';


const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0'

app.use(cors());

const logger = (req: Request, res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
};

app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(logger)
app.use(express.json());

// Example endpoint
app.get('/api/message', (req: Request, res: Response) => {
  res.json({ message: 'Hello from backend!' });
});


app.use('/api/directions', directionsRoute);
app.use('/api/geocode', geocodeRoute);
app.use('/api/stations', stationsRoute);
app.use('/api/plan', planRoute);

app.listen(PORT, HOST, () => {
  console.log(`Backend running on http://${HOST}:${PORT}`);
});


