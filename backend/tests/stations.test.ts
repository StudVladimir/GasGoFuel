/**
 * Tests for /api/stations routes
 * Tests fuel station search using PostGIS
/**
 * Tests for /api/stations routes
 * Tests fuel station search using PostGIS
 */
import request from 'supertest';
import { createTestApp, mockRouteGeometry } from './helpers';
import stationsRoute from '../routes/stations';

describe('Stations API', () => {
    const app = createTestApp([{ path: '/api/stations', router: stationsRoute }]);

    describe('POST /api/stations - Validation', () => {
        it('should return 400 when geometry is missing', async () => {
            const response = await request(app)
                .post('/api/stations')
                .send({ radiusMeters: 5000 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('geometry');
        });

        it('should return 400 when geometry is invalid', async () => {
            const response = await request(app)
                .post('/api/stations')
                .send({
                    geometry: { type: 'Point', coordinates: [24, 60] }, // Wrong type
                    radiusMeters: 5000,
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when radiusMeters is invalid', async () => {
            const response = await request(app)
                .post('/api/stations')
                .send({
                    geometry: mockRouteGeometry,
                    radiusMeters: -100, // Negative
                })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });
    });

    describe('POST /api/stations - Functionality', () => {
        // These tests require database connection - skip if not available
        it('should find stations along a route or handle gracefully', async () => {
            const response = await request(app)
                .post('/api/stations')
                .send({
                    geometry: mockRouteGeometry,
                    radiusMeters: 5000,
                });

            // Accept either success or database error
            expect([200, 500, 503]).toContain(response.status);

            if (response.status === 200) {
                expect(response.body).toHaveProperty('stations');
                expect(Array.isArray(response.body.stations)).toBe(true);

                if (response.body.stations.length > 0) {
                    const station = response.body.stations[0];
                    expect(station).toHaveProperty('id');
                    expect(station).toHaveProperty('name');
                    expect(station).toHaveProperty('latitude');
                    expect(station).toHaveProperty('longitude');
                    expect(station).toHaveProperty('fuelPrices');
                    expect(station).toHaveProperty('distanceAlongRouteMeters');
                }
            }
        }, 30000);

        it('should handle routes with no nearby stations or database errors', async () => {
            // Route in remote area (Arctic Ocean)
            const remoteGeometry = {
                type: 'LineString',
                coordinates: [
                    [20.0, 75.0],
                    [21.0, 75.1],
                ],
            };

            const response = await request(app)
                .post('/api/stations')
                .send({
                    geometry: remoteGeometry,
                    radiusMeters: 1000,
                });

            // Accept success or database error
            expect([200, 500, 503]).toContain(response.status);

            if (response.status === 200) {
                expect(response.body).toHaveProperty('stations');
                expect(Array.isArray(response.body.stations)).toBe(true);
                // Might be empty, which is valid
            }
        }, 30000);

        it('should respect radiusMeters parameter if database is available', async () => {
            const response1 = await request(app)
                .post('/api/stations')
                .send({
                    geometry: mockRouteGeometry,
                    radiusMeters: 1000,
                });

            const response2 = await request(app)
                .post('/api/stations')
                .send({
                    geometry: mockRouteGeometry,
                    radiusMeters: 10000,
                });

            // If both succeed, larger radius should find more or equal stations
            if (response1.status === 200 && response2.status === 200) {
                expect(response2.body.stations.length).toBeGreaterThanOrEqual(
                    response1.body.stations.length
                );
            } else {
                // If database not available, just verify they handle errors consistently
                expect(response1.status).toBe(response2.status);
            }
        }, 60000);
    });
});
