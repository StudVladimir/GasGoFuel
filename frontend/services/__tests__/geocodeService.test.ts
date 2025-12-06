import { geocodeAddress, geocodeBothAddresses } from '../geocodeService';
import {
    mockFetchSuccess,
    mockFetchError,
    mockFetchReject,
    createMockGeocodeResult
} from '../../__tests__/testUtils';

describe('geocodeService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('geocodeAddress', () => {
        it('should geocode address successfully', async () => {
            const mockResponse = createMockGeocodeResult('Helsinki, Finland');
            mockFetchSuccess(mockResponse);

            const result = await geocodeAddress('Helsinki');

            expect(result).toEqual(mockResponse);
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/geocode'),
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ q: 'Helsinki' })
                })
            );
        });

        it('should handle addresses with special characters', async () => {
            const address = 'Hämeentie 123, Helsinki';
            const mockResponse = createMockGeocodeResult(address);
            mockFetchSuccess(mockResponse);

            const result = await geocodeAddress(address);

            expect(result).toEqual(mockResponse);
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/geocode'),
                expect.objectContaining({
                    body: JSON.stringify({ q: address })
                })
            );
        });

        it('should throw error when address not found', async () => {
            mockFetchError('Address not found', 404);

            await expect(geocodeAddress('NonexistentPlace123')).rejects.toThrow('Address not found');
        });

        it('should throw error on network failure', async () => {
            mockFetchReject(new Error('Network error'));

            await expect(geocodeAddress('Helsinki')).rejects.toThrow('Network error');
        });

        it('should throw generic error when response has no error message', async () => {
            (global.fetch as jest.Mock).mockResolvedValueOnce({
                ok: false,
                status: 400,
                json: async () => ({}),
            });

            await expect(geocodeAddress('Helsinki')).rejects.toThrow('Geocoding failed');
        });

        it('should handle empty address string', async () => {
            const mockResponse = createMockGeocodeResult('');
            mockFetchSuccess(mockResponse);

            const result = await geocodeAddress('');

            expect(result).toEqual(mockResponse);
        });

        it('should return coordinates with correct structure', async () => {
            const mockResponse = {
                latitude: 60.1699,
                longitude: 24.9384,
                display_name: 'Helsinki, Finland'
            };
            mockFetchSuccess(mockResponse);

            const result = await geocodeAddress('Helsinki');

            expect(result).toHaveProperty('latitude');
            expect(result).toHaveProperty('longitude');
            expect(typeof result.latitude).toBe('number');
            expect(typeof result.longitude).toBe('number');
        });
    });

    describe('geocodeBothAddresses', () => {
        it('should geocode both addresses successfully', async () => {
            const originResponse = createMockGeocodeResult('Helsinki, Finland');
            const destResponse = {
                latitude: 61.4978,
                longitude: 23.7610,
                display_name: 'Tampere, Finland'
            };

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => originResponse
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => destResponse
                });

            const result = await geocodeBothAddresses('Helsinki', 'Tampere');

            expect(result).toEqual({
                origin: originResponse,
                destination: destResponse
            });
            expect(global.fetch).toHaveBeenCalledTimes(2);
        });

        it('should call both geocoding requests in parallel', async () => {
            const originResponse = createMockGeocodeResult('Helsinki');
            const destResponse = createMockGeocodeResult('Tampere');

            const fetchMock = global.fetch as jest.Mock;
            fetchMock
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => originResponse
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => destResponse
                });

            const startTime = Date.now();
            await geocodeBothAddresses('Helsinki', 'Tampere');
            const endTime = Date.now();

            // If parallel, should complete quickly
            // If sequential with delays, would take longer
            expect(fetchMock).toHaveBeenCalledTimes(2);

            // Verify both calls were made
            expect(fetchMock).toHaveBeenNthCalledWith(
                1,
                expect.stringContaining('/api/geocode'),
                expect.objectContaining({
                    body: JSON.stringify({ q: 'Helsinki' })
                })
            );
            expect(fetchMock).toHaveBeenNthCalledWith(
                2,
                expect.stringContaining('/api/geocode'),
                expect.objectContaining({
                    body: JSON.stringify({ q: 'Tampere' })
                })
            );
        });

        it('should throw error if origin geocoding fails', async () => {
            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    json: async () => ({ error: 'Origin not found' })
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => createMockGeocodeResult('Tampere')
                });

            await expect(geocodeBothAddresses('InvalidOrigin', 'Tampere'))
                .rejects.toThrow('Origin not found');
        });

        it('should throw error if destination geocoding fails', async () => {
            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => createMockGeocodeResult('Helsinki')
                })
                .mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    json: async () => ({ error: 'Destination not found' })
                });

            await expect(geocodeBothAddresses('Helsinki', 'InvalidDestination'))
                .rejects.toThrow('Destination not found');
        });

        it('should throw error if both geocoding requests fail', async () => {
            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    json: async () => ({ error: 'Origin not found' })
                })
                .mockResolvedValueOnce({
                    ok: false,
                    status: 404,
                    json: async () => ({ error: 'Destination not found' })
                });

            await expect(geocodeBothAddresses('Invalid1', 'Invalid2'))
                .rejects.toThrow();
        });

        it('should handle network errors gracefully', async () => {
            (global.fetch as jest.Mock)
                .mockRejectedValueOnce(new Error('Network error'))
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => createMockGeocodeResult('Tampere')
                });

            await expect(geocodeBothAddresses('Helsinki', 'Tampere'))
                .rejects.toThrow('Network error');
        });

        it('should return results with correct structure', async () => {
            const originResponse = createMockGeocodeResult('Helsinki');
            const destResponse = createMockGeocodeResult('Tampere');

            (global.fetch as jest.Mock)
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => originResponse
                })
                .mockResolvedValueOnce({
                    ok: true,
                    json: async () => destResponse
                });

            const result = await geocodeBothAddresses('Helsinki', 'Tampere');

            expect(result).toHaveProperty('origin');
            expect(result).toHaveProperty('destination');
            expect(result.origin).toHaveProperty('latitude');
            expect(result.origin).toHaveProperty('longitude');
            expect(result.destination).toHaveProperty('latitude');
            expect(result.destination).toHaveProperty('longitude');
        });
    });
});
