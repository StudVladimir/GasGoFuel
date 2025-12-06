import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { CreateVehicleDTO } from '../types/vehicle';

interface AddVehicleModalProps {
    visible: boolean;
    onClose: () => void;
    onAdd: (vehicle: CreateVehicleDTO) => Promise<void>;
}

const FUEL_TYPES = [
    { value: '95', label: 'Petrol 95', icon: '⛽' },
    { value: '98', label: 'Petrol 98', icon: '⛽' },
    { value: 'diesel', label: 'Diesel', icon: '🛢️' },
    { value: 'electric', label: 'Electric', icon: '🔋' },
] as const;

/**
 * AddVehicleModal Component
 * Modal form for adding a new vehicle
 */
export default function AddVehicleModal({ visible, onClose, onAdd }: AddVehicleModalProps) {
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState('');
    const [fuelType, setFuelType] = useState<'95' | '98' | 'diesel' | 'electric'>('95');
    const [tankCapacity, setTankCapacity] = useState('');
    const [fuelConsumption, setFuelConsumption] = useState('');
    const [loading, setLoading] = useState(false);

    const resetForm = () => {
        setMake('');
        setModel('');
        setYear('');
        setFuelType('95');
        setTankCapacity('');
        setFuelConsumption('');
    };

    const handleSubmit = async () => {
        // Validation
        if (!make.trim() || !model.trim()) {
            Alert.alert('Error', 'Please enter make and model');
            return;
        }

        const yearNum = parseInt(year);
        if (!year || isNaN(yearNum) || yearNum < 1900 || yearNum > new Date().getFullYear() + 1) {
            Alert.alert('Error', 'Please enter a valid year');
            return;
        }

        const tankNum = parseFloat(tankCapacity);
        if (!tankCapacity || isNaN(tankNum) || tankNum <= 0) {
            Alert.alert('Error', 'Please enter a valid tank capacity');
            return;
        }

        const consumptionNum = parseFloat(fuelConsumption);
        if (!fuelConsumption || isNaN(consumptionNum) || consumptionNum <= 0) {
            Alert.alert('Error', 'Please enter a valid fuel consumption');
            return;
        }

        try {
            setLoading(true);
            await onAdd({
                engineType: make.trim(), // Backend uses 'engineType' for make/brand
                model: model.trim(),
                fuelType,
                efficiencyLPer100Km: consumptionNum, // Backend uses 'efficiencyLPer100Km'
                tankCapacityL: tankNum,
            });
            resetForm();
            onClose();
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to add vehicle');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={styles.modal}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Add New Vehicle</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#333" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Make *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g., Toyota"
                                value={make}
                                onChangeText={setMake}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Model *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g., Corolla"
                                value={model}
                                onChangeText={setModel}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Year *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g., 2020"
                                value={year}
                                onChangeText={setYear}
                                keyboardType="numeric"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Fuel Type *</Text>
                            <View style={styles.fuelTypeGrid}>
                                {FUEL_TYPES.map((type) => (
                                    <TouchableOpacity
                                        key={type.value}
                                        style={[
                                            styles.fuelTypeButton,
                                            fuelType === type.value && styles.fuelTypeButtonActive
                                        ]}
                                        onPress={() => setFuelType(type.value)}
                                    >
                                        <Text style={styles.fuelTypeIcon}>{type.icon}</Text>
                                        <Text style={[
                                            styles.fuelTypeText,
                                            fuelType === type.value && styles.fuelTypeTextActive
                                        ]}>
                                            {type.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Tank Capacity (L) *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g., 50"
                                value={tankCapacity}
                                onChangeText={setTankCapacity}
                                keyboardType="decimal-pad"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Fuel Consumption (L/100km) *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g., 6.5"
                                value={fuelConsumption}
                                onChangeText={setFuelConsumption}
                                keyboardType="decimal-pad"
                            />
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton]}
                            onPress={onClose}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.button, styles.addButton]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            <Text style={styles.addButtonText}>
                                {loading ? 'Adding...' : 'Add Vehicle'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modal: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '90%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    form: {
        padding: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        color: '#333',
    },
    fuelTypeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    fuelTypeButton: {
        flex: 1,
        minWidth: '45%',
        alignItems: 'center',
        padding: 16,
        borderWidth: 2,
        borderColor: '#ddd',
        borderRadius: 12,
        backgroundColor: '#f9f9f9',
    },
    fuelTypeButtonActive: {
        borderColor: '#FF6B35',
        backgroundColor: '#FFF5F0',
    },
    fuelTypeIcon: {
        fontSize: 32,
        marginBottom: 8,
    },
    fuelTypeText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#666',
    },
    fuelTypeTextActive: {
        color: '#FF6B35',
        fontWeight: '600',
    },
    footer: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    button: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#f5f5f5',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
    },
    addButton: {
        backgroundColor: '#FF6B35',
    },
    addButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
});
