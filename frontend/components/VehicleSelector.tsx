import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList, ActivityIndicator, TouchableWithoutFeedback, Alert, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { Vehicle } from '../types/vehicle';
import { vehicleService } from '../services/vehicleService';
import { fetchWithCircuitBreaker } from '../utils/errorHandling';
import AddVehicleModal from './AddVehicleModal';
import { CreateVehicleDTO } from '../types/vehicle';
import { useAuth } from '../contexts/AuthContext';
import { authClient } from '../services/betterAuth';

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
    const { isAuthenticated } = useAuth();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(false);
    const hasLoadedRef = useRef(false); // Prevent multiple loads
    const { data: session } = authClient.useSession()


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
            console.log(session);
            const data = await fetchWithCircuitBreaker(
                'vehicles',
                () => vehicleService.getVehicles(isAuthenticated), // Pass explicit auth state from hook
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

    const handleDeleteVehicle = (vehicle: Vehicle) => {
        Alert.alert(
            "Delete Vehicle",
            `Are you sure you want to delete ${vehicle.engineType} ${vehicle.model}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            setLoading(true);
                            await vehicleService.deleteVehicle(vehicle.id, isAuthenticated);
                            await loadVehicles();
                            // If deleted vehicle was selected, clear selection
                            if (selectedVehicle?.id === vehicle.id) {
                                onSelectVehicle(null as any); // Type assertion to bypass non-null constraint if strict
                            }
                        } catch (error) {
                            console.error('Failed to delete vehicle', error);
                            Alert.alert("Error", "Failed to delete vehicle");
                        } finally {
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const renderRightActions = (progress: any, dragX: any, item: Vehicle) => {
        const scale = dragX.interpolate({
            inputRange: [-100, 0],
            outputRange: [1, 0],
            extrapolate: 'clamp',
        });

        return (
            <TouchableOpacity onPress={() => handleDeleteVehicle(item)}>
                <View style={styles.deleteAction}>
                    <Animated.Text style={[styles.deleteActionText, { transform: [{ scale }] }]}>
                        Delete
                    </Animated.Text>
                    <Ionicons name="trash-outline" size={24} color="#fff" />
                </View>
            </TouchableOpacity>
        );
    };

    const renderVehicleItem = ({ item }: { item: Vehicle }) => (
        <Swipeable
            renderRightActions={(progress, dragX) => renderRightActions(progress, dragX, item)}
            overshootRight={false}
        >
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
        </Swipeable>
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
                <TouchableWithoutFeedback onPress={() => setIsModalVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Select Vehicle</Text>
                                    <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                                        <Ionicons name="close" size={24} color="#333" />
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity
                                    style={styles.addVehicleButton}
                                    onPress={() => {
                                        setIsModalVisible(false);
                                        setIsAddModalVisible(true);
                                    }}
                                >
                                    <Ionicons name="add-circle" size={20} color="#fff" />
                                    <Text style={styles.addVehicleButtonText}>Add Vehicle</Text>
                                </TouchableOpacity>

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
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            <AddVehicleModal
                visible={isAddModalVisible}
                onClose={() => setIsAddModalVisible(false)}
                onAdd={async (dto) => {
                    const newVehicle = await vehicleService.createVehicle(dto, isAuthenticated); // Pass explicit auth state from hook
                    await loadVehicles();
                    onSelectVehicle(newVehicle);
                    setIsAddModalVisible(false);
                }}
            />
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
        width: '100%',
        height: '100%',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '80%',
        width: '100%',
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
    deleteAction: {
        backgroundColor: '#dd2c00',
        justifyContent: 'center',
        alignItems: 'center',
        width: 100,
        height: '100%',
        flexDirection: 'row',
        marginBottom: 12,
        borderRadius: 12,
        marginLeft: 8,
    },
    deleteActionText: {
        color: 'white',
        fontWeight: '600',
        padding: 5,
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
    addVehicleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FF6B35',
        margin: 16,
        padding: 12,
        borderRadius: 12,
        gap: 8,
    },
    addVehicleButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
});
