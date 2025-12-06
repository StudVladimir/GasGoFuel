import { Vehicle } from '../types/vehicle';

export const mockVehicles: Vehicle[] = [
    {
        id: 'v1',
        userId: 'user1',
        make: 'Toyota',
        model: 'Corolla',
        year: 2020,
        fuelType: 'petrol',
        tankCapacity: 50,
        fuelConsumption: 6.5,
        isDefault: true,
        createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 30).toISOString(),
    },
    {
        id: 'v2',
        userId: 'user1',
        make: 'Volkswagen',
        model: 'Golf',
        year: 2019,
        fuelType: 'diesel',
        tankCapacity: 50,
        fuelConsumption: 5.2,
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 60).toISOString(),
    },
    {
        id: 'v3',
        userId: 'user1',
        make: 'Tesla',
        model: 'Model 3',
        year: 2022,
        fuelType: 'electric',
        tankCapacity: 75, // kWh battery capacity
        fuelConsumption: 15, // kWh/100km
        isDefault: false,
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
];
