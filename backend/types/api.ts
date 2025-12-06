/**
 * Shared TypeScript types for API
 * Following SOLID - Interface Segregation Principle
 */

/**
 * Standard API error response
 */
export interface ApiError {
    error: string;
    message: string;
    details?: any;
}

/**
 * Standard API success response
 */
export interface ApiSuccess<T = any> {
    success: true;
    data: T;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
    limit?: number;
    offset?: number;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
}

/**
 * Paginated response
 */
export interface PaginatedResponse<T> {
    data: T[];
    pagination: PaginationMeta;
}
