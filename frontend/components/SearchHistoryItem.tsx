import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SearchHistoryItem } from '../types/searchHistory';

interface SearchHistoryItemProps {
    item: SearchHistoryItem;
    onUse: (item: SearchHistoryItem) => void;
    onDelete: (id: string) => void;
}

/**
 * SearchHistoryItem Component
 * Displays a single search history entry
 * Shows origin → destination, vehicle, and action buttons
 */
export default function SearchHistoryItemComponent({ item, onUse, onDelete }: SearchHistoryItemProps) {
    const getRelativeTime = (dateString: string): string => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 60) {
            return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
        } else if (diffDays < 7) {
            return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
        } else {
            return date.toLocaleDateString();
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <View style={styles.routeInfo}>
                    <Text style={styles.route}>
                        {item.origin} → {item.destination}
                    </Text>
                    <View style={styles.details}>
                        <Text style={styles.vehicle}>{item.vehicleName}</Text>
                        {(item.distance != null || item.duration != null) && (
                            <>
                                <Text style={styles.separator}>•</Text>
                                <Text style={styles.stats}>
                                    {item.distance != null && `${Number(item.distance).toFixed(1)} km`}
                                    {item.distance != null && item.duration != null && ' • '}
                                    {item.duration != null && `${Math.round(item.duration)} min`}
                                </Text>
                            </>
                        )}
                    </View>
                    <View style={styles.meta}>
                        {item.fuelCost != null && (
                            <>
                                <Text style={styles.cost}>€{item.fuelCost.toFixed(2)}</Text>
                                <Text style={styles.separator}>•</Text>
                                <Text style={styles.separator}>•</Text>
                            </>
                        )}
                        {item.fuelLevel && (
                            <>
                                <Text style={styles.fuelLevel}>
                                    Fuel: {item.fuelLevel === 'full' ? 'Full' :
                                        item.fuelLevel === 'empty' ? 'Empty' :
                                            item.fuelLevel.toUpperCase()}
                                </Text>
                                <Text style={styles.separator}>•</Text>
                            </>
                        )}
                        <Text style={styles.time}>{getRelativeTime(item.createdAt)}</Text>
                    </View>
                </View>

                <View style={styles.actions}>
                    <TouchableOpacity
                        style={styles.useButton}
                        onPress={() => onUse(item)}
                    >
                        <Text style={styles.useButtonText}>Use</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => onDelete(item.id)}
                    >
                        <Ionicons name="trash-outline" size={20} color="#f44336" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
    },
    content: {
        flexDirection: 'row',
        padding: 16,
        alignItems: 'center',
    },
    routeInfo: {
        flex: 1,
        marginRight: 12,
    },
    route: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 6,
    },
    details: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    vehicle: {
        fontSize: 14,
        color: '#666',
    },
    separator: {
        marginHorizontal: 6,
        color: '#999',
    },
    stats: {
        fontSize: 14,
        color: '#666',
    },
    meta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cost: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4CAF50',
    },
    time: {
        fontSize: 12,
        color: '#999',
    },
    fuelLevel: {
        fontSize: 12,
        color: '#FF6B35',
        fontWeight: '500',
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    useButton: {
        backgroundColor: '#FF6B35',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    useButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    deleteButton: {
        padding: 8,
    },
});
