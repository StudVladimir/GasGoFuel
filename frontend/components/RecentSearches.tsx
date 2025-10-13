import React from "react";
import { View, Text, StyleSheet } from "react-native";

export default function RecentSearches() {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Recent Searches</Text>
      <Text style={styles.emptyText}>No recent searches yet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
  },
  title: { fontWeight: "600", marginBottom: 8 },
  emptyText: { color: "#666", fontStyle: "italic" },
});