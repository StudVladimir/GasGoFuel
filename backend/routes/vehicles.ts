import express from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  validateRequired,
  validatePositiveNumber,
  validateStringLength,
  validateEnum,
} from '../utils/validation';
import { ApiError, ApiSuccess } from '../types/api';
import { vehicleService } from '../services/vehicleService';

const router = express.Router();

// Allowed values
const FUEL_TYPES = ['95', '98', 'diesel', 'electric'];
const ENGINE_TYPES = ['gasoline', 'diesel', 'electric', 'hybrid'];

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
 * GET /api/vehicles
 * List all vehicles for the authenticated user
 * Single Responsibility: Handle HTTP request/response only
 */
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const vehicles = await vehicleService.getUserVehicles(req.userId!);
    res.json(successResponse({ vehicles }));
  } catch (err) {
    console.error('[Vehicles API] Error fetching vehicles:', err);
    res
      .status(500)
      .json(errorResponse('Internal Server Error', 'Failed to fetch vehicles'));
  }
});

/**
 * POST /api/vehicles
 * Create a new vehicle
 * Single Responsibility: Validate input, delegate to service
 */
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { engineType, fuelType, model, efficiencyLPer100Km, tankCapacityL, isDefault } =
      req.body;

    // Validation (KISS - simple, clear validation)
    const requiredCheck = validateRequired(req.body, [
      'engineType',
      'fuelType',
      'model',
      'efficiencyLPer100Km',
      'tankCapacityL',
    ]);
    if (!requiredCheck.valid) {
      return res
        .status(400)
        .json(
          errorResponse('Validation Error', 'Missing required fields', {
            missing: requiredCheck.missing,
          })
        );
    }

    const modelCheck = validateStringLength(model, 'model', 1, 100);
    if (!modelCheck.valid) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', modelCheck.error!));
    }

    const fuelTypeCheck = validateEnum(fuelType, 'fuelType', FUEL_TYPES);
    if (!fuelTypeCheck.valid) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', fuelTypeCheck.error!));
    }

    // Validate engineType as string (make/brand name)
    const engineTypeCheck = validateStringLength(engineType, 'engineType', 1, 50);
    if (!engineTypeCheck.valid) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', engineTypeCheck.error!));
    }

    const efficiencyCheck = validatePositiveNumber(
      efficiencyLPer100Km,
      'efficiencyLPer100Km'
    );
    if (!efficiencyCheck.valid) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', efficiencyCheck.error!));
    }

    const tankCapacityLCheck = validatePositiveNumber(tankCapacityL, 'tankCapacityL');
    if (!tankCapacityLCheck.valid) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', tankCapacityLCheck.error!));
    }

    // Validate tank capacity range
    if (tankCapacityL < 20 || tankCapacityL > 150) {
      return res.status(400).json(errorResponse('Validation Error', 'tankCapacityL must be between 20 and 150 liters'));
    }

    // Delegate to service layer
    const vehicle = await vehicleService.createVehicle(req.userId!, {
      engineType,
      fuelType,
      model,
      efficiencyLPer100Km,
      tankCapacityL,
      isDefault,
    });

    res.status(201).json(successResponse({ vehicle }));
  } catch (err) {
    console.error('[Vehicles API] Error creating vehicle:', err);
    res
      .status(500)
      .json(errorResponse('Internal Server Error', 'Failed to create vehicle'));
  }
});

/**
 * PUT /api/vehicles/:id
 * Update a vehicle
 * Single Responsibility: Validate, check ownership, delegate to service
 */
router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const vehicleId = parseInt(req.params.id);
    if (isNaN(vehicleId)) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', 'Invalid vehicle ID'));
    }

    // Check existence and ownership (service layer)
    const existing = await vehicleService.getVehicleById(vehicleId);
    if (!existing) {
      return res
        .status(404)
        .json(errorResponse('Not Found', 'Vehicle not found'));
    }

    if (existing.userId !== req.userId) {
      return res
        .status(403)
        .json(errorResponse('Forbidden', 'You do not own this vehicle'));
    }

    const { engineType, fuelType, model, efficiencyLPer100Km, isDefault } =
      req.body;

    // Validate if provided (KISS - only validate what's provided)
    if (model) {
      const modelCheck = validateStringLength(model, 'model', 1, 100);
      if (!modelCheck.valid) {
        return res
          .status(400)
          .json(errorResponse('Validation Error', modelCheck.error!));
      }
    }

    if (fuelType) {
      const fuelTypeCheck = validateEnum(fuelType, 'fuelType', FUEL_TYPES);
      if (!fuelTypeCheck.valid) {
        return res
          .status(400)
          .json(errorResponse('Validation Error', fuelTypeCheck.error!));
      }
    }

    if (engineType) {
      const engineTypeCheck = validateEnum(
        engineType,
        'engineType',
        ENGINE_TYPES
      );
      if (!engineTypeCheck.valid) {
        return res
          .status(400)
          .json(errorResponse('Validation Error', engineTypeCheck.error!));
      }
    }

    if (efficiencyLPer100Km) {
      const efficiencyCheck = validatePositiveNumber(
        efficiencyLPer100Km,
        'efficiencyLPer100Km'
      );
      if (!efficiencyCheck.valid) {
        return res
          .status(400)
          .json(errorResponse('Validation Error', efficiencyCheck.error!));
      }
    }

    // Delegate to service layer
    const vehicle = await vehicleService.updateVehicle(
      vehicleId,
      req.userId!,
      { engineType, fuelType, model, efficiencyLPer100Km, isDefault }
    );

    res.json(successResponse({ vehicle }));
  } catch (err) {
    console.error('[Vehicles API] Error updating vehicle:', err);
    res
      .status(500)
      .json(errorResponse('Internal Server Error', 'Failed to update vehicle'));
  }
});

/**
 * DELETE /api/vehicles/:id
 * Delete a vehicle
 */
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const vehicleId = parseInt(req.params.id);
    if (isNaN(vehicleId)) {
      return res
        .status(400)
        .json(errorResponse('Validation Error', 'Invalid vehicle ID'));
    }

    // Check ownership
    const isOwner = await vehicleService.checkOwnership(vehicleId, req.userId!);
    if (!isOwner) {
      return res
        .status(404)
        .json(errorResponse('Not Found', 'Vehicle not found'));
    }

    // Delegate to service
    await vehicleService.deleteVehicle(vehicleId);

    res.json(successResponse({ message: 'Vehicle deleted successfully' }));
  } catch (err) {
    console.error('[Vehicles API] Error deleting vehicle:', err);
    res
      .status(500)
      .json(errorResponse('Internal Server Error', 'Failed to delete vehicle'));
  }
});

/**
 * PATCH /api/vehicles/:id/default
 * Set a vehicle as default
 */
router.patch(
  '/:id/default',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const vehicleId = parseInt(req.params.id);
      if (isNaN(vehicleId)) {
        return res
          .status(400)
          .json(errorResponse('Validation Error', 'Invalid vehicle ID'));
      }

      // Check ownership
      const isOwner = await vehicleService.checkOwnership(
        vehicleId,
        req.userId!
      );
      if (!isOwner) {
        return res
          .status(404)
          .json(errorResponse('Not Found', 'Vehicle not found'));
      }

      // Delegate to service
      const vehicle = await vehicleService.setAsDefault(vehicleId, req.userId!);

      res.json(successResponse({ vehicle }));
    } catch (err) {
      console.error('[Vehicles API] Error setting default vehicle:', err);
      res
        .status(500)
        .json(
          errorResponse('Internal Server Error', 'Failed to set default vehicle')
        );
    }
  }
);

export default router;
