// Geographic coordinates
export interface Coordinates {
  latitude: number;
  longitude: number;
}

// Geocoding response
export interface GeocodeResult {
  latitude: number;
  longitude: number;
  display_name?: string;
}

// Route segment
export interface RouteSegment extends Coordinates { }

// Station data
export interface Station {
  id: string;
  name?: string;
  latitude: number;
  longitude: number;
  price?: number;
}

// Fuel stop in the plan
export interface PlanStop {
  stationId: string;
  stationName: string;
  latitude: number;
  longitude: number;
  buyLiters: number;
  pricePerLiter: number;
  cost: number;
  reason: string;
}

// Waypoint for navigation
export interface Waypoint extends Coordinates {
  name?: string;
}

// Vehicle configuration
export interface VehicleConfig {
  fuelType: string;
  consumption: number;      // L/100km
  tankCapacity: number;     // L
  currentFuel: number;      // L
}

// Route request parameters
export interface RouteRequest {
  origin: Coordinates;
  destination: Coordinates;
}

// Plan request parameters
export interface PlanRequest {
  geometry: string;
  fuelType: string;
  consumption: number;
  tankCapacity: number;
  currentFuel: number;
  radiusMeters: number;
}

// Plan response
export interface PlanResponse {
  feasible: boolean;
  noRefuelingNeeded?: boolean;
  cannotReachFirstStation?: boolean;
  planStops: PlanStop[];
  waypoints: Waypoint[];
  totalCost: number;
  totalLiters: number;
  message?: string;
  reachableDistance?: string;
  tripInfo?: {
    distanceKm: string;
    fuelNeededLiters: string;
    currentFuelLiters: string;
    remainingFuelLiters: string;
  };
  details?: any;
}

// Direction/Route API response
export interface DirectionsResponse {
  routes: Array<{
    geometry: string;
    distance: number;
    duration: number;
    legs: Array<{
      steps: any[];
    }>;
  }>;
}

export type RootStackParamList = {
  Home: {
    origin?: string;
    destination?: string;
    originCoords?: { latitude: number; longitude: number };
    destinationCoords?: { latitude: number; longitude: number };
    vehicleId?: string;
  } | undefined;
  Authentication: undefined;
  Profile: undefined;
  SearchHistory: undefined;
};