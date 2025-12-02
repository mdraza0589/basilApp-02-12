import React, { useEffect, useState, useCallback } from 'react'; // Import useCallback
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@/services/_api';
import { useRouter, useFocusEffect } from 'expo-router'; // Import useFocusEffect
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import IndexChart from '@/components/dashboard/IndexChart';
import Chatbot from '../component/Chatbot';
import MarketMovers from '@/components/dashboard/marketMovers';
import DailyTrades from '@/components/dashboard/dailyTrades';
import MainHeader from '../component/Header';

// CHANGE THIS TO YOUR ACTUAL DOMAIN
const STORAGE_URL = "https://basilstar.com/storage/";

export default function DashboardScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>('');
  const [profileImage, setProfileImage] = useState<string | null>(null); // State for image

  // Load logged-in user from AsyncStorage
  const loadUser = async () => {
    try {
      const user = await AsyncStorage.getItem('user');
      if (user) {
        const parsedUser = JSON.parse(user);

        // 1. Set Name
        setUserName(parsedUser.name || parsedUser.username || 'User');

        // 2. Set Image
        // Check for 'avatar' (local save) or 'profile_image' (API response)
        const imagePath = parsedUser.avatar || parsedUser.profile_image;

        if (imagePath) {
          // If it's a local file (file://) or a full http URL, use it as is
          if (imagePath.startsWith('file') || imagePath.startsWith('http')) {
            setProfileImage(imagePath);
          } else {
            // If it's a relative path from Laravel, prepend the storage URL
            setProfileImage(`${STORAGE_URL}${imagePath}`);
          }
        }
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  // useFocusEffect runs every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadUser();
    }, [])
  );

  // Logout function
  const handleLogout = async () => {
    try {
      await api.post('/logout');
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');

      Alert.alert('Logged Out', 'You have been successfully logged out.');
      router.replace('/(auth)/AuthScreen');
    } catch (error: any) {
      console.error('Logout error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Logout failed');
    }
  };

  // Explore More Data
  const exploreItems = [
    {
      title: 'Daily Analysis',
      icon: 'analytics-outline',
      cardStyle: styles.cardDaily,
      textStyle: styles.titleDaily,
      iconSize: 45,
      onPress: () => router.push('/pages/fundamental/fundamental'),
    },
    {
      title: "Today's Outlooks",
      icon: 'calendar-outline',
      cardStyle: styles.cardOutlooks,
      textStyle: styles.titleOutlooks,
      iconSize: 45,
      onPress: () => router.push('/pages/todaysOutlook/todaysOutlook'),
    },
    {
      title: 'Learning',
      icon: 'school-outline',
      cardStyle: styles.cardLearning,
      textStyle: styles.titleLearning,
      iconSize: 24,
      onPress: () => router.push('/pages/learning/learning'),
    },
    {
      title: 'Upcoming Events',
      icon: 'calendar-number-outline',
      cardStyle: styles.cardEvents,
      textStyle: styles.titleEvents,
      iconSize: 24,
      onPress: () => router.push('/pages/upcomingEvents/upcomingEvents'),
    },
    {
      title: 'Calculator',
      icon: 'calculator-outline',
      cardStyle: styles.cardCalculator,
      textStyle: styles.titleCalculator,
      iconSize: 24,
      onPress: () => router.push('/pages/calculator/calculator'),
    },
  ];

  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 + (insets.bottom || 0) + 24 }}>
        {/* Header */}
        <MainHeader />

        {/* Welcome Section */}
        <View style={styles.welcomeBox}>
          <View>
            <Text style={styles.welcomeText}>Welcome Back</Text>
            <Text style={styles.welcomeName}>{userName || "User"}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/pages/profile/userProfile")}>
            <Image
              source={{
                uri: profileImage || "https://i.pravatar.cc/150?img=12"
              }}
              style={styles.profileImage}
            />
          </TouchableOpacity>
        </View>

        {/* Explore More Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore More</Text>
        </View>
        <View style={styles.cardGrid}>
          {exploreItems.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={[styles.exploreCard, item.cardStyle]}
              onPress={item.onPress}
            >
              <Text style={[styles.exploreCardText, item.textStyle]}>{item.title}</Text>
              <View style={styles.iconWrapper}>
                <Ionicons name={item.icon as any} size={item.iconSize} color="#123530" />
              </View>
            </TouchableOpacity>
          ))}
        </View>


        {/* Indices Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Indices</Text>
          <TouchableOpacity onPress={() => router.push('/pages/viewAllPages/allIndices')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        <IndexChart />

        {/* Market Movers */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Market Movers</Text>
          <TouchableOpacity onPress={() => router.push('/pages/viewAllPages/viewAllMarketMovers')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        <MarketMovers />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Daily Trades</Text>
          <TouchableOpacity onPress={() => router.push('/pages/todaysOutlook/todaysOutlook')}>
            <Text style={styles.viewAll}>View All</Text>
          </TouchableOpacity>
        </View>
        <DailyTrades />
      </ScrollView>
      {/* Chatbot (floating global assistant) */}
      <View style={{ position: 'absolute', bottom: 60, right: 10 }} >
        <Chatbot />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1, paddingHorizontal: 16,
    backgroundColor: '#fffbf5',
  },
  userName: { fontSize: 16, fontWeight: '600' },
  welcomeBox: { backgroundColor: '#fffbf5', borderRadius: 12, paddingVertical: 12, marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  welcomeText: { fontSize: 20, fontWeight: '600', color: '#123530' },
  welcomeName: { fontSize: 18, fontWeight: '400', color: '#5EC385' },
  profileImage: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ddd' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '500', color: '#123530' },
  viewAll: { fontSize: 14, color: '#5EC385' },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  exploreCard: { width: '47%', borderRadius: 12, padding: 16, marginBottom: 2, justifyContent: 'space-between', position: 'relative', borderColor: '#12353026', borderWidth: 1, minHeight: 90 },
  exploreCardText: { fontSize: 15, fontWeight: '500', color: '#123530' },
  iconWrapper: { position: 'absolute', bottom: 10, right: 10 },
  cardDaily: { backgroundColor: '#12353015' },
  cardOutlooks: { backgroundColor: '#12353015' },
  cardLearning: { backgroundColor: '#12353015', width: '30%' },
  cardEvents: { backgroundColor: '#12353015', width: '30%' },
  cardCalculator: { backgroundColor: '#12353015', width: '30%' },
  titleDaily: { color: '#123530', fontSize: 18, marginBottom: 75, fontWeight: '600' },
  titleOutlooks: { color: '#123530', fontSize: 18, marginBottom: 75, fontWeight: '600' },
  titleLearning: { color: '#123530', fontSize: 14, marginBottom: 40, fontWeight: '600' },
  titleEvents: { color: '#123530', fontSize: 14, marginBottom: 40, fontWeight: '600' },
  titleCalculator: { color: '#123530', fontSize: 14, marginBottom: 40, fontWeight: '600' },
  aiButton: { position: 'absolute', bottom: 20, right: 20, zIndex: 10 },
  aiInner: { flexDirection: 'column', alignItems: 'center', gap: 0, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#ffffffff', borderRadius: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 },
  aiButtonTitle: { fontSize: 10, fontFamily: 'Bree', fontWeight: '600', color: '#123530', textTransform: 'lowercase' },
  aiIconContainer: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});