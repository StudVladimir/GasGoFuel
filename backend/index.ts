import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth";
import directionsRoute from './routes/directions';
import geocodeRoute from './routes/geocode';
import stationsRoute from './routes/stations';
import planRoute from './routes/plan';
import vehiclesRoute from './routes/vehicles';
import searchHistoryRoute from './routes/searchHistory';


const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0'

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or Postman)
      if (!origin) return callback(null, true);

      // Allow these origins
      const allowedOrigins = [
        'https://fueltrip.mobile',
        'http://localhost:8081',
        'http://192.168.1.109:8081',
        /^http:\/\/192\.168\.\d+\.\d+:8081$/, // Any local network IP
      ];

      const isAllowed = allowedOrigins.some(allowed => {
        if (allowed instanceof RegExp) {
          return allowed.test(origin);
        }
        return allowed === origin;
      });

      if (isAllowed) {
        callback(null, true);
      } else {
        console.log(`[CORS] Blocked origin: ${origin}`);
        callback(null, true); // Allow anyway for development
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  })
);


// Use morgan for HTTP request logging
// 'dev' format: :method :url :status :response-time ms - :res[content-length]
app.use(morgan('dev'));

app.all('/api/auth/{*any}', toNodeHandler(auth));

app.use(express.json({ limit: '10mb' }));

// Example endpoint
app.get('/api/message', (req: Request, res: Response) => {
  res.json({ message: 'Hello from backend!' });
});


// Core routes (preserved)
app.use('/api/directions', directionsRoute);
app.use('/api/geocode', geocodeRoute);
app.use('/api/stations', stationsRoute);
app.use('/api/plan', planRoute);

// New routes
app.use('/api/vehicles', vehiclesRoute);
app.use('/api/search-history', searchHistoryRoute);

app.listen(PORT, HOST, () => {
  console.log(`Backend running on http://${HOST}:${PORT}`);
});


