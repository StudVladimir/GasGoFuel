import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

type Step = any;

export default function StepsList({ steps, onStepPress }: { steps: Step[]; onStepPress?: (s: Step) => void }) {
  function formatStep(s: Step) {
    const m = s.maneuver || {};
    const type = m.type || '';
    const modifier = m.modifier ? ` ${m.modifier}` : '';
    const name = s.name ? ` onto ${s.name}` : '';
    return `${type}${modifier}${name}`.trim();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Steps</Text>
      <ScrollView>
        {steps.length === 0 ? (
          <Text style={styles.empty}>No steps available</Text>
        ) : (
          steps.map((s, i) => (
            <TouchableOpacity
              key={`${s.legIndex}-${s.stepIndex}-${i}`}
              style={styles.step}
              onPress={() => onStepPress && onStepPress(s)}
            >
              <Text style={styles.instruction}>{`${i + 1}. ${formatStep(s)}`}</Text>
              <Text style={styles.meta}>{`${Math.round(s.distance)} m · ${Math.round(s.duration)} s`}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 8, height: 200 },
  heading: { fontWeight: 'bold', marginBottom: 6 },
  empty: { color: '#666' },
  step: { paddingVertical: 6, borderBottomColor: '#eee', borderBottomWidth: 1 },
  instruction: { fontSize: 14 },
  meta: { color: '#666', fontSize: 12 },
});
