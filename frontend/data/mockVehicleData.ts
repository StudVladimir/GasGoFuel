import { VehicleConfig } from '../types';

/**
 * Mock vehicle configuration for testing
 * In production, this would come from user input or profile
 */
export const mockVehicleConfig: VehicleConfig = {
  fuelType: '95',        // Fuel type: '95', '98', or 'diesel'
  consumption: 7.0,      // Fuel consumption in L/100km
  tankCapacity: 50,      // Tank capacity in liters
  currentFuel: 10,       // Current fuel level in liters
};

/**
 * Alternative vehicle configurations for testing different scenarios
 */
export const mockVehicleConfigs = {
  // Small car with good fuel economy
  economyCar: {
    fuelType: '95',
    consumption: 5.5,
    tankCapacity: 45,
    currentFuel: 15,
  } as VehicleConfig,

  // SUV with higher consumption
  suv: {
    fuelType: '98',
    consumption: 9.5,
    tankCapacity: 70,
    currentFuel: 20,
  } as VehicleConfig,

  // Diesel car
  dieselCar: {
    fuelType: 'diesel',
    consumption: 6.0,
    tankCapacity: 55,
    currentFuel: 12,
  } as VehicleConfig,

  // Nearly empty tank scenario
  lowFuel: {
    fuelType: '95',
    consumption: 7.0,
    tankCapacity: 50,
    currentFuel: 5,
  } as VehicleConfig,

  // Full tank scenario
  fullTank: {
    fuelType: '95',
    consumption: 7.0,
    tankCapacity: 50,
    currentFuel: 50,
  } as VehicleConfig,
};
