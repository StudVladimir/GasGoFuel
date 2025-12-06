export interface Vehicle {
    id: string;
    userId: string;
    make: string;
    model: string;
    year: number;
    fuelType: 'petrol' | 'diesel' | 'electric' | 'hybrid';
    tankCapacity: number; // liters
    fuelConsumption: number; // L/100km
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateVehicleDTO {
    make: string;
    model: string;
    year: number;
    fuelType: 'petrol' | 'diesel' | 'electric' | 'hybrid';
    tankCapacity: number;
    fuelConsumption: number;
}

export interface UpdateVehicleDTO extends Partial<CreateVehicleDTO> {
    isDefault?: boolean;
}
