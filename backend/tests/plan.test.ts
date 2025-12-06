/**
 * Tests for /api/plan routes
 * Tests fuel refueling plan calculation
 */
import request from 'supertest';
import { createTestApp, mockRouteGeometry, mockStation } from './helpers';
import planRoute from '../routes/plan';

describe('Plan API', () => {
    const app = createTestApp([{ path: '/api/plan', router: planRoute }]);

    const validPlanRequest = {
        geometry: mockRouteGeometry,
        fuelType: '95',
        consumption: 7.5,
        tankCapacity: 60,
        currentFuel: 30,
        radiusMeters: 5000,
    };

    describe('POST /api/plan - Validation', () => {
        it('should return 400 when geometry is missing', async () => {
            const { geometry, ...rest } = validPlanRequest;
            const response = await request(app)
                .post('/api/plan')
                .send(rest)
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('geometry');
        });

        it('should return 400 when fuelType is invalid', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({ ...validPlanRequest, fuelType: 'invalid' })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('fuelType');
        });

        it('should return 400 when consumption is invalid', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({ ...validPlanRequest, consumption: -5 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('consumption');
        });

        it('should return 400 when tankCapacity is invalid', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({ ...validPlanRequest, tankCapacity: 0 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('tankCapacity');
        });

        it('should return 400 when currentFuel exceeds tankCapacity', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({ ...validPlanRequest, currentFuel: 100, tankCapacity: 60 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.message).toContain('currentFuel');
        });

        it('should return 400 when radiusMeters is out of range', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({ ...validPlanRequest, radiusMeters: 100000 })
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });
    });

    describe('POST /api/plan - Functionality', () => {
        it('should return no refueling needed when current fuel is sufficient', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    currentFuel: 60, // Full tank
                    consumption: 5, // Low consumption
                })
                .expect(200);

            expect(response.body).toHaveProperty('feasible', true);
            expect(response.body).toHaveProperty('noRefuelingNeeded', true);
            expect(response.body.planStops).toHaveLength(0);
            expect(response.body.totalCost).toBe(0);
        }, 30000);

        it('should calculate refueling plan when stations are provided', async () => {
            const stations = [
                {
                    ...mockStation,
                    id: 1,
                    distanceAlongRouteMeters: 50000,
                },
                {
                    ...mockStation,
                    id: 2,
                    distanceAlongRouteMeters: 100000,
                },
            ];

            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    stations,
                })
                .expect(200);

            expect(response.body).toHaveProperty('feasible');

            if (response.body.feasible) {
                expect(response.body).toHaveProperty('planStops');
                expect(response.body).toHaveProperty('waypoints');
                expect(response.body).toHaveProperty('totalCost');
                expect(response.body).toHaveProperty('totalLiters');
                expect(Array.isArray(response.body.planStops)).toBe(true);
                expect(Array.isArray(response.body.waypoints)).toBe(true);
            }
        }, 30000);

        it('should handle different fuel types', async () => {
            const fuelTypes = ['95', '98', 'diesel'];

            for (const fuelType of fuelTypes) {
                const response = await request(app)
                    .post('/api/plan')
                    .send({
                        ...validPlanRequest,
                        fuelType,
                        stations: [
                            {
                                ...mockStation,
                                distanceAlongRouteMeters: 50000,
                            },
                        ],
                    })
                    .expect(200);

                expect(response.body).toHaveProperty('feasible');
            }
        }, 60000);

        it('should return infeasible when no stations are reachable', async () => {
            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    currentFuel: 1, // Very low fuel
                    stations: [], // No stations
                })
                .expect(200);

            expect(response.body).toHaveProperty('feasible', false);
            expect(response.body).toHaveProperty('cannotReachFirstStation');
        }, 30000);

        it('should calculate costs correctly', async () => {
            const pricePerLiter = 1.75;
            const stations = [
                {
                    ...mockStation,
                    fuelPrices: {
                        '95': pricePerLiter,
                        '98': 1.85,
                        'diesel': 1.65,
                    },
                    distanceAlongRouteMeters: 50000,
                },
            ];

            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    stations,
                })
                .expect(200);

            if (response.body.feasible && response.body.planStops.length > 0) {
                // Verify cost calculation
                const totalCost = response.body.planStops.reduce(
                    (sum: number, stop: any) => sum + stop.cost,
                    0
                );
                expect(response.body.totalCost).toBeCloseTo(totalCost, 2);

                // Verify each stop has correct cost
                response.body.planStops.forEach((stop: any) => {
                    expect(stop.cost).toBeCloseTo(
                        stop.buyLiters * stop.pricePerLiter,
                        2
                    );
                });
            }
        }, 30000);
    });

    describe('POST /api/plan - Edge Cases', () => {
        it('should handle very long routes', async () => {
            const longGeometry = {
                type: 'LineString',
                coordinates: [
                    [24.9354, 60.1695], // Helsinki
                    [25.0, 60.5],
                    [25.5, 61.0],
                    [26.0, 61.5],
                    [26.5, 62.0],
                    [27.0, 62.5],
                    [27.5, 63.0],
                    [28.0, 63.5],
                    [28.5, 64.0],
                    [29.0, 64.5],
                    [29.5, 65.0],
                    [25.4651, 65.0121], // Oulu
                ],
            };

            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    geometry: longGeometry,
                });

            // Should either succeed or timeout gracefully
            expect([200, 504]).toContain(response.status);
        }, 60000);

        it('should handle very short routes', async () => {
            const shortGeometry = {
                type: 'LineString',
                coordinates: [
                    [24.9354, 60.1695],
                    [24.9400, 60.1700], // Very short distance
                ],
            };

            const response = await request(app)
                .post('/api/plan')
                .send({
                    ...validPlanRequest,
                    geometry: shortGeometry,
                })
                .expect(200);

            expect(response.body).toHaveProperty('feasible');
            // Short route likely needs no refueling
            if (response.body.noRefuelingNeeded) {
                expect(response.body.planStops).toHaveLength(0);
            }
        }, 30000);
    });
});
