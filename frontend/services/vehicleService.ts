import { Vehicle, CreateVehicleDTO, UpdateVehicleDTO } from '../types/vehicle';
import { config } from '../config';
import { authClient } from './betterAuth';

const API_URL = `${config.baseUrl}/api`;

/**
 * Vehicle Service - Handles all vehicle-related operations
 * Uses Better Auth's getCookie() for authenticated requests
 */
class VehicleService {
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
     * Get all vehicles for the current user
     */
    async getVehicles(): Promise<Vehicle[]> {
        try {
            const response = await fetch(`${API_URL}/vehicles`, {
                method: 'GET',
                headers: this.getAuthHeaders(),
                credentials: 'omit', // Don't use 'include' - we set cookies manually
            });

            if (!response.ok) {
                throw new Error(`Failed to fetch vehicles: ${response.statusText}`);
            }

            const data = await response.json();
            return data.data?.vehicles || [];
        } catch (error) {
            console.error('[VehicleService] Error fetching vehicles:', error);
            throw error;
        }
    }

    /**
     * Get the default vehicle
     */
    async getDefaultVehicle(): Promise<Vehicle | null> {
        const vehicles = await this.getVehicles();
        return vehicles.find((v) => v.isDefault) || null;
    }

    /**
     * Get a specific vehicle by ID
     */
    async getVehicleById(id: string): Promise<Vehicle | null> {
        const vehicles = await this.getVehicles();
        return vehicles.find((v) => v.id === id) || null;
    }

    /**
     * Create a new vehicle
     */
    async createVehicle(data: CreateVehicleDTO): Promise<Vehicle> {
        try {
            const response = await fetch(`${API_URL}/vehicles`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to create vehicle');
            }

            const result = await response.json();
            return result.data.vehicle;
        } catch (error) {
            console.error('[VehicleService] Error creating vehicle:', error);
            throw error;
        }
    }

    /**
     * Update an existing vehicle
     */
    async updateVehicle(id: string, data: UpdateVehicleDTO): Promise<Vehicle> {
        try {
            const response = await fetch(`${API_URL}/vehicles/${id}`, {
                method: 'PUT',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to update vehicle');
            }

            const result = await response.json();
            return result.data.vehicle;
        } catch (error) {
            console.error('[VehicleService] Error updating vehicle:', error);
            throw error;
        }
    }

    /**
     * Delete a vehicle
     */
    async deleteVehicle(id: string): Promise<void> {
        try {
            const response = await fetch(`${API_URL}/vehicles/${id}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to delete vehicle');
            }
        } catch (error) {
            console.error('[VehicleService] Error deleting vehicle:', error);
            throw error;
        }
    }

    /**
     * Set a vehicle as default
     */
    async setDefaultVehicle(id: string): Promise<Vehicle> {
        try {
            const response = await fetch(`${API_URL}/vehicles/${id}/default`, {
                method: 'PATCH',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to set default vehicle');
            }

            const result = await response.json();
            return result.data.vehicle;
        } catch (error) {
            console.error('[VehicleService] Error setting default vehicle:', error);
            throw error;
        }
    }
}

// Export singleton instance
export const vehicleService = new VehicleService();
