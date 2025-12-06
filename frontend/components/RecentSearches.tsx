import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SearchHistoryItem } from '../types/searchHistory';
import { searchHistoryService } from '../services/searchHistoryService';
import { fetchWithCircuitBreaker, isAuthError } from '../utils/errorHandling';

interface RecentSearchesProps {
  onUseSearch: (item: SearchHistoryItem) => void;
  limit?: number;
}

/**
 * RecentSearches Component
 * Compact display of recent searches for quick access
 * Shows in RoutePlanner below inputs
 */
export default function RecentSearches({ onUseSearch, limit = 3 }: RecentSearchesProps) {
  const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const hasLoadedRef = useRef(false); // Prevent multiple loads

  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadRecentSearches();
    }
  }, []);

  const loadRecentSearches = async () => {
    try {
      const recent = await fetchWithCircuitBreaker(
        'recent-searches',
        () => searchHistoryService.getRecentSearches(limit),
        { maxRetries: 1 }
      );

      if (recent) {
        setSearches(recent);
      }
    } catch (error: any) {
      console.error('Failed to load recent searches:', error);
      // Silent fail - don't show error to user
    }
  };

  if (searches.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setIsExpanded(!isExpanded)}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>🕐</Text>
          <Text style={styles.headerText}>Recent Searches</Text>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="#999"
        />
      </TouchableOpacity>

      {isExpanded && (
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {searches.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.searchItem}
              onPress={() => {
                onUseSearch(item);
                setIsExpanded(false);
              }}
            >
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
                onPress={() => {
                  onUseSearch(item);
                  setIsExpanded(false);
                }}
              >
                <Text style={styles.useButtonText}>Use</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(50, 50, 50, 0.95)',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  list: {
    maxHeight: 200,
  },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchInfo: {
    flex: 1,
    marginRight: 12,
  },
  route: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
    marginBottom: 4,
  },
  vehicle: {
    fontSize: 12,
    color: '#999',
  },
  useButton: {
    backgroundColor: '#FF6B35',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  useButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});