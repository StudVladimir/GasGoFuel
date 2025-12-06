import { SearchHistoryItem } from '../types/searchHistory';

export const mockSearchHistory: SearchHistoryItem[] = [
    {
        id: 's1',
        userId: 'user1',
        origin: 'Mikkeli',
        destination: 'Helsinki',
        originCoords: { latitude: 61.6878, longitude: 27.2725 },
        destinationCoords: { latitude: 60.1695, longitude: 24.9354 },
        vehicleId: 'v1',
        vehicleName: 'Toyota Corolla',
        distance: 232.5,
        duration: 165,
        fuelCost: 18.50,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
    },
    {
        id: 's2',
        userId: 'user1',
        origin: 'Mikkeli',
        destination: 'Tampere',
        originCoords: { latitude: 61.6878, longitude: 27.2725 },
        destinationCoords: { latitude: 61.4978, longitude: 23.7610 },
        vehicleId: 'v2',
        vehicleName: 'Volkswagen Golf',
        distance: 178.3,
        duration: 128,
        fuelCost: 12.80,
        createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
    },
    {
        id: 's3',
        userId: 'user1',
        origin: 'Lappeenranta',
        destination: 'Mikkeli',
        originCoords: { latitude: 61.0587, longitude: 28.1887 },
        destinationCoords: { latitude: 61.6878, longitude: 27.2725 },
        vehicleId: 'v1',
        vehicleName: 'Toyota Corolla',
        distance: 95.2,
        duration: 72,
        fuelCost: 7.60,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
    },
    {
        id: 's4',
        userId: 'user1',
        origin: 'Helsinki',
        destination: 'Turku',
        originCoords: { latitude: 60.1695, longitude: 24.9354 },
        destinationCoords: { latitude: 60.4518, longitude: 22.2666 },
        vehicleId: 'v3',
        vehicleName: 'Tesla Model 3',
        distance: 168.5,
        duration: 115,
        fuelCost: 5.20,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), // 3 days ago
    },
    {
        id: 's5',
        userId: 'user1',
        origin: 'Tampere',
        destination: 'Oulu',
        originCoords: { latitude: 61.4978, longitude: 23.7610 },
        destinationCoords: { latitude: 65.0121, longitude: 25.4651 },
        vehicleId: 'v2',
        vehicleName: 'Volkswagen Golf',
        distance: 412.8,
        duration: 295,
        fuelCost: 28.90,
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(), // 5 days ago
    },
];
