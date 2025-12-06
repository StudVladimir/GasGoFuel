import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Vehicle } from '../types/vehicle';
import { vehicleService } from '../services/vehicleService';
import { fetchWithCircuitBreaker } from '../utils/errorHandling';

interface VehicleSelectorProps {
    selectedVehicle: Vehicle | null;
    onSelectVehicle: (vehicle: Vehicle) => void;
    style?: any;
}

/**
 * VehicleSelector Component
 * Allows user to select a vehicle from their collection
 * Shows as a dropdown/modal selector
 */
export default function VehicleSelector({ selectedVehicle, onSelectVehicle, style }: VehicleSelectorProps) {
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(false);
    const hasLoadedRef = useRef(false); // Prevent multiple loads

    // Reload vehicles when component mounts
    useEffect(() => {
        if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            loadVehicles();
        }
    }, []);

    // Reload vehicles when modal becomes visible (to sync with Profile changes)
    useEffect(() => {
        if (isModalVisible) {
            loadVehicles();
        }
    }, [isModalVisible]);

    const loadVehicles = async () => {
        try {
            setLoading(true);

            const data = await fetchWithCircuitBreaker(
                'vehicles',
                () => vehicleService.getVehicles(),
                { maxRetries: 1 }
            );

            if (data) {
                setVehicles(data);

                // Auto-select default vehicle if none selected
                if (!selectedVehicle && data.length > 0) {
                    const defaultVehicle = data.find(v => v.isDefault) || data[0];
                    onSelectVehicle(defaultVehicle);
                }
            }
        } catch (error) {
            console.error('Failed to load vehicles:', error);
            // Silent fail for vehicle selector
        } finally {
            setLoading(false);
        }
    };

    const handleSelectVehicle = (vehicle: Vehicle) => {
        onSelectVehicle(vehicle);
        setIsModalVisible(false);
    };

    const getFuelTypeIcon = (fuelType: string) => {
        switch (fuelType) {
            case '95':
            case '98':
                return '⛽';
            case 'diesel': return '🛢️';
            case 'electric': return '🔋';
            default: return '🚗';
        }
    };

    const renderVehicleItem = ({ item }: { item: Vehicle }) => (
        <TouchableOpacity
            style={[
                styles.vehicleItem,
                selectedVehicle?.id === item.id && styles.selectedVehicleItem
            ]}
            onPress={() => handleSelectVehicle(item)}
        >
            <View style={styles.vehicleInfo}>
                <Text style={styles.fuelIcon}>{getFuelTypeIcon(item.fuelType)}</Text>
                <View style={styles.vehicleDetails}>
                    <Text style={styles.vehicleName}>{item.engineType} {item.model}</Text>
                    <Text style={styles.vehicleYear}>{item.efficiencyLPer100Km} L/100km</Text>
                </View>
            </View>
            {selectedVehicle?.id === item.id && (
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
            )}
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, style]}>
            <TouchableOpacity
                style={styles.selector}
                onPress={() => setIsModalVisible(true)}
            >
                <View style={styles.selectorContent}>
                    <Text style={styles.fuelIcon}>
                        {selectedVehicle ? getFuelTypeIcon(selectedVehicle.fuelType) : '🚗'}
                    </Text>
                    <View style={styles.selectorText}>
                        <Text style={styles.label}>Vehicle</Text>
                        <Text style={styles.selectedText}>
                            {selectedVehicle
                                ? `${selectedVehicle.engineType} ${selectedVehicle.model}`
                                : 'Select vehicle'}
                        </Text>
                    </View>
                </View>
                <Ionicons name="chevron-down" size={20} color="#999" />
            </TouchableOpacity>

            <Modal
                visible={isModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setIsModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Vehicle</Text>
                            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        {loading ? (
                            <ActivityIndicator size="large" color="#FF6B35" style={styles.loader} />
                        ) : (
                            <FlatList
                                data={vehicles}
                                renderItem={renderVehicleItem}
                                keyExtractor={(item) => item.id}
                                style={styles.vehicleList}
                                ListEmptyComponent={
                                    <View style={styles.emptyState}>
                                        <Text style={styles.emptyText}>No vehicles added yet</Text>
                                        <Text style={styles.emptySubtext}>Add a vehicle in your profile</Text>
                                    </View>
                                }
                            />
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 12,
    },
    selector: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(50, 50, 50, 0.9)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    selectorContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    fuelIcon: {
        fontSize: 24,
        marginRight: 12,
    },
    selectorText: {
        flex: 1,
    },
    label: {
        fontSize: 12,
        color: '#999',
        marginBottom: 2,
    },
    selectedText: {
        fontSize: 16,
        color: '#fff',
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '70%',
        paddingBottom: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    vehicleList: {
        padding: 16,
    },
    vehicleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        marginBottom: 12,
    },
    selectedVehicleItem: {
        backgroundColor: '#e8f5e9',
        borderWidth: 2,
        borderColor: '#4CAF50',
    },
    vehicleInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    vehicleDetails: {
        flex: 1,
    },
    vehicleName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    vehicleYear: {
        fontSize: 14,
        color: '#666',
    },
    loader: {
        marginVertical: 40,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        marginBottom: 8,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
    },
});
