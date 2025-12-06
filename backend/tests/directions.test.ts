/**
 * Tests for /api/directions routes
 * Tests route calculation using OSRM
 */
import request from 'supertest';
import { createTestApp, testLocations } from './helpers';
import directionsRoute from '../routes/directions';

describe('Directions API', () => {
    const app = createTestApp([{ path: '/api/directions', router: directionsRoute }]);

    describe('POST /api/directions', () => {
        it('should calculate route between two valid points', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    origin: {
                        latitude: testLocations.helsinki.lat,
                        longitude: testLocations.helsinki.lon,
                    },
                    destination: {
                        latitude: testLocations.tampere.lat,
                        longitude: testLocations.tampere.lon,
                    },
                })
                .expect(200);

            // OSRM returns routes array
            expect(response.body).toHaveProperty('routes');
            expect(Array.isArray(response.body.routes)).toBe(true);
            expect(response.body.routes.length).toBeGreaterThan(0);

            const route = response.body.routes[0];
            expect(route).toHaveProperty('geometry');
            expect(route).toHaveProperty('distance');
            expect(route).toHaveProperty('duration');
            expect(route).toHaveProperty('legs');
            expect(route.geometry).toHaveProperty('type', 'LineString');
            expect(route.geometry).toHaveProperty('coordinates');
            expect(Array.isArray(route.geometry.coordinates)).toBe(true);
            expect(route.distance).toBeGreaterThan(0);
            expect(route.duration).toBeGreaterThan(0);
        }, 20000);

        it('should return 400 when origin is missing', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    destination: {
                        latitude: testLocations.tampere.lat,
                        longitude: testLocations.tampere.lon,
                    },
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('origin');
        });

        it('should return 400 when destination is missing', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    origin: {
                        latitude: testLocations.helsinki.lat,
                        longitude: testLocations.helsinki.lon,
                    },
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('destination');
        });

        it('should return 400 when coordinates are invalid', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    origin: { latitude: 'invalid', longitude: 'invalid' },
                    destination: { latitude: 60, longitude: 24 },
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when coordinates are out of range', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    origin: { latitude: 200, longitude: 300 }, // Invalid
                    destination: { latitude: 60, longitude: 24 },
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should handle very short routes', async () => {
            const response = await request(app)
                .post('/api/directions')
                .send({
                    origin: {
                        latitude: 60.1695,
                        longitude: 24.9354,
                    },
                    destination: {
                        latitude: 60.1700, // Very close
                        longitude: 24.9360,
                    },
                })
                .expect(200);

            expect(response.body).toHaveProperty('routes');
            expect(response.body.routes[0].distance).toBeGreaterThan(0);
        }, 20000);
    });
});
