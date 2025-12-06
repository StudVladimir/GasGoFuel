export interface SearchHistoryItem {
    id: string;
    userId: string;
    origin: string;
    destination: string;
    originCoords: { latitude: number; longitude: number };
    destinationCoords: { latitude: number; longitude: number };
    vehicleId: string;
    vehicleName: string; // e.g., "Toyota Corolla"
    distance: number; // km
    duration: number; // minutes
    fuelCost: number;
    createdAt: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        hasMore: boolean;
    };
}

export type SearchHistoryResponse = PaginatedResponse<SearchHistoryItem>;
