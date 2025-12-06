import express from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { validateRequired, validatePositiveNumber } from '../utils/validation';
import { ApiError, ApiSuccess, PaginatedResponse } from '../types/api';
import { searchHistoryService } from '../services/searchHistoryService';

const router = express.Router();

/**
 * Helper to create standard error response (DRY)
 */
function errorResponse(
    error: string,
    message: string,
    details?: any
): ApiError {
    return { error, message, ...(details && { details }) };
}

/**
 * Helper to create standard success response (DRY)
 */
function successResponse<T>(data: T): ApiSuccess<T> {
    return { success: true, data };
}

/**
 * GET /api/search-history
 * List search history for authenticated user with pagination
 * Single Responsibility: Handle HTTP request/response only
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
        const offset = parseInt(req.query.offset as string) || 0;

        // Delegate to service layer
        const { data, total } = await searchHistoryService.getUserHistory(
            req.userId!,
            limit,
            offset
        );

        const response: PaginatedResponse<(typeof data)[0]> = {
            data,
            pagination: {
                total,
                limit,
                offset,
                hasMore: offset + limit < total,
            },
        };

        res.json(response);
    } catch (err) {
        console.error('[Search History API] Error fetching history:', err);
        res
            .status(500)
            .json(
                errorResponse('Internal Server Error', 'Failed to fetch search history')
            );
    }
});

/**
 * POST /api/search-history
 * Create a new search history entry
 * Single Responsibility: Validate input, delegate to service
 */
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
        const { origin, destination, vehicleId, vehicleName, distance, duration, fuelLevel } =
            req.body;

        // Validation (KISS - simple, clear validation)
        const requiredCheck = validateRequired(req.body, ['origin', 'destination']);
        if (!requiredCheck.valid) {
            return res
                .status(400)
                .json(
                    errorResponse('Validation Error', 'Missing required fields', {
                        missing: requiredCheck.missing,
                    })
                );
        }

        // Validate distance if provided (allow 0, just check it's a number)
        if (distance !== undefined && distance !== null && typeof distance !== 'number') {
            return res
                .status(400)
                .json(errorResponse('Validation Error', 'distance must be a number'));
        }

        // Validate duration if provided (allow 0, just check it's a number)
        if (duration !== undefined && duration !== null && typeof duration !== 'number') {
            return res
                .status(400)
                .json(errorResponse('Validation Error', 'duration must be a number'));
        }

        // Validate fuelLevel if provided
        if (fuelLevel && !['full', '3/4', '1/2', '1/4', 'empty'].includes(fuelLevel)) {
            return res
                .status(400)
                .json(errorResponse('Validation Error', 'fuelLevel must be one of: full, 3/4, 1/2, 1/4, empty'));
        }

        // Delegate to service layer
        const entry = await searchHistoryService.createEntry(req.userId!, {
            origin,
            destination,
            vehicleId,
            vehicleName,
            distance,
            duration,
            fuelLevel,
        });

        res.status(201).json(successResponse({ entry }));
    } catch (err) {
        console.error('[Search History API] Error creating entry:', err);
        res
            .status(500)
            .json(
                errorResponse(
                    'Internal Server Error',
                    'Failed to create search history entry'
                )
            );
    }
});

/**
 * DELETE /api/search-history/:id
 * Delete a single search history entry
 */
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
        const entryId = parseInt(req.params.id);
        if (isNaN(entryId)) {
            return res
                .status(400)
                .json(errorResponse('Validation Error', 'Invalid entry ID'));
        }

        // Check ownership (service layer)
        const isOwner = await searchHistoryService.checkOwnership(
            entryId,
            req.userId!
        );
        if (!isOwner) {
            return res
                .status(404)
                .json(errorResponse('Not Found', 'Search history entry not found'));
        }

        // Delegate to service
        await searchHistoryService.deleteEntry(entryId);

        res.json(successResponse({ message: 'Entry deleted successfully' }));
    } catch (err) {
        console.error('[Search History API] Error deleting entry:', err);
        res
            .status(500)
            .json(errorResponse('Internal Server Error', 'Failed to delete entry'));
    }
});

/**
 * DELETE /api/search-history
 * Clear all search history for authenticated user
 */
router.delete('/', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
        // Delegate to service
        const count = await searchHistoryService.clearUserHistory(req.userId!);

        res.json(
            successResponse({
                message: `Deleted ${count} entries`,
                count,
            })
        );
    } catch (err) {
        console.error('[Search History API] Error clearing history:', err);
        res
            .status(500)
            .json(
                errorResponse('Internal Server Error', 'Failed to clear search history')
            );
    }
});

export default router;
