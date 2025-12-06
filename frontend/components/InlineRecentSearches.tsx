import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SearchHistoryItem } from '../types/searchHistory';
import { searchHistoryService } from '../services/searchHistoryService';
import { useAuth } from '../contexts/AuthContext';

interface InlineRecentSearchesProps {
    onUseSearch: (item: SearchHistoryItem) => void;
    limit?: number;
}

/**
 * InlineRecentSearches Component
 * Displays recent searches inline below destination input
 * Similar to inspiration image - compact cards with "Use" button
 */
export default function InlineRecentSearches({ onUseSearch, limit = 3 }: InlineRecentSearchesProps) {
    const { isAuthenticated } = useAuth();
    const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Only load if authenticated
        if (isAuthenticated) {
            loadRecentSearches();
        }
    }, [isAuthenticated]);

    const loadRecentSearches = async () => {
        try {
            setLoading(true);
            const recent = await searchHistoryService.getRecentSearches(limit);
            setSearches(recent);
        } catch (error) {
            console.error('Failed to load recent searches:', error);
        } finally {
            setLoading(false);
        }
    };

    // Don't render anything for guest users
    if (!isAuthenticated) {
        return null;
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerIcon}>🕐</Text>
                    <Text style={styles.headerText}>Recent Searches</Text>
                </View>
                <ActivityIndicator size="small" color="#FF6B35" style={styles.loader} />
            </View>
        );
    }

    if (searches.length === 0) {
        return null;
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerIcon}>🕐</Text>
                <Text style={styles.headerText}>Recent Searches</Text>
            </View>
            {searches.map((item, index) => (
                <View key={item.id}>
                    {index > 0 && <View style={styles.separator} />}
                    <View style={styles.searchCard}>
                        <View style={styles.searchInfo}>
                            <Text style={styles.route} numberOfLines={1}>
                                {item.origin} → {item.destination}
                            </Text>
                            <Text style={styles.vehicle} numberOfLines={1}>
                                {item.vehicleName}
                            </Text>
                        </View>
                        <TouchableOpacity
                            style={styles.useButton}
                            onPress={() => onUseSearch(item)}
                        >
                            <Text style={styles.useButtonText}>Use</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: 'rgba(50, 50, 50, 0.95)',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    headerIcon: {
        fontSize: 20,
        marginRight: 8,
    },
    headerText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    loader: {
        paddingVertical: 20,
    },
    searchCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(70, 70, 70, 0.6)',
        borderRadius: 12,
        padding: 12,
    },
    separator: {
        height: 8,
    },
    searchInfo: {
        flex: 1,
        marginRight: 12,
    },
    route: {
        fontSize: 15,
        fontWeight: '500',
        color: '#fff',
        marginBottom: 4,
    },
    vehicle: {
        fontSize: 13,
        color: '#999',
    },
    useButton: {
        backgroundColor: '#FF6B35',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
    },
    useButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
});
