import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Entypo from "@expo/vector-icons/Entypo";
import * as ImagePicker from "expo-image-picker";
import { createProfile, updateProfile, getProfileById, getProfiles } from "../../../services/_api";
import { SafeAreaView } from "react-native-safe-area-context";

interface Profile {
  id?: number;
  user_id: number;
  profile_image?: string;
  phone?: string;
  email?: string;
  username?: string;
}

const PersonalInformation = () => {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [matchedProfile, setMatchedProfile] = useState<Profile | null>(null);
  const [editableField, setEditableField] = useState<"name" | "phone" | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<number | null>(null);

  // Add refs for TextInputs
  const nameInputRef = useRef<TextInput>(null);
  const phoneInputRef = useRef<TextInput>(null);

  const STORAGE_URL = "https://basilstar.com/public/";

  useEffect(() => {
    loadUserData();
  }, []);

  // Focus input when editableField changes
  useEffect(() => {
    if (editableField === "name" && nameInputRef.current) {
      nameInputRef.current.focus();
    } else if (editableField === "phone" && phoneInputRef.current) {
      phoneInputRef.current.focus();
    }
  }, [editableField]);

  // --- FIXED LOGIC: Auto-create profile if missing ---
  const loadUserData = async () => {
    try {
      const storedUser = await AsyncStorage.getItem("user");
      const token = await AsyncStorage.getItem("token");

      if (!storedUser || !token) return;

      const parsedUser = JSON.parse(storedUser);

      setName(parsedUser.name || "");
      setEmail(parsedUser.email || "");
      setPhone(parsedUser.phone || "");

      const profileResponse = await getProfiles();

      const profileList = Array.isArray(profileResponse?.data)
        ? profileResponse.data
        : Array.isArray(profileResponse)
          ? profileResponse
          : [];

      let matched: Profile | null = profileList.find(
        (p: Profile) => p.user_id === parsedUser.id
      ) || null;


      // Auto create profile if missing
      if (!matched) {
        console.warn("⚠ No profile found — creating new one...");

        const newProfile = await createProfile({
          username: parsedUser.name,
          phone: parsedUser.phone,
          email: parsedUser.email,
        });

        matched = newProfile?.profile || null;
      }

      setMatchedProfile(matched);
      setProfileId(matched?.id ?? null);

      setProfileImage(
        matched?.profile_image
          ? `${STORAGE_URL}${matched.profile_image}`
          : "https://cdn.pixabay.com/photo/2017/07/18/23/23/user-2517430_1280.png"
      );

    } catch (error) {
      console.error("Error loading user:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- SAVE PROFILE (NO UI CHANGE) ---
  // --- SAVE PROFILE (NO UI CHANGE) ---
  const handleSave = async () => {
    if (!profileId) {
      Alert.alert("Error", "User ID not found.");
      return;
    }

    setLoading(true);

    try {
      const existingProfile = await getProfileById(profileId);
      let payload: any;
      let response: any;

      if (profileImage && profileImage.startsWith("file://")) {
        const formData = new FormData();
        formData.append("username", name);
        formData.append("phone", phone);
        formData.append("email", email);

        const filename = profileImage.split("/").pop();
        const type = filename?.split(".").pop();

        formData.append("profile_image", {
          uri: Platform.OS === "android" ? profileImage : profileImage.replace("file://", ""),
          name: filename || "profile.jpg",
          type: `image/${type}`,
        } as any);

        payload = formData;
      } else {
        payload = { username: name, phone, email };
      }

      if (existingProfile) {
        response = await updateProfile(profileId, payload);
      } else {
        response = await createProfile(payload);
      }

      // Save updated info locally
      const storedUser = await AsyncStorage.getItem("user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);

        // Get the updated profile image from the API response
        const updatedProfileData = response?.data || response?.profile || response;
        const updatedProfileImage = updatedProfileData?.profile_image;

        await AsyncStorage.setItem(
          "user",
          JSON.stringify({
            ...parsed,
            name,
            phone,
            email,
            // Use the updated profile image from API response
            avatar: updatedProfileImage || matchedProfile?.profile_image,
          })
        );
      }

      // Update UI instantly
      setName(name);
      setPhone(phone);
      setEmail(email);

      Alert.alert("Success", "Profile updated successfully!");

      // Reload data from server
      await loadUserData();

      setEditableField(null);

    } catch (error: any) {
      console.error("Save Error:", error.response?.data || error.message);
      Alert.alert("Error", "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Denied", "Camera roll permission is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  // Handle pencil icon press
  const handlePencilPress = (field: "name" | "phone") => {
    setEditableField(field);
  };

  // Handle input blur
  const handleInputBlur = () => {
    setEditableField(null);
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1A3D2E" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#2c2c2c" />
            </TouchableOpacity>
            <Text style={styles.heading}>Personal Information</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Profile Image */}
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri:
                  profileImage ||
                  (matchedProfile?.profile_image
                    ? `${STORAGE_URL}${matchedProfile.profile_image}`
                    : "https://i.pravatar.cc/150?img=7"),
              }}
              style={styles.profileImage}
            />

            <TouchableOpacity style={styles.editProfileBtn} onPress={pickImage}>
              <Entypo name="camera" size={24} color="white" />
            </TouchableOpacity>
          </View>

          {/* Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Name</Text>
            <View style={styles.inputBox}>
              <TextInput
                ref={nameInputRef}
                style={styles.input}
                value={name}
                onChangeText={setName}
                editable={true}
                onBlur={handleInputBlur}
                placeholder="Enter your name"
                placeholderTextColor="#999"
              />
              <TouchableOpacity
                onPress={() => handlePencilPress("name")}
                style={styles.pencilButton}
              >
                <Ionicons name="pencil" size={18} color="#1A3D2E" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <View style={[styles.inputBox, { backgroundColor: "#eee" }]}>
              <TextInput
                style={[styles.input, { color: "#777" }]}
                value={email}
                editable={false}
                placeholder="Email (cannot be changed)"
                placeholderTextColor="#999"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.inputBox}>
              <TextInput
                ref={phoneInputRef}
                style={styles.input}
                value={phone}
                keyboardType="phone-pad"
                editable={true}
                onChangeText={setPhone}
                onBlur={handleInputBlur}
                placeholder="Enter phone number"
                placeholderTextColor="#999"
              />
              <TouchableOpacity
                onPress={() => handlePencilPress("phone")}
                style={styles.pencilButton}
              >
                <Ionicons name="pencil" size={18} color="#1A3D2E" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.saveText}>
              {loading ? "Saving..." : "Save"}
            </Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default PersonalInformation;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF8"
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20
  },
  backButton: {
    padding: 4,
  },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1A3D2E",
    flex: 1,
    textAlign: "center",
  },
  headerSpacer: {
    width: 32, // Same width as back button for balance
  },
  imageContainer: {
    alignItems: "center",
    marginBottom: 30
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: "#1A3D2E"
  },
  editProfileBtn: {
    backgroundColor: "#1A3D2E",
    padding: 10,
    borderRadius: 20,
    marginTop: -20,
    marginLeft: 60,
    borderWidth: 2,
    borderColor: "#FFFDF8"
  },
  inputContainer: {
    marginBottom: 20
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    color: "#1A3D2E"
  },
  inputBox: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  pencilButton: {
    padding: 6,
    marginLeft: 8,
  },
  saveButton: {
    backgroundColor: "#1A3D2E",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  saveText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16
  },
});


