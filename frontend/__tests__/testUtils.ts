/**
 * Mock API response helper
 */
export const mockApiResponse = (data: any, ok = true, status = 200) => {
    return {
        ok,
        status,
        json: async () => data,
        text: async () => JSON.stringify(data),
        headers: new Headers(),
    } as Response;
};

/**
 * Mock error response helper - returns both { message } and { error } to support both service formats
 */
export const mockErrorResponse = (message: string, status = 400) => {
    return {
        ok: false,
        status,
        json: async () => ({ message: message, error: message }),
        text: async () => JSON.stringify({ message: message, error: message }),
        headers: new Headers(),
    } as Response;
};

/**
 * Mock fetch with a successful response
 */
export const mockFetchSuccess = (data: any) => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockApiResponse(data));
};

/**
 * Mock fetch with an error response
 */
export const mockFetchError = (message: string, status = 400) => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(mockErrorResponse(message, status));
};

/**
 * Mock fetch to reject (network error)
 */
export const mockFetchReject = (error: Error) => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(error);
};

/**
 * Create mock coordinates
 */
export const createMockCoordinates = (lat = 60.0, lng = 25.0) => ({
    latitude: lat,
    longitude: lng,
});

/**
 * Create mock route data
 */
export const createMockRoute = () => ({
    routes: [{
        geometry: {
            coordinates: [
                [25.0, 60.0],
                [25.1, 60.1],
                [25.2, 60.2],
            ]
        },
        distance: 10000,
        duration: 600,
        legs: [{
            steps: [
                {
                    distance: 5000,
                    duration: 300,
                    name: 'Test Street',
                    maneuver: { type: 'depart', modifier: 'left' }
                },
                {
                    distance: 5000,
                    duration: 300,
                    name: 'Main Road',
                    maneuver: { type: 'arrive', modifier: 'right' }
                }
            ]
        }]
    }]
});

/**
 * Create mock fuel plan data
 */
export const createMockFuelPlan = (feasible = true, stopsCount = 2) => ({
    feasible,
    noRefuelingNeeded: stopsCount === 0,
    planStops: stopsCount > 0 ? Array.from({ length: stopsCount }, (_, i) => ({
        stationId: `station-${i}`,
        stationName: `Test Station ${i + 1}`,
        latitude: 60.0 + (i * 0.1),
        longitude: 25.0 + (i * 0.1),
        buyLiters: 30,
        pricePerLiter: 1.5,
        cost: 45,
        reason: i === stopsCount - 1 ? 'final_stop' : 'cheaper_ahead'
    })) : [],
    waypoints: stopsCount > 0 ? Array.from({ length: stopsCount }, (_, i) => ({
        latitude: 60.0 + (i * 0.1),
        longitude: 25.0 + (i * 0.1),
        name: `Test Station ${i + 1}`
    })) : [],
    totalCost: stopsCount * 45,
    totalLiters: stopsCount * 30,
    message: feasible ? 'Plan created successfully' : 'Insufficient fuel'
});

/**
 * Create mock geocode result
 */
export const createMockGeocodeResult = (address = 'Test Address') => ({
    latitude: 60.0,
    longitude: 25.0,
    display_name: address
});

/**
 * Create mock vehicle config
 */
export const createMockVehicleConfig = () => ({
    fuelType: '95',
    consumption: 7.0,
    tankCapacity: 50,
    currentFuel: 10
});

/**
 * Create mock user data
 */
export const createMockUser = () => ({
    id: 1,
    name: 'Test User',
    email: 'test@example.com',
    cars: [
        {
            id: 1,
            name: 'Test Car',
            year: 2020,
            fuelType: 'Bensiini',
            consumption: '6.2 L/100km',
            isDefault: true
        }
    ]
});

