import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SearchHistoryList from '../components/SearchHistoryList';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { SearchHistoryItem } from '../types/searchHistory';

type SearchHistoryScreenNavigationProp = StackNavigationProp<RootStackParamList, 'SearchHistory'>;

/**
 * SearchHistoryScreen
 * Dedicated screen for viewing and managing search history
 */
export default function SearchHistoryScreen() {
    const navigation = useNavigation<SearchHistoryScreenNavigationProp>();

    const handleUseSearch = (item: SearchHistoryItem) => {
        // Navigate back to Home (Route Planner) with search data
        navigation.navigate('Home', {
            origin: item.origin,
            destination: item.destination,
            originCoords: item.originCoords,
            destinationCoords: item.destinationCoords,
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <SearchHistoryList onUseSearch={handleUseSearch} limit={20} />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        flex: 1,
    },
});
