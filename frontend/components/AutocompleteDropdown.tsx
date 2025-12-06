import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { GeocodeResult } from '../types';

interface Props {
    suggestions: GeocodeResult[];
    onSelect: (suggestion: GeocodeResult) => void;
    isLoading: boolean;
}

export default function AutocompleteDropdown({ suggestions, onSelect, isLoading }: Props) {
    if (isLoading) {
        return (
            <View style={styles.dropdown}>
                <Text style={styles.loadingText}>Searching...</Text>
            </View>
        );
    }

    if (suggestions.length === 0) {
        return null;
    }

    return (
        <ScrollView style={styles.dropdown} keyboardShouldPersistTaps="handled">
            {suggestions.map((suggestion, index) => (
                <TouchableOpacity
                    key={index}
                    style={styles.suggestionItem}
                    onPress={() => onSelect(suggestion)}
                >
                    <Text style={styles.suggestionText} numberOfLines={2}>
                        {suggestion.display_name || `${suggestion.latitude}, ${suggestion.longitude}`}
                    </Text>
                </TouchableOpacity>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    dropdown: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderRadius: 12,
        marginTop: 4,
        maxHeight: 200,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 1000,
    },
    suggestionItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    suggestionText: {
        fontSize: 14,
        color: '#333',
    },
    loadingText: {
        padding: 12,
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
    },
});
