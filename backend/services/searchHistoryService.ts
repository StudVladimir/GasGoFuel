import { prisma } from '../lib/prisma';
import { SearchHistory } from '../generated/prisma';

/**
 * Search History Service - Business logic layer
 * Single Responsibility: Handle search history operations
 * Dependency Inversion: Depends on Prisma interface, not implementation
 */
export class SearchHistoryService {
    /**
     * Get paginated search history for a user
     */
    async getUserHistory(
        userId: string,
        limit: number,
        offset: number
    ): Promise<{ data: SearchHistory[]; total: number }> {
        const [data, total] = await Promise.all([
            prisma.searchHistory.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset,
            }),
            prisma.searchHistory.count({
                where: { userId },
            }),
        ]);

        return { data, total };
    }

    /**
     * Get a specific search history entry by ID
     */
    async getEntryById(id: number): Promise<SearchHistory | null> {
        return prisma.searchHistory.findUnique({
            where: { id },
        });
    }

    /**
     * Create a new search history entry
     */
    async createEntry(
        userId: string,
        data: {
            origin: string;
            destination: string;
            vehicleId?: number | null;
            vehicleName?: string | null;
            distance?: number | null;
            duration?: number | null;
            fuelLevel?: string | null;
        }
    ): Promise<SearchHistory> {
        return prisma.searchHistory.create({
            data: {
                userId,
                ...data,
            },
        });
    }

    /**
     * Delete a specific search history entry
     */
    async deleteEntry(id: number): Promise<void> {
        await prisma.searchHistory.delete({
            where: { id },
        });
    }

    /**
     * Clear all search history for a user
     */
    async clearUserHistory(userId: string): Promise<number> {
        const result = await prisma.searchHistory.deleteMany({
            where: { userId },
        });

        return result.count;
    }

    /**
     * Check if user owns a search history entry
     */
    async checkOwnership(id: number, userId: string): Promise<boolean> {
        const entry = await prisma.searchHistory.findUnique({
            where: { id },
            select: { userId: true },
        });

        return entry?.userId === userId;
    }
}

// Export singleton instance
export const searchHistoryService = new SearchHistoryService();
