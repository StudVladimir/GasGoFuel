import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function AppHeader() {
    const navigation = useNavigation<any>();
    const { user, isAuthenticated, logout } = useAuth();

    const handleLogout = async () => {
        await logout();
    };

    return (
        <SafeAreaView edges={['top']} style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.navigate('Home')}>
                    <Text style={styles.logo}>⛽ Go Gas Fuel</Text>
                </TouchableOpacity>

                <View style={styles.rightSection}>
                    {isAuthenticated && user ? (
                        <View style={styles.userMenu}>
                            <TouchableOpacity
                                style={styles.profileButton}
                                onPress={() => navigation.navigate('Profile')}
                            >
                                <Ionicons name="person-circle-outline" size={24} color="#fff" />
                                <Text style={styles.userName}>{user.name}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.historyButton}
                                onPress={() => navigation.navigate('SearchHistory')}
                            >
                                <Ionicons name="time-outline" size={24} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.logoutButton}
                                onPress={handleLogout}
                            >
                                <Ionicons name="log-out-outline" size={20} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity
                            style={styles.signInButton}
                            onPress={() => navigation.navigate('Authentication')}
                        >
                            <Ionicons name="person-outline" size={18} color="#fff" />
                            <Text style={styles.signInText}>Sign In</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        backgroundColor: 'rgba(30, 30, 30, 0.95)',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: 'rgba(30, 30, 30, 0.95)',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    },
    logo: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userMenu: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    profileButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
    },
    userName: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
    logoutButton: {
        padding: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
    },
    historyButton: {
        padding: 8,
        backgroundColor: 'rgba(255, 107, 53, 0.2)',
        borderRadius: 20,
    },
    signInButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: '#FF6B35',
        borderRadius: 20,
    },
    signInText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
});
