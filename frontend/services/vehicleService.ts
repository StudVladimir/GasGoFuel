import { Vehicle, CreateVehicleDTO, UpdateVehicleDTO } from '../types/vehicle';
import { config } from '../config';
import { authClient } from './betterAuth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = `${config.baseUrl}/api`;
const GUEST_VEHICLES_KEY = 'fueltrip_guest_vehicles';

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
     * @param isAuthenticated - Optional flag from useSession hook. If provided, overrides internal checks.
     */
    async getVehicles(isAuthenticated?: boolean): Promise<Vehicle[]> {
        let session = null;

        // If explicit auth status is provided as FALSE, skip session check and go straight to guest
        if (isAuthenticated === false) {
            session = null;
        } else {
            try {
                session = await authClient.getSession();
            } catch (e) {
                // Ignore error, treat as guest
                console.error(e);
            }
        }



        // Guest Mode: Return local vehicles
        if (!session) {
            try {
                const json = await AsyncStorage.getItem(GUEST_VEHICLES_KEY);
                return json ? JSON.parse(json) : [];
            } catch (error) {
                console.error('[VehicleService] Error fetching local vehicles:', error);
                return [];
            }
        }

        // Authenticated Mode
        try {
            const response = await fetch(`${API_URL}/vehicles`, {
                method: 'GET',
                headers: this.getAuthHeaders(),
                credentials: 'omit', // Don't use 'include' - we set cookies manually
            });

            if (response.status === 401 || response.status === 403) {
                // Auth failed despite session check, fallback to guest mode
                console.warn('[VehicleService] fetch vehicles auth failed, falling back to guest mode');
                try {
                    const json = await AsyncStorage.getItem(GUEST_VEHICLES_KEY);
                    return json ? JSON.parse(json) : [];
                } catch (error) {
                    return [];
                }
            }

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
     * @param isAuthenticated - Optional flag from useSession hook.
     */
    async createVehicle(data: CreateVehicleDTO, isAuthenticated?: boolean): Promise<Vehicle> {
        let session = null;

        // If explicit auth status is provided as FALSE, skip session check and go straight to guest
        if (isAuthenticated === false) {
            session = null;
        } else {
            try {
                session = await authClient.getSession();
            } catch (e) {
                // Ignore error, treat as guest
            }
        }

        // Guest Mode: Save locally
        if (!session) {
            return this.saveLocalVehicle(data);
        }

        // Authenticated Mode
        try {
            const response = await fetch(`${API_URL}/vehicles`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
                body: JSON.stringify(data),
            });

            if (response.status === 401 || response.status === 403) {
                // Auth failed despite session check, fallback to guest mode
                console.warn('[VehicleService] Auth failed, falling back to guest mode');
                return this.saveLocalVehicle(data);
            }

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to create vehicle');
            }

            const result = await response.json();
            return result.data.vehicle;
        } catch (error) {
            // If fetch fails (network), fallback to guest? Maybe not.
            console.error('[VehicleService] Error creating vehicle:', error);
            throw error;
        }
    }

    /**
     * Helper to save vehicle locally (Guest Mode)
     */
    private async saveLocalVehicle(data: CreateVehicleDTO): Promise<Vehicle> {
        try {
            const newVehicle: Vehicle = {
                id: `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                userId: 'guest',
                engineType: data.engineType,
                model: data.model,
                fuelType: data.fuelType,
                tankCapacityL: data.tankCapacityL,
                efficiencyLPer100Km: data.efficiencyLPer100Km,
                isDefault: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            const existing = await this.getVehicles();
            const updated = [...existing, newVehicle];

            // If this is the first vehicle, make it default
            if (updated.length === 1) {
                newVehicle.isDefault = true;
            }

            await AsyncStorage.setItem(GUEST_VEHICLES_KEY, JSON.stringify(updated));
            return newVehicle;
        } catch (error) {
            console.error('[VehicleService] Error saving local vehicle:', error);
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
     * @param isAuthenticated - Optional flag from useSession hook.
     */
    async deleteVehicle(id: string, isAuthenticated?: boolean): Promise<void> {
        let session = null;

        // If explicit auth status is provided as FALSE, skip session check and go straight to guest
        if (isAuthenticated === false) {
            session = null;
        } else {
            try {
                session = await authClient.getSession();
            } catch (e) {
                // Ignore error, treat as guest
            }
        }

        // Guest Mode: Delete locally
        if (!session) {
            return this.deleteGuestVehicle(id);
        }

        try {
            const response = await fetch(`${API_URL}/vehicles/${id}`, {
                method: 'DELETE',
                headers: this.getAuthHeaders(),
                credentials: 'omit',
            });

            if (response.status === 401 || response.status === 403) {
                // Auth failed despite session check, fallback to guest mode
                console.warn('[VehicleService] Delete auth failed, falling back to guest mode');
                return this.deleteGuestVehicle(id);
            }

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
     * Delete a guest vehicle locally
     */
    async deleteGuestVehicle(id: string): Promise<void> {
        try {
            const vehicles = await this.getVehicles();
            const filtered = vehicles.filter(v => v.id !== id);
            await AsyncStorage.setItem(GUEST_VEHICLES_KEY, JSON.stringify(filtered));
        } catch (error) {
            console.error('[VehicleService] Error deleting local vehicle:', error);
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
