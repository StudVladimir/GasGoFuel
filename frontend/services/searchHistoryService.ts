import { SearchHistoryItem, SearchHistoryResponse } from '../types/searchHistory';
import { config } from '../config';
import { authClient } from './betterAuth';

const API_URL = `${config.baseUrl}/api`;

/**
 * Search History Service - Handles search history operations
 * Uses Better Auth's getCookie() for authenticated requests
 */
class SearchHistoryService {
    /**
     * Get authenticated headers with cookies
     */
    private getAuthHeaders(): HeadersInit {
        const cookies = authClient.getCookie();
        return {
            'Content-Type': 'application/json',
            ...(cookies ? { 'Cookie': cookies } : {}),
        };
    }

    /**
     * Get paginated search history
     * @param page - Page number (1-indexed)
     * @param limit - Items per page
     */
    async getSearchHistory(
        page: number = 1,
        limit: number = 10
    ): Promise<SearchHistoryResponse> {
        const session = await authClient.getSession();
        if (!session) {
            return {
                data: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    hasMore: false,
                },
            };
        }

        try {
            const offset = (page - 1) * limit;
            const response = await fetch(
                `${API_URL}/search-history?limit=${limit}&offset=${offset}`,
                {
                    method: 'GET',
                    headers: this.getAuthHeaders(),
                    credentials: 'omit', // Don't use 'include' - we set cookies manually
                }
            );

            if (!response.ok) {
                throw new Error(`Failed to fetch search history: ${response.statusText}`);
            }

            const result = await response.json();

            // Convert backend pagination format to frontend format
            return {
                data: result.data || [],
                pagination: {
                    page,
                    limit: result.pagination.limit,
                    total: result.pagination.total,
                    hasMore: result.pagination.hasMore,
                },
            };
        } catch (error) {
            console.error('[SearchHistoryService] Error fetching history:', error);
            throw error;
        }
    }

    /**
     * Add a new search to history
     */
    async addSearchHistory(
        item: Omit<SearchHistoryItem, 'id' | 'userId' | 'createdAt'>
    ): Promise<SearchHistoryItem> {
        const session = await authClient.getSession();
        if (!session) {
            // Return a dummy item effectively ignoring the save
            return {
                ...item,
                id: 'guest_skipped',
                userId: 'guest',
                createdAt: new Date().toISOString(),
            } as SearchHistoryItem;
        }

        try {
            const response = await fetch(`${API_URL}/search-history`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
                body: JSON.stringify(item),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to add search history');
            }

            const result = await response.json();
            return result.data.entry;
        } catch (error) {
            console.error('[SearchHistoryService] Error adding history:', error);
            throw error;
        }
    }

    /**
     * Delete a specific search from history
     */
    async deleteSearchHistory(id: string): Promise<void> {
        try {
            const response = await fetch(`${API_URL}/search-history/${id}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to delete search history');
            }
        } catch (error) {
            console.error('[SearchHistoryService] Error deleting history:', error);
            throw error;
        }
    }

    /**
     * Clear all search history
     */
    async clearAllHistory(): Promise<void> {
        try {
            const response = await fetch(`${API_URL}/search-history`, {
                method: 'DELETE',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to clear search history');
            }
        } catch (error) {
            console.error('[SearchHistoryService] Error clearing history:', error);
            throw error;
        }
    }

    /**
     * Get recent searches (first page only)
     */
    async getRecentSearches(limit: number = 5): Promise<SearchHistoryItem[]> {
        try {
            const response = await this.getSearchHistory(1, limit);
            return response.data;
        } catch (error) {
            console.error('[SearchHistoryService] Error fetching recent searches:', error);
            return []; // Return empty array on error for graceful degradation
        }
    }
}

// Export singleton instance
export const searchHistoryService = new SearchHistoryService();
