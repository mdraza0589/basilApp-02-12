// app/component/Header.tsx
import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/services/_api';

const MainHeader = () => {
    const router = useRouter();
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        try {
            setLoggingOut(true);

            await api.post('/logout');

            await AsyncStorage.multiRemove(['token', 'user']);
            router.replace('/(auth)/AuthScreen');
        } catch (error: any) {
            console.error('Logout error:', error);
            Alert.alert('Error', error?.response?.data?.message || 'Logout failed');
        } finally {
            setLoggingOut(false);
        }
    };

    const confirmLogout = () => {
        Alert.alert(
            "Confirm Logout",
            "Are you sure you want to logout?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Logout",
                    style: "destructive",
                    onPress: handleLogout,
                },
            ]
        );
    };




    return (
        <View style={styles.headerContainer}>
            <TouchableOpacity onPress={() => router.push('/(tabs)')}>
                <MaterialCommunityIcons name="view-dashboard" size={28} color="#123530" />
            </TouchableOpacity>

            <View style={styles.rightSection}>

                <TouchableOpacity onPress={confirmLogout} disabled={loggingOut}>
                    {loggingOut ? (
                        <ActivityIndicator size="small" />
                    ) : (
                        <Ionicons name="log-out-outline" size={26} color="#123530" />
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 8,
        backgroundColor: '#fffbf5',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});

export default MainHeader;
