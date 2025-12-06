export interface Vehicle {
    id: string;
    userId: string;
    engineType: string; // Make/brand (e.g., "Toyota", "Honda")
    model: string;
    fuelType: '95' | '98' | 'diesel' | 'electric'; // Match backend validation
    efficiencyLPer100Km: number; // Fuel consumption in L/100km
    tankCapacityL: number; // Tank capacity in liters
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateVehicleDTO {
    engineType: string; // Make/brand of the vehicle
    model: string;
    fuelType: '95' | '98' | 'diesel' | 'electric'; // Match backend validation
    efficiencyLPer100Km: number; // Fuel consumption in L/100km
    tankCapacityL: number; // Tank capacity in liters
    isDefault?: boolean;
}

export interface UpdateVehicleDTO extends Partial<CreateVehicleDTO> {
    isDefault?: boolean;
}
