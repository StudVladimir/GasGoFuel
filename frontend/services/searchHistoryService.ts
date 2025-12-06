import { SearchHistoryItem, SearchHistoryResponse } from '../types/searchHistory';
import { mockSearchHistory } from '../data/mockSearchHistory';

/**
 * Search History Service - Handles search history operations
 * Following Single Responsibility Principle
 * Pagination-ready for infinite scroll
 */
class SearchHistoryService {
    private history: SearchHistoryItem[] = [...mockSearchHistory];

    /**
     * Get paginated search history
     * @param page - Page number (1-indexed)
     * @param limit - Items per page
     */
    async getSearchHistory(page: number = 1, limit: number = 10): Promise<SearchHistoryResponse> {
        await new Promise(resolve => setTimeout(resolve, 300));

        const startIndex = (page - 1) * limit;
        const endIndex = startIndex + limit;
        const paginatedData = this.history.slice(startIndex, endIndex);

        return {
            data: paginatedData,
            pagination: {
                page,
                limit,
                total: this.history.length,
                hasMore: endIndex < this.history.length,
            },
        };
    }

    /**
     * Add a new search to history
     */
    async addSearchHistory(item: Omit<SearchHistoryItem, 'id' | 'userId' | 'createdAt'>): Promise<SearchHistoryItem> {
        await new Promise(resolve => setTimeout(resolve, 200));

        const newItem: SearchHistoryItem = {
            ...item,
            id: `s${Date.now()}`,
            userId: 'user1', // TODO: Get from auth context
            createdAt: new Date().toISOString(),
        };

        // Add to beginning of array (most recent first)
        this.history.unshift(newItem);
        return newItem;
    }

    /**
     * Delete a specific search from history
     */
    async deleteSearchHistory(id: string): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 200));

        const index = this.history.findIndex(h => h.id === id);
        if (index === -1) {
            throw new Error('Search history not found');
        }

        this.history.splice(index, 1);
    }

    /**
     * Clear all search history
     */
    async clearAllHistory(): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 200));
        this.history = [];
    }

    /**
     * Get recent searches (first page only)
     */
    async getRecentSearches(limit: number = 5): Promise<SearchHistoryItem[]> {
        await new Promise(resolve => setTimeout(resolve, 150));
        return this.history.slice(0, limit);
    }
}

// Export singleton instance
export const searchHistoryService = new SearchHistoryService();
