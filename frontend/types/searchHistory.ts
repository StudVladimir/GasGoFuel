export interface SearchHistoryItem {
    id: string;
    userId: string;
    origin: string;
    destination: string;
    originCoords: { latitude: number; longitude: number };
    destinationCoords: { latitude: number; longitude: number };
    vehicleId: string;
    vehicleName: string; // e.g., "Toyota Corolla"
    distance?: number | null; // km - optional
    duration?: number | null; // minutes - optional
    fuelCost?: number | null; // optional
    fuelLevel?: 'full' | '3/4' | '1/2' | '1/4' | 'empty' | null;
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
