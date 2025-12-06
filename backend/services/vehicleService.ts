import { prisma } from '../lib/prisma';
import { Vehicle } from '../generated/prisma';

/**
 * Vehicle Service - Business logic layer
 * Single Responsibility: Handle vehicle-related business operations
 * Dependency Inversion: Depends on Prisma interface, not implementation
 */
export class VehicleService {
    /**
     * Get all vehicles for a user
     */
    async getUserVehicles(userId: string): Promise<Vehicle[]> {
        return prisma.vehicle.findMany({
            where: { userId },
            orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        });
    }

    /**
     * Get a specific vehicle by ID
     */
    async getVehicleById(id: number): Promise<Vehicle | null> {
        return prisma.vehicle.findUnique({
            where: { id },
        });
    }

    /**
     * Create a new vehicle
     */
    async createVehicle(
        userId: string,
        data: {
            engineType: string;
            fuelType: string;
            model: string;
            efficiencyLPer100Km: number;
            tankCapacityL: number;
            isDefault?: boolean;
        }
    ): Promise<Vehicle> {
        // Business logic: If setting as default, unset others
        if (data.isDefault) {
            await this.unsetAllDefaults(userId);
        }

        return prisma.vehicle.create({
            data: {
                userId,
                ...data,
                isDefault: data.isDefault || false,
            },
        });
    }

    /**
     * Update a vehicle
     */
    async updateVehicle(
        id: number,
        userId: string,
        data: {
            engineType?: string;
            fuelType?: string;
            model?: string;
            efficiencyLPer100Km?: number;
            tankCapacityL?: number;
            isDefault?: boolean;
        }
    ): Promise<Vehicle> {
        // Business logic: If setting as default, unset others
        if (data.isDefault) {
            await this.unsetAllDefaults(userId, id);
        }

        return prisma.vehicle.update({
            where: { id },
            data,
        });
    }

    /**
     * Delete a vehicle
     */
    async deleteVehicle(id: number): Promise<void> {
        await prisma.vehicle.delete({
            where: { id },
        });
    }

    /**
     * Set a vehicle as default
     */
    async setAsDefault(id: number, userId: string): Promise<Vehicle> {
        await this.unsetAllDefaults(userId, id);

        return prisma.vehicle.update({
            where: { id },
            data: { isDefault: true },
        });
    }

    /**
     * Check if user owns a vehicle
     */
    async checkOwnership(id: number, userId: string): Promise<boolean> {
        const vehicle = await prisma.vehicle.findUnique({
            where: { id },
            select: { userId: true },
        });

        return vehicle?.userId === userId;
    }

    /**
     * Private helper: Unset all default vehicles for a user
     */
    private async unsetAllDefaults(
        userId: string,
        exceptId?: number
    ): Promise<void> {
        await prisma.vehicle.updateMany({
            where: {
                userId,
                ...(exceptId && { id: { not: exceptId } }),
            },
            data: { isDefault: false },
        });
    }
}

// Export singleton instance
export const vehicleService = new VehicleService();
