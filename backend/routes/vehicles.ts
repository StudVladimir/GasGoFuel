// src/routes/vehicles.ts
import express, { Request, Response, NextFunction } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';

import { auth } from '../lib/auth';
import { prisma } from '../lib/prisma';

// import Decimal from "decimal.js";

const router = express.Router();

// If you prefer not to import prisma from a helper:
// const prisma = new PrismaClient();

// Extend Request to stash the session
interface AuthedRequest extends Request {
  session?: Awaited<ReturnType<typeof auth.api.getSession>>;
}

// Middleware to require auth & attach session
async function requireSession(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers as Record<string, string>,
    });

    if (!session || !session.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.session = session;
    next();
  } catch (err) {
    console.error('Error fetching session', err);
    return res.status(500).json({ error: 'Failed to resolve session' });
  }
}

router.use(requireSession);

/**
 * GET /api/vehicles
 * Return all vehicles for the currently authenticated user
 */
router.get('/', async (req: AuthedRequest, res: Response) => {
  try {
    const userIdRaw = req.session!.user.id;
    // adjust if your Better Auth user.id is already a number
    const userId = typeof userIdRaw === 'string' ? parseInt(userIdRaw, 10) : userIdRaw;

    const vehicles = await prisma.vehicle.findMany({
      where: { user_id: userId },
      orderBy: { id: 'asc' },
    });

    return res.json(vehicles);
  } catch (err) {
    console.error('Error fetching vehicles', err);
    return res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

/**
 * POST /api/vehicles
 * Create a vehicle for the currently authenticated user
 *
 * Body:
 * {
 *   "engine_type": "string",
 *   "fuel_type": "string",
 *   "model": "string",
 *   "efficiency_l_per_100km": "6.50" // or 6.5
 * }
 */
router.post('/', async (req: AuthedRequest, res: Response) => {
  try {
    const userIdRaw = req.session!.user.id;
    const userId = typeof userIdRaw === 'string' ? parseInt(userIdRaw, 10) : userIdRaw;

    const {
      engine_type,
      fuel_type,
      model,
      efficiency_l_per_100km,
    } = req.body as {
      engine_type?: string;
      fuel_type?: string;
      model?: string;
      efficiency_l_per_100km?: string | number;
    };

    if (!engine_type || !fuel_type || !model || efficiency_l_per_100km == null) {
      return res.status(400).json({
        error:
          'engine_type, fuel_type, model, and efficiency_l_per_100km are required',
      });
    }

    // const efficiencyDecimal = new Decimal(efficiency_l_per_100km);

    const vehicle = await prisma.vehicle.create({
      data: {
        user_id: userId,
        engine_type,
        fuel_type,
        model,
        efficiency_l_per_100km: efficiency_l_per_100km.toString(),
      },
    });

    return res.status(201).json(vehicle);
  } catch (err) {
    console.error('Error creating vehicle', err);
    return res.status(500).json({ error: 'Failed to create vehicle' });
  }
});

export default router;
