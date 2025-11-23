import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Step = any;

interface StepsListProps {
  steps: Step[];
}

export default function StepsList({ steps }: StepsListProps) {
  function formatStep(s: Step) {
    const m = s.maneuver || {};
    const type = m.type || '';
    const modifier = m.modifier ? ` ${m.modifier}` : '';
    const name = s.name ? ` onto ${s.name}` : '';
    return `${type}${modifier}${name}`.trim();
  }

  function getStepIcon(step: Step): string {
    const type = step.maneuver?.type || '';
    if (type.includes('arrive')) return '🏁';
    if (type.includes('depart')) return '🚗';
    if (type.includes('turn')) return '↪️';
    if (type === 'roundabout') return '🔄';
    if (type === 'merge') return '🔀';
    return '➡️';
  }

  if (steps.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No route steps available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {steps.map((step, idx) => (
        <View key={`step-${idx}`} style={styles.stepCard}>
          <View style={styles.stepHeader}>
            <Text style={styles.stepIcon}>{getStepIcon(step)}</Text>
            <View style={styles.stepContent}>
              <Text style={styles.stepNumber}>Step {idx + 1}</Text>
              <Text style={styles.stepInstruction}>{formatStep(step)}</Text>
              <View style={styles.stepMeta}>
                <Text style={styles.metaText}>
                  📏 {(step.distance / 1000).toFixed(2)} km
                </Text>
                <Text style={styles.metaSeparator}>•</Text>
                <Text style={styles.metaText}>
                  ⏱️ {Math.round(step.duration / 60)} min
                </Text>
              </View>
            </View>
          </View>
        </View>
      ))}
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
    color: '#ccc',
  },
  stepCard: {
    backgroundColor: 'rgba(50, 50, 50, 0.8)',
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
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  stepContent: {
    flex: 1,
  },
  stepNumber: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
    marginBottom: 4,
  },
  stepInstruction: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 8,
  },
  stepMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#bbb',
  },
  metaSeparator: {
    marginHorizontal: 8,
    color: '#666',
  },
});
