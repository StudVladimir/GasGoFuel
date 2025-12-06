import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import directionsRoute from './routes/directions';
import geocodeRoute from './routes/geocode';
import stationsRoute from './routes/stations';
import planRoute from './routes/plan';


const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0'

app.use(
  cors({
    origin: "https://fueltrip.mobile", // Replace with your frontend's origin
    methods: ["GET", "POST", "PUT", "DELETE"], // Specify allowed HTTP methods
    credentials: true, // Allow credentials (cookies, authorization headers, etc.)
  })
);


// Use morgan for HTTP request logging
// 'dev' format: :method :url :status :response-time ms - :res[content-length]
app.use(morgan('dev'));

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

app.listen(PORT, HOST, () => {
  console.log(`Backend running on http://${HOST}:${PORT}`);
});


