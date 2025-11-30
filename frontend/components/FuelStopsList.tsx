import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PlanStop, Station } from '../types';

interface FuelStopsListProps {
  planStops: PlanStop[];
  stations: Station[];
}

export default function FuelStopsList({ planStops, stations }: FuelStopsListProps) {
  if (planStops.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No fuel stops planned</Text>
        <Text style={styles.emptySubtext}>Your current fuel is sufficient for this trip</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>Total stops: {planStops.length}</Text>
        <Text style={styles.summaryText}>
          Total cost: {planStops.reduce((sum, stop) => sum + stop.cost, 0).toFixed(2)} EUR
        </Text>
      </View>

      {planStops.map((stop, idx) => {
        const found = stations.find((s) => s.id === stop.stationId);
        return (
          <View key={`stop-${idx}`} style={styles.stopCard}>
            <View style={styles.stopHeader}>
              <View style={styles.stopNumber}>
                <Text style={styles.stopNumberText}>{idx + 1}</Text>
              </View>
              <Text style={styles.stopName}>
                {found?.name || stop.stationName || `Station ${idx + 1}`}
              </Text>
            </View>

            <View style={styles.stopDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>⛽ Fuel to buy:</Text>
                <Text style={styles.detailValue}>{stop.buyLiters.toFixed(2)} L</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>💰 Price per liter:</Text>
                <Text style={styles.detailValue}>{stop.pricePerLiter.toFixed(3)} EUR/L</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>💳 Total cost:</Text>
                <Text style={styles.detailValueBold}>{stop.cost.toFixed(2)} EUR</Text>
              </View>

              {stop.reason && (
                <View style={styles.reasonBadge}>
                  <Text style={styles.reasonText}>
                    {stop.reason === 'cheaper_ahead' && '💡 Cheaper ahead'}
                    {stop.reason === 'final_stop' && '🎯 Final stop'}
                    {stop.reason === 'fill_tank' && '⛽ Fill tank'}
                    {stop.reason === 'fill_before_expensive' && '⚠️ Fill before expensive'}
                    {stop.reason === 'pass_through_expensive' && '🔄 Pass through'}
                    {stop.reason === 'single_refueling' && '🎯 Single refueling'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ccc',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  summaryBox: {
    backgroundColor: 'rgba(33, 150, 243, 0.2)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(33, 150, 243, 0.3)',
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64B5F6',
    marginBottom: 4,
  },
  stopCard: {
    backgroundColor: 'rgba(50, 50, 50, 0.6)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  stopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stopNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ff9800',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stopNumberText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  stopName: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  stopDetails: {
    marginTop: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#bbb',
  },
  detailValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  detailValueBold: {
    fontSize: 14,
    color: '#fff',
    fontWeight: 'bold',
  },
  reasonBadge: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  reasonText: {
    fontSize: 12,
    color: '#bbb',
    fontWeight: '500',
  },
});
