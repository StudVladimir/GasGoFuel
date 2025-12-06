/**
 * Tests for /api/geocode routes
 * Tests geocoding functionality using Nominatim API
 */
import request from 'supertest';
import nock from 'nock';
import { createTestApp, testLocations } from './helpers';
import geocodeRoute from '../routes/geocode';

describe('Geocode API', () => {
    const app = createTestApp([{ path: '/api/geocode', router: geocodeRoute }]);

    // Clean up nock after each test
    afterEach(() => {
        nock.cleanAll();
    });

    describe('POST /api/geocode', () => {
        it('should geocode a valid Finnish city', async () => {
            // Mock Nominatim API response
            nock('https://nominatim.openstreetmap.org')
                .get('/search')
                .query(true)
                .reply(200, [
                    {
                        lat: testLocations.helsinki.lat.toString(),
                        lon: testLocations.helsinki.lon.toString(),
                        display_name: 'Helsinki, Finland',
                        osm_id: 123456,
                    },
                ]);

            const response = await request(app)
                .post('/api/geocode')
                .send({ q: 'Helsinki, Finland' })
                .expect(200);

            expect(response.body).toHaveProperty('latitude');
            expect(response.body).toHaveProperty('longitude');
            expect(response.body).toHaveProperty('display_name');
            expect(response.body.latitude).toBeCloseTo(testLocations.helsinki.lat, 1);
            expect(response.body.longitude).toBeCloseTo(testLocations.helsinki.lon, 1);
        });

        it('should return 400 when query is missing', async () => {
            const response = await request(app)
                .post('/api/geocode')
                .send({})
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('required');
        });

        it('should return 400 when query is not a string', async () => {
            const response = await request(app)
                .post('/api/geocode')
                .send({ q: 12345 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('must be a string');
        });

        it('should return 400 when query is empty string', async () => {
            const response = await request(app)
                .post('/api/geocode')
                .send({ q: '   ' })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should handle invalid location gracefully', async () => {
            // Mock empty response for invalid location
            nock('https://nominatim.openstreetmap.org')
                .get('/search')
                .query(true)
                .reply(200, []);

            const response = await request(app)
                .post('/api/geocode')
                .send({ q: 'NonexistentCityXYZ123456' })
                .expect(404);

            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/geocode/search', () => {
        it('should search for locations', async () => {
            // Mock Nominatim search response
            nock('https://nominatim.openstreetmap.org')
                .get('/search')
                .query(true)
                .reply(200, [
                    {
                        lat: testLocations.tampere.lat.toString(),
                        lon: testLocations.tampere.lon.toString(),
                        display_name: 'Tampere, Finland',
                    },
                ]);

            const response = await request(app)
                .get('/api/geocode/search')
                .query({ q: 'Tampere' })
                .expect(200);

            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty('lat');
            expect(response.body[0]).toHaveProperty('lon');
            expect(response.body[0]).toHaveProperty('display_name');
        });

        it('should return 400 when query parameter is missing', async () => {
            const response = await request(app)
                .get('/api/geocode/search')
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should limit results to specified limit', async () => {
            // Mock limited results
            nock('https://nominatim.openstreetmap.org')
                .get('/search')
                .query(true)
                .reply(200, [
                    { lat: '60.1', lon: '24.9', display_name: 'Result 1' },
                    { lat: '60.2', lon: '24.8', display_name: 'Result 2' },
                    { lat: '60.3', lon: '24.7', display_name: 'Result 3' },
                ]);

            const response = await request(app)
                .get('/api/geocode/search')
                .query({ q: 'Helsinki', limit: 3 })
                .expect(200);

            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeLessThanOrEqual(3);
        });
    });

    describe('POST /api/geocode/both', () => {
        it('should geocode both origin and destination', async () => {
            // Mock both geocode requests
            nock('https://nominatim.openstreetmap.org')
                .get('/search')
                .query(true)
                .times(2)
                .reply(200, (uri) => {
                    if (uri.includes('Helsinki')) {
                        return [
                            {
                                lat: testLocations.helsinki.lat.toString(),
                                lon: testLocations.helsinki.lon.toString(),
                                display_name: 'Helsinki, Finland',
                            },
                        ];
                    } else {
                        return [
                            {
                                lat: testLocations.tampere.lat.toString(),
                                lon: testLocations.tampere.lon.toString(),
                                display_name: 'Tampere, Finland',
                            },
                        ];
                    }
                });

            const response = await request(app)
                .post('/api/geocode/both')
                .send({
                    origin: 'Helsinki, Finland',
                    destination: 'Tampere, Finland',
                })
                .expect(200);

            expect(response.body).toHaveProperty('origin');
            expect(response.body).toHaveProperty('destination');
            expect(response.body.origin).toHaveProperty('latitude');
            expect(response.body.origin).toHaveProperty('longitude');
            expect(response.body.destination).toHaveProperty('latitude');
            expect(response.body.destination).toHaveProperty('longitude');
        });

        it('should return 400 when origin is missing', async () => {
            const response = await request(app)
                .post('/api/geocode/both')
                .send({ destination: 'Tampere, Finland' })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when destination is missing', async () => {
            const response = await request(app)
                .post('/api/geocode/both')
                .send({ origin: 'Helsinki, Finland' })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });
    });
});
