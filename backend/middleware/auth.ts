import { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../lib/auth';

/**
 * Extended Request interface with session
 */
export interface AuthenticatedRequest extends Request {
    session?: {
        user: {
            id: string;
            email: string;
            name: string;
            emailVerified: boolean;
            image?: string | null;
            createdAt: Date;
            updatedAt: Date;
        };
        session: {
            id: string;
            userId: string;
            expiresAt: Date;
            token: string;
            ipAddress?: string | null;
            userAgent?: string | null;
        };
    };
    userId?: string;
}

/**
 * Middleware to require authentication
 * Uses Better Auth's fromNodeHeaders helper
 */
export async function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        // Use Better Auth's fromNodeHeaders helper to convert Express headers
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers),
        });

        if (!session || !session.user) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Authentication required',
            });
        }

        req.session = session;
        req.userId = session.user.id;
        next();
    } catch (err) {
        console.error('[Auth Middleware] Error:', err);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to verify authentication',
        });
    }
}

/**
 * Optional authentication middleware
 * Attaches session if present, but doesn't require it
 */
export async function optionalAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers),
        });

        if (session && session.user) {
            req.session = session;
            req.userId = session.user.id;
        }

        next();
    } catch (err) {
        // Continue without auth on error
        next();
    }
}
