import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { Vehicle } from '../types/vehicle';
import { vehicleService } from '../services/vehicleService';

interface VehicleManagementProps {
    onAddVehicle?: () => void;
}

/**
 * VehicleManagement Component
 * Displays and manages user's vehicle collection
 * Allows add, edit, delete, and set default operations
 */
export default function VehicleManagement({ onAddVehicle }: VehicleManagementProps) {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadVehicles();
    }, []);

    const loadVehicles = async () => {
        try {
            setLoading(true);
            const data = await vehicleService.getVehicles();
            setVehicles(data);
        } catch (error) {
            console.error('Failed to load vehicles:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to load vehicles',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSetDefault = async (vehicleId: string) => {
        try {
            await vehicleService.setDefaultVehicle(vehicleId);
            await loadVehicles();
            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Default vehicle updated',
            });
        } catch (error) {
            console.error('Failed to set default vehicle:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to set default vehicle',
            });
        }
    };

    const handleDelete = (vehicle: Vehicle) => {
        Alert.alert(
            'Delete Vehicle',
            `Are you sure you want to delete ${vehicle.engineType} ${vehicle.model}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await vehicleService.deleteVehicle(vehicle.id);
                            await loadVehicles();
                            Toast.show({
                                type: 'success',
                                text1: 'Deleted',
                                text2: `${vehicle.engineType} ${vehicle.model} removed`,
                            });
                        } catch (error) {
                            console.error('Failed to delete vehicle:', error);
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: 'Failed to delete vehicle',
                            });
                        }
                    },
                },
            ]
        );
    };

    const getFuelTypeIcon = (fuelType: string) => {
        switch (fuelType) {
            case 'petrol': return '⛽';
            case 'diesel': return '🛢️';
            case 'electric': return '🔋';
            case 'hybrid': return '⚡';
            default: return '🚗';
        }
    };

    if (loading && vehicles.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B35" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>My Vehicles</Text>
                <TouchableOpacity style={styles.addButton} onPress={onAddVehicle}>
                    <Ionicons name="add-circle" size={24} color="#FF6B35" />
                    <Text style={styles.addButtonText}>Add Vehicle</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.listContent}>
                {vehicles.map((item) => (
                    <View key={item.id} style={[styles.vehicleCard, item.isDefault && styles.defaultCard]}>
                        <View style={styles.cardHeader}>
                            <View style={styles.vehicleInfo}>
                                <Text style={styles.fuelIcon}>{getFuelTypeIcon(item.fuelType)}</Text>
                                <View style={styles.vehicleDetails}>
                                    <Text style={styles.vehicleName}>{item.engineType} {item.model}</Text>
                                    <Text style={styles.vehicleYear}>{item.efficiencyLPer100Km} L/100km</Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                style={[styles.starButton, item.isDefault && styles.starButtonActive]}
                                onPress={() => !item.isDefault && handleSetDefault(item.id)}
                            >
                                <Ionicons
                                    name={item.isDefault ? "star" : "star-outline"}
                                    size={24}
                                    color={item.isDefault ? "#FFD700" : "#999"}
                                />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.specs}>
                            <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Fuel Type</Text>
                                <Text style={styles.specValue}>{item.fuelType}</Text>
                            </View>
                            <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Efficiency</Text>
                                <Text style={styles.specValue}>{item.efficiencyLPer100Km} L/100km</Text>
                            </View>
                            <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Tank</Text>
                                <Text style={styles.specValue}>{item.tankCapacityL} L</Text>
                            </View>
                        </View>

                        <View style={styles.cardActions}>
                            {item.isDefault && (
                                <View style={styles.defaultBadge}>
                                    <Text style={styles.defaultBadgeText}>Default</Text>
                                </View>
                            )}
                            <TouchableOpacity
                                style={styles.deleteButton}
                                onPress={() => handleDelete(item)}
                            >
                                <Ionicons name="trash-outline" size={20} color="#f44336" />
                                <Text style={styles.deleteButtonText}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}

                {vehicles.length === 0 && (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyIcon}>🚗</Text>
                        <Text style={styles.emptyText}>No vehicles added yet</Text>
                        <Text style={styles.emptySubtext}>Add your first vehicle to get started</Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#fff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    addButtonText: {
        fontSize: 16,
        color: '#FF6B35',
        fontWeight: '600',
    },
    listContent: {
        padding: 16,
    },
    vehicleCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    defaultCard: {
        borderWidth: 2,
        borderColor: '#FFD700',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    vehicleInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    fuelIcon: {
        fontSize: 32,
        marginRight: 12,
    },
    vehicleDetails: {
        flex: 1,
    },
    vehicleName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    vehicleYear: {
        fontSize: 14,
        color: '#666',
    },
    starButton: {
        padding: 8,
    },
    starButtonActive: {
        backgroundColor: '#FFF9E6',
        borderRadius: 20,
    },
    specs: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    specItem: {
        flex: 1,
        alignItems: 'center',
    },
    specLabel: {
        fontSize: 12,
        color: '#999',
        marginBottom: 4,
    },
    specValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    cardActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    defaultBadge: {
        backgroundColor: '#FFD700',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    defaultBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#333',
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        padding: 8,
    },
    deleteButtonText: {
        fontSize: 14,
        color: '#f44336',
        fontWeight: '500',
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyIcon: {
        fontSize: 64,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginBottom: 8,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
    },
});
