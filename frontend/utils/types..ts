export interface Car {
    id: number;
    name: string;
    year: number;
    fuelType: string;
    consumption: string; 
    isDefault?: boolean;
}

export interface User {
    id: number;
    name: string;
    email: string;
    cars: Car[];
}

export type RootStackParamList = {
    Auth: undefined;
    Home: undefined;
    Result: undefined;
};