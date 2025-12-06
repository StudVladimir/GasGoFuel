import { getDirections, getFuelPlan, decodePolyline } from '../routeService';
import {
    mockFetchSuccess,
    mockFetchError,
    mockFetchReject,
    createMockRoute,
    createMockFuelPlan,
    createMockCoordinates
} from '../../__tests__/testUtils';

describe('routeService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getDirections', () => {
        const origin = createMockCoordinates(60.0, 25.0);
        const destination = createMockCoordinates(60.5, 25.5);

        it('should fetch directions successfully without waypoints', async () => {
            const mockResponse = createMockRoute();
            mockFetchSuccess(mockResponse);

            const result = await getDirections(origin, destination);

            expect(result).toEqual(mockResponse);
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/directions'),
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        origin,
                        destination,
                        waypoints: []
                    })
                })
            );
        });

        it('should fetch directions successfully with waypoints', async () => {
            const waypoints = [
                createMockCoordinates(60.2, 25.2),
                createMockCoordinates(60.3, 25.3)
            ];
            const mockResponse = createMockRoute();
            mockFetchSuccess(mockResponse);

            const result = await getDirections(origin, destination, waypoints);

            expect(result).toEqual(mockResponse);
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/directions'),
                expect.objectContaining({
                    body: JSON.stringify({
                        origin,
                        destination,
                        waypoints
                    })
                })
            );
        });

        it('should throw error when API returns 404', async () => {
            mockFetchError('Route not found', 404);

            await expect(getDirections(origin, destination)).rejects.toThrow('Route not found');
        });

        it('should throw error when API returns 500', async () => {
            mockFetchError('Internal server error', 500);

            await expect(getDirections(origin, destination)).rejects.toThrow('Internal server error');
        });

        it('should throw error on network failure', async () => {
            mockFetchReject(new Error('Network error'));

            await expect(getDirections(origin, destination)).rejects.toThrow('Network error');
        });

        it('should throw generic error when response has no error message', async () => {
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 400,
                json: async () => ({}),
            });

            await expect(getDirections(origin, destination)).rejects.toThrow('Directions API failed');
        });
    });

    describe('getFuelPlan', () => {
        const mockRequest = {
            geometry: 'mock-geometry-string',
            fuelType: '95',
            consumption: 7.0,
            tankCapacity: 50,
            currentFuel: 10,
            radiusMeters: 2500
        };

        it('should fetch fuel plan successfully', async () => {
            const mockResponse = createMockFuelPlan(true, 2);
            mockFetchSuccess(mockResponse);

            const result = await getFuelPlan(mockRequest);

            expect(result).toEqual(mockResponse);
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/plan'),
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(mockRequest)
                })
            );
        });

        it('should handle no refueling needed scenario', async () => {
            const mockResponse = createMockFuelPlan(true, 0);
            mockFetchSuccess(mockResponse);

            const result = await getFuelPlan(mockRequest);

            expect(result.noRefuelingNeeded).toBe(true);
            expect(result.planStops).toHaveLength(0);
        });

        it('should handle insufficient fuel scenario', async () => {
            const mockResponse = {
                feasible: false,
                cannotReachFirstStation: true,
                planStops: [],
                waypoints: [],
                totalCost: 0,
                totalLiters: 0,
                message: 'Insufficient fuel to reach first station',
                reachableDistance: '50 km'
            };
            mockFetchSuccess(mockResponse);

            const result = await getFuelPlan(mockRequest);

            expect(result.feasible).toBe(false);
            expect(result.cannotReachFirstStation).toBe(true);
            expect(result.message).toContain('Insufficient fuel');
        });

        it('should throw specific error for 504 timeout', async () => {
            mockFetchError('Gateway timeout', 504);

            await expect(getFuelPlan(mockRequest)).rejects.toThrow('Gateway timeout');
        });

        it('should throw specific error for 503 service unavailable', async () => {
            mockFetchError('Service unavailable', 503);

            await expect(getFuelPlan(mockRequest)).rejects.toThrow(
                'Service temporarily unavailable. Please try again.'
            );
        });

        it('should throw specific error for 400 bad request', async () => {
            mockFetchError('Invalid parameters', 400);

            await expect(getFuelPlan(mockRequest)).rejects.toThrow('Invalid parameters');
        });

        it('should handle response with no error data on failure', async () => {
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 500,
                json: async () => { throw new Error('Invalid JSON'); },
            });

            await expect(getFuelPlan(mockRequest)).rejects.toThrow('Plan API error: 500');
        });

        it('should log error details to console', async () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
            mockFetchError('Test error', 400);

            await expect(getFuelPlan(mockRequest)).rejects.toThrow();

            expect(consoleSpy).toHaveBeenCalledWith(
                '[plan] HTTP error:',
                400,
                expect.objectContaining({ error: 'Test error' })
            );
        });
    });

    describe('decodePolyline', () => {
        it('should decode a valid polyline string', () => {
            // Encoded polyline for simple path
            const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

            const result = decodePolyline(encoded);

            expect(result).toBeInstanceOf(Array);
            expect(result.length).toBeGreaterThan(0);
            expect(result[0]).toHaveProperty('latitude');
            expect(result[0]).toHaveProperty('longitude');
        });

        it('should return empty array for empty string', () => {
            const result = decodePolyline('');

            expect(result).toEqual([]);
        });

        it('should decode coordinates with correct precision', () => {
            // Simple encoded string
            const encoded = '??';

            const result = decodePolyline(encoded);

            result.forEach(coord => {
                expect(typeof coord.latitude).toBe('number');
                expect(typeof coord.longitude).toBe('number');
                expect(coord.latitude).toBeGreaterThanOrEqual(-90);
                expect(coord.latitude).toBeLessThanOrEqual(90);
                expect(coord.longitude).toBeGreaterThanOrEqual(-180);
                expect(coord.longitude).toBeLessThanOrEqual(180);
            });
        });

        it('should handle single coordinate polyline', () => {
            // Minimal valid polyline
            const encoded = '?';

            const result = decodePolyline(encoded);

            expect(result).toBeInstanceOf(Array);
        });

        it('should decode multiple coordinates correctly', () => {
            // Polyline with multiple points
            const encoded = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

            const result = decodePolyline(encoded);

            expect(result.length).toBeGreaterThan(1);

            // Check that coordinates are different
            if (result.length > 1) {
                const first = result[0];
                const second = result[1];
                expect(
                    first.latitude !== second.latitude ||
                    first.longitude !== second.longitude
                ).toBe(true);
            }
        });
    });
});
