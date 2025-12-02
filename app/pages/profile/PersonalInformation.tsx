import React, { useEffect, useState } from "react";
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


const PersonalInformation = () => {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [matchedProfile, setMatchedProfile] = useState<any>(null);
  const [editableField, setEditableField] = useState<"name" | "phone" | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileId, setProfileId] = useState<number | null>(null);

  const STORAGE_URL = "https://basilstar.com/public/";



  useEffect(() => {
    loadUserData();
    console.log("IMAGE URL =", `${STORAGE_URL}${matchedProfile?.profile_image}`);
  }, []);


  const loadUserData = async () => {
    try {
      const storedUser = await AsyncStorage.getItem("user");
      console.log("storedUser = ", storedUser);

      if (!storedUser) return;

      const parsedUser = JSON.parse(storedUser);
      const id = parsedUser.id;

      setProfileId(id);

      // Set Name, Email, Phone from stored user
      setName(parsedUser.name || "User");
      setEmail(parsedUser.email || "Not Available");
      setPhone(parsedUser.phone || "");

      // GET PROFILES FROM API
      const profileResponse = await getProfiles();
      const profileList = profileResponse?.profiles || profileResponse?.data || profileResponse;

      const matchedProfileById = profileList.find((p: any) => p.user_id === id) || null;

      setMatchedProfile(matchedProfileById);

      // Set image from API if exists, else fallback to local
      if (matchedProfileById?.profile_image) {
        setProfileImage(`${STORAGE_URL}${matchedProfileById.profile_image}`);
      } else {
        setProfileImage(parsedUser.avatar || "https://i.pravatar.cc/150?img=12");
      }

      console.log("Matched Profile =", matchedProfileById);

    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profileId) {
      Alert.alert("Error", "User ID not found.");
      return;
    }

    setLoading(true);

    try {
      const existingProfile = await getProfileById(profileId);
      let payload: any;

      // 📌 If user picked a new image
      if (profileImage && profileImage.startsWith("file://")) {
        const formData = new FormData();
        formData.append("username", name);
        formData.append("phone", phone);
        formData.append("email", email);

        const filename = profileImage.split("/").pop();
        const match = /\.(\w+)$/.exec(filename || "");
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        formData.append("profile_image", {
          uri: Platform.OS === "android" ? profileImage : profileImage.replace("file://", ""),
          name: filename || "profile.jpg",
          type,
        } as any);

        payload = formData;

      } else {
        // 📌 If no new image, keep existing
        payload = {
          username: name,
          phone,
          email,
          profile_image: profileImage,
        };
      }

      // 📌 Update or create
      if (existingProfile) {
        await updateProfile(profileId, payload);
      } else {
        const newProfile = await createProfile(payload);
        setProfileId(newProfile.profile.id);
      }

      // 📌 Refresh latest profile from API
      const updatedProfile = await getProfileById(profileId);

      if (updatedProfile?.profile_image) {
        setProfileImage(`${STORAGE_URL}${updatedProfile.profile_image}`);
      }

      await AsyncStorage.setItem(
        "user",
        JSON.stringify({
          id: profileId,
          name,
          email,
          phone,
          avatar: updatedProfile?.profile_image,
        })
      );

      Alert.alert("Success", "Profile updated successfully!");

      // 🔥 Re-fetch everything to update UI immediately
      await loadUserData();

      setEditableField(null);

    } catch (error: any) {
      console.error("Save Error:", error.response?.data || error.message);
      Alert.alert("Error", error.response?.data?.message || "Failed to update profile");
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



  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#1A3D2E" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 20 }}>
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#2c2c2c" />
            </TouchableOpacity>
            <Text style={styles.heading}>Personal Information</Text>
            <View />
          </View>

          {/* Profile Image */}
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri: matchedProfile?.profile_image
                  ? `${STORAGE_URL}${matchedProfile.profile_image}`
                  : "https://i.pravatar.cc/150?img=7",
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
              <TextInput style={styles.input} value={name} onChangeText={setName} editable={editableField === "name"} />
              <TouchableOpacity onPress={() => setEditableField("name")}>
                <Ionicons name="pencil" size={18} color="#1A3D2E" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <View style={[styles.inputBox, { backgroundColor: "#eee" }]}>
              <TextInput style={[styles.input, { color: "#777" }]} value={email} editable={false} />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.inputBox}>
              <TextInput
                style={styles.input}
                value={phone}
                keyboardType="phone-pad"
                editable={editableField === "phone"}
                onChangeText={setPhone}
              />
              <TouchableOpacity onPress={() => setEditableField("phone")}>
                <Ionicons name="pencil" size={18} color="#1A3D2E" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default PersonalInformation;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFDF8" },
  scrollContent: { padding: 24 },
  loader: { flex: 1, justifyContent: "center", alignItems: "center" },
  heading: { fontSize: 20, fontWeight: "700", color: "#1A3D2E" },
  imageContainer: { alignItems: "center", marginBottom: 20 },
  profileImage: { width: 100, height: 100, borderRadius: 50 },
  editProfileBtn: { backgroundColor: "#1A3D2E", padding: 10, borderRadius: 20, marginTop: 8 },
  inputContainer: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: "500", marginBottom: 4 },
  inputBox: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  input: { flex: 1, fontSize: 14 },
  saveButton: {
    backgroundColor: "#1A3D2E",
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 15,
  },
  saveText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});
