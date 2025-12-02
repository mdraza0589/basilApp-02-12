import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUserAccount } from '@/services/_api';

type SettingOption = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  onPress: () => void;
  iconColor?: string;
  textColor?: string;
};

const SettingsScreen = () => {
  const router = useRouter();
  const appVersion = '25.0.1';

  // State for Delete Account Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Delete Account Logic
  const handleDeleteAccount = async () => {
    if (!password) {
      Alert.alert('Error', 'Please enter your password to confirm.');
      return;
    }

    setLoading(true);
    try {
      await deleteUserAccount(password);
      
      // Clear data and redirect
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      
      setModalVisible(false);
      Alert.alert('Account Deleted', 'Your account has been permanently deleted.');
      router.replace('/(auth)/AuthScreen');
      
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.message || 'Failed to delete account.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const settingsOptions: SettingOption[] = [
    {
      icon: 'key-outline',
      title: 'Change password',
      onPress: () => router.push('/pages/profile/changePasswordScreen'),
      iconColor: '#123530',
    },
    {
      icon: 'document-text-outline',
      title: 'Terms and condition',
      onPress: () => Linking.openURL('https://basilstar.com/terms'),
      iconColor: '#123530',
    },
    {
      icon: 'shield-checkmark-outline',
      title: 'Privacy policy',
      onPress: () => Linking.openURL('https://basilstar.com/privacy'),
      iconColor: '#123530',
    },
    {
      icon: 'trash-outline',
      title: 'Delete my Account',
      onPress: () => {
        // Open the Password Confirmation Modal
        setModalVisible(true);
      },
      iconColor: '#D9534F',
      textColor: '#D9534F',
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFBF5' }}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#1A3D2E" />
            </TouchableOpacity>
            <Text style={styles.headerText}>Settings</Text>
          </View>

          {/* Settings List */}
          <View style={styles.listContainer}>
            {settingsOptions.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.item}
                onPress={item.onPress}
              >
                <View style={styles.itemLeft}>
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={item.iconColor || '#123530'}
                    style={{ marginRight: 10 }}
                  />
                  <Text
                    style={[
                      styles.itemText,
                      { color: item.textColor || '#123530' },
                    ]}
                  >
                    {item.title}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* App Version */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>version {appVersion}</Text>
        </View>
      </ScrollView>

      {/* Delete Account Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Delete Account</Text>
            <Text style={styles.modalDescription}>
              This action cannot be undone. Please enter your password to confirm deletion.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  setPassword('');
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.deleteButton]}
                onPress={handleDeleteAccount}
                disabled={loading}
              >
                 {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                 ) : (
                    <Text style={styles.deleteButtonText}>Delete</Text>
                 )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SettingsScreen;

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#123530',
    marginLeft: 14,
  },
  listContainer: {
    marginTop: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderColor: '#EAEAEA',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#123530',
  },
  versionContainer: {
    alignItems: 'center',
    marginTop: 50,
    borderTopWidth: 1,
    borderTopColor: '#EAEAEA',
    paddingTop: 14,
  },
  versionText: {
    color: '#999',
    fontSize: 13,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#D9534F',
    marginBottom: 10,
  },
  modalDescription: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 20,
    color: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  deleteButton: {
    backgroundColor: '#D9534F',
  },
  cancelButtonText: {
    color: '#333',
    fontWeight: '600',
  },
  deleteButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});