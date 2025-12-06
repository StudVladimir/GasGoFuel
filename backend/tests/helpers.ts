/**
 * Test setup and utilities for backend API tests
 */
import express, { Express } from 'express';
import request from 'supertest';

/**
 * Create a test Express app with routes
 * This allows us to test routes in isolation
 */
export function createTestApp(routes: { path: string; router: any }[]): Express {
    const app = express();

    // Middleware
    app.use(express.json());

    // Register routes
    routes.forEach(({ path, router }) => {
        app.use(path, router);
    });

    return app;
}

/**
 * Common test data for Finnish locations
 */
export const testLocations = {
    helsinki: {
        name: 'Helsinki, Finland',
        lat: 60.1695,
        lon: 24.9354,
    },
    tampere: {
        name: 'Tampere, Finland',
        lat: 61.4978,
        lon: 23.7610,
    },
    turku: {
        name: 'Turku, Finland',
        lat: 60.4518,
        lon: 22.2666,
    },
    oulu: {
        name: 'Oulu, Finland',
        lat: 65.0121,
        lon: 25.4651,
    },
};

/**
 * Mock fuel station data
 */
export const mockStation = {
    id: 1,
    name: 'Test Station',
    latitude: 60.5,
    longitude: 24.5,
    brand: 'Test Brand',
    fuelPrices: {
        '95': 1.75,
        '98': 1.85,
        'diesel': 1.65,
    },
    distanceAlongRouteMeters: 50000,
};

/**
 * Mock route geometry (simple line)
 */
export const mockRouteGeometry = {
    type: 'LineString',
    coordinates: [
        [24.9354, 60.1695], // Helsinki
        [25.0, 60.2],
        [25.1, 60.3],
        [23.7610, 61.4978], // Tampere
    ],
};

/**
 * Helper to make authenticated requests
 * (for future use when testing authenticated endpoints)
 */
export function authenticatedRequest(app: Express, token: string) {
    return {
        get: (url: string) => request(app).get(url).set('Authorization', `Bearer ${token}`),
        post: (url: string) => request(app).post(url).set('Authorization', `Bearer ${token}`),
        put: (url: string) => request(app).put(url).set('Authorization', `Bearer ${token}`),
        delete: (url: string) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
    };
}

/**
 * Sleep helper for async tests
 */
export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
