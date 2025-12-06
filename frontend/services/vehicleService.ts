import { Vehicle, CreateVehicleDTO, UpdateVehicleDTO } from '../types/vehicle';
import { mockVehicles } from '../data/mockVehicles';

/**
 * Vehicle Service - Handles all vehicle-related operations
 * Following Single Responsibility Principle
 */
class VehicleService {
    private vehicles: Vehicle[] = [...mockVehicles];

    /**
     * Get all vehicles for the current user
     */
    async getVehicles(): Promise<Vehicle[]> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 300));
        return [...this.vehicles];
    }

    /**
     * Get the default vehicle
     */
    async getDefaultVehicle(): Promise<Vehicle | null> {
        await new Promise(resolve => setTimeout(resolve, 100));
        return this.vehicles.find(v => v.isDefault) || null;
    }

    /**
     * Get a specific vehicle by ID
     */
    async getVehicleById(id: string): Promise<Vehicle | null> {
        await new Promise(resolve => setTimeout(resolve, 100));
        return this.vehicles.find(v => v.id === id) || null;
    }

    /**
     * Create a new vehicle
     */
    async createVehicle(data: CreateVehicleDTO): Promise<Vehicle> {
        await new Promise(resolve => setTimeout(resolve, 300));

        const newVehicle: Vehicle = {
            id: `v${Date.now()}`,
            userId: 'user1', // TODO: Get from auth context
            ...data,
            isDefault: this.vehicles.length === 0, // First vehicle is default
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        this.vehicles.push(newVehicle);
        return newVehicle;
    }

    /**
     * Update an existing vehicle
     */
    async updateVehicle(id: string, data: UpdateVehicleDTO): Promise<Vehicle> {
        await new Promise(resolve => setTimeout(resolve, 300));

        const index = this.vehicles.findIndex(v => v.id === id);
        if (index === -1) {
            throw new Error('Vehicle not found');
        }

        // If setting as default, unset all others
        if (data.isDefault) {
            this.vehicles.forEach(v => {
                v.isDefault = false;
            });
        }

        this.vehicles[index] = {
            ...this.vehicles[index],
            ...data,
            updatedAt: new Date().toISOString(),
        };

        return this.vehicles[index];
    }

    /**
     * Delete a vehicle
     */
    async deleteVehicle(id: string): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 300));

        const index = this.vehicles.findIndex(v => v.id === id);
        if (index === -1) {
            throw new Error('Vehicle not found');
        }

        const wasDefault = this.vehicles[index].isDefault;
        this.vehicles.splice(index, 1);

        // If deleted vehicle was default, set first remaining as default
        if (wasDefault && this.vehicles.length > 0) {
            this.vehicles[0].isDefault = true;
        }
    }

    /**
     * Set a vehicle as default
     */
    async setDefaultVehicle(id: string): Promise<Vehicle> {
        return this.updateVehicle(id, { isDefault: true });
    }
}

// Export singleton instance
export const vehicleService = new VehicleService();
