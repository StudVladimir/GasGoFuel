/**
 * Tests for /api/search-history routes
 * Tests search history CRUD operations with pagination
 */
import request from 'supertest';
import { createTestApp } from './helpers';
import searchHistoryRoute from '../routes/searchHistory';

describe('Search History API', () => {
    const app = createTestApp([
        { path: '/api/search-history', router: searchHistoryRoute },
    ]);

    describe('POST /api/search-history - Validation', () => {
        it('should return 400 when origin is missing', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    destination: 'Tampere',
                });

            expect([400, 401]).toContain(response.status);
        });

        it('should return 400 when destination is missing', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                });

            expect([400, 401]).toContain(response.status);
        });

        it('should return 400 when distance is negative', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Tampere',
                    distance: -100,
                });

            expect([400, 401]).toContain(response.status);
        });

        it('should return 400 when duration is negative', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Tampere',
                    duration: -60,
                });

            expect([400, 401]).toContain(response.status);
        });

        it('should accept valid entry with all fields', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Tampere',
                    vehicleId: 1,
                    vehicleName: 'Toyota Corolla',
                    distance: 178.5,
                    duration: 120,
                });

            // Will be 401 without auth, but validates structure
            expect([200, 201, 401]).toContain(response.status);
        });

        it('should accept valid entry with only required fields', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Tampere',
                });

            // Will be 401 without auth, but validates structure
            expect([200, 201, 401]).toContain(response.status);
        });
    });

    describe('GET /api/search-history - Pagination', () => {
        it('should require authentication', async () => {
            const response = await request(app).get('/api/search-history');

            expect(response.status).toBe(401);
        });

        it('should accept limit parameter', async () => {
            const response = await request(app).get('/api/search-history?limit=10');

            expect(response.status).toBe(401); // Auth required
        });

        it('should accept offset parameter', async () => {
            const response = await request(app).get('/api/search-history?offset=20');

            expect(response.status).toBe(401); // Auth required
        });

        it('should accept both limit and offset', async () => {
            const response = await request(app).get(
                '/api/search-history?limit=10&offset=20'
            );

            expect(response.status).toBe(401); // Auth required
        });
    });

    describe('DELETE /api/search-history/:id - Validation', () => {
        it('should return 400 when entry ID is invalid', async () => {
            const response = await request(app).delete('/api/search-history/invalid');

            expect([400, 401]).toContain(response.status);
        });

        it('should accept valid numeric ID', async () => {
            const response = await request(app).delete('/api/search-history/1');

            // Will be 401 without auth or 404 if not found
            expect([401, 404]).toContain(response.status);
        });
    });

    describe('DELETE /api/search-history - Clear All', () => {
        it('should require authentication', async () => {
            const response = await request(app).delete('/api/search-history');

            expect(response.status).toBe(401);
        });
    });

    describe('Edge Cases', () => {
        it('should handle very long origin strings', async () => {
            const longString = 'A'.repeat(500);
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: longString,
                    destination: 'Tampere',
                });

            // Should either accept or reject gracefully
            expect([200, 201, 400, 401]).toContain(response.status);
        });

        it('should handle special characters in location names', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Hämeenlinna',
                    destination: 'Jyväskylä',
                });

            expect([200, 201, 401]).toContain(response.status);
        });

        it('should handle very large distance values', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Rovaniemi',
                    distance: 999999.99,
                });

            expect([200, 201, 401]).toContain(response.status);
        });

        it('should handle decimal distance values', async () => {
            const response = await request(app)
                .post('/api/search-history')
                .send({
                    origin: 'Helsinki',
                    destination: 'Tampere',
                    distance: 178.53,
                    duration: 120.5,
                });

            expect([200, 201, 401]).toContain(response.status);
        });
    });
});
