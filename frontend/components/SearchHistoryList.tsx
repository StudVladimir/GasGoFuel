import React, { useState, useEffect, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import SearchHistoryItemComponent from './SearchHistoryItem';
import { SearchHistoryItem } from '../types/searchHistory';
import { searchHistoryService } from '../services/searchHistoryService';
import { fetchWithCircuitBreaker, isAuthError } from '../utils/errorHandling';

interface SearchHistoryListProps {
    onUseSearch: (item: SearchHistoryItem) => void;
    limit?: number;
}

/**
 * SearchHistoryList Component
 * Displays paginated search history with infinite scroll
 * Supports swipe-to-delete and "Use" functionality
 */
export default function SearchHistoryList({ onUseSearch, limit = 10 }: SearchHistoryListProps) {
    const [history, setHistory] = useState<SearchHistoryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const hasLoadedRef = useRef(false); // Prevent multiple loads

    useEffect(() => {
        if (!hasLoadedRef.current) {
            hasLoadedRef.current = true;
            loadHistory(1);
        }
    }, []);

    const loadHistory = async (pageNum: number, isRefresh: boolean = false) => {
        if (pageNum === 1) {
            isRefresh ? setRefreshing(true) : setLoading(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const response = await fetchWithCircuitBreaker(
                'search-history',
                () => searchHistoryService.getSearchHistory(pageNum, limit),
                { maxRetries: 0 }, // No retries - fail fast
                isRefresh // Bypass circuit breaker on manual refresh
            );

            if (response) {
                if (pageNum === 1) {
                    setHistory(response.data);
                } else {
                    setHistory(prev => [...prev, ...response.data]);
                }

                setHasMore(response.pagination.hasMore);
                setPage(pageNum);
            }
        } catch (error: any) {
            console.error('Failed to load search history:', error);

            if (!isAuthError(error)) {
                Alert.alert('Error', 'Failed to load search history');
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
            setLoadingMore(false);
        }
    };

    const handleRefresh = () => {
        loadHistory(1, true);
    };

    const handleLoadMore = () => {
        if (!loadingMore && hasMore) {
            loadHistory(page + 1);
        }
    };

    const handleDelete = async (id: string) => {
        Alert.alert(
            'Delete Search',
            'Are you sure you want to delete this search from history?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await searchHistoryService.deleteSearchHistory(id);
                            setHistory(prev => prev.filter(item => item.id !== id));
                        } catch (error) {
                            console.error('Failed to delete search:', error);
                            Alert.alert('Error', 'Failed to delete search');
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: SearchHistoryItem }) => (
        <SearchHistoryItemComponent
            item={item}
            onUse={onUseSearch}
            onDelete={handleDelete}
        />
    );

    const renderFooter = () => {
        if (!loadingMore) return null;
        return (
            <View style={styles.footer}>
                <ActivityIndicator size="small" color="#FF6B35" />
            </View>
        );
    };

    const renderEmpty = () => {
        if (loading) return null;
        return (
            <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🕐</Text>
                <Text style={styles.emptyText}>No search history yet</Text>
                <Text style={styles.emptySubtext}>Your recent searches will appear here</Text>
            </View>
        );
    };

    if (loading && history.length === 0) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B35" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerIcon}>🕐</Text>
                <Text style={styles.headerText}>Recent Searches</Text>
            </View>

            <FlatList
                data={history}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                refreshing={refreshing}
                onRefresh={handleRefresh}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
                ListEmptyComponent={renderEmpty}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 40,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    headerIcon: {
        fontSize: 24,
        marginRight: 8,
    },
    headerText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    listContent: {
        padding: 16,
    },
    footer: {
        paddingVertical: 20,
        alignItems: 'center',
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
