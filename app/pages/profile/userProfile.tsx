import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome,
  Entypo,
} from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { logoutUser } from "@/services/_authService";
import { getProfiles } from "@/services/_api";


interface Profile {
  id?: number;
  user_id: number;
  profile_image?: string;
  username?: string;
  email?: string;
  phone?: string;
}


export default function UserProfile() {
  const router = useRouter();

  const [user, setUser] = useState({
    name: "",
    email: "",
    profile_image: "",
  });

  const [loading, setLoading] = useState(true);
  const STORAGE_URL = "https://basilstar.com/public/";

  const loadUser = async () => {
    try {
      const userData = await AsyncStorage.getItem("user");
      const token = await AsyncStorage.getItem("token");

      if (!userData || !token) return;

      const parsedUser = JSON.parse(userData);
      const userId = parsedUser.id;

      let updatedUser = {
        name: parsedUser.name,
        email: parsedUser.email,
        profile_image: "https://cdn.pixabay.com/photo/2017/07/18/23/23/user-2517430_1280.png",
      };

      const profileResponse = await getProfiles();
      const profileList = Array.isArray(profileResponse?.data)
        ? profileResponse.data
        : Array.isArray(profileResponse)
          ? profileResponse
          : [];

      const matchedProfile = profileList.find((p: Profile) => p.user_id === userId);

      if (matchedProfile?.profile_image) {
        updatedUser.profile_image = `${STORAGE_URL}${matchedProfile.profile_image}`;
      } else {
        updatedUser.profile_image = "https://cdn.pixabay.com/photo/2017/07/18/23/23/user-2517430_1280.png";
      }

      setUser(updatedUser);

    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadUser();
  }, []);

  const handleLogout = async () => {
    try {
      await logoutUser(true);
      await AsyncStorage.multiRemove(["token", "user"]);
      router.replace("/(auth)/AuthScreen");
    } catch (error) {
      console.error("Logout error:", error);
      Alert.alert("Error", "Failed to logout. Please try again.");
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


  if (loading) {
    return (
      <SafeAreaView style={styles.loader}>
        <ActivityIndicator size="large" color="#123530" />
      </SafeAreaView>
    );
  }



  return (
    <SafeAreaView style={styles.container}>
      <View>

        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <Image
              source={{
                uri:
                  user.profile_image ||
                  "https://cdn.pixabay.com/photo/2017/07/18/23/23/user-2517430_1280.png",
              }}
              style={styles.avatar}
            />

            <Text style={styles.name}>{user.name}</Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={28} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          <TouchableOpacity
            style={styles.optionRow}
            onPress={() => router.push("/pages/profile/PersonalInformation")}
          >
            <Ionicons name="folder-outline" size={20} color="#123530" />
            <Text style={styles.optionText}>Personal Information</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.optionRow}
            onPress={() => router.push("/pages/profile/settingsScreen")}
          >
            <Ionicons name="settings-outline" size={20} color="#123530" />
            <Text style={styles.optionText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionRow, { marginTop: 8 }]}
            onPress={confirmLogout}
          >
            <MaterialCommunityIcons name="logout" size={20} color="#d9534f" />
            <Text style={[styles.optionText, { color: "#d9534f" }]}>
              Logout
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFDF7",
    paddingHorizontal: 24,
    justifyContent: "space-between",
    paddingVertical: 40,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    alignItems: "flex-start",
    marginBottom: 30,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginBottom: 8,
  },
  name: {
    fontSize: 22,
    fontWeight: "600",
    color: "#5EC385",
  },
  closeBtn: {
    position: "absolute",
    top: 8,
    right: 0,
  },
  optionsContainer: {
    marginTop: 20,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
  },
  optionText: {
    marginLeft: 12,
    fontSize: 16,
    color: "#123530",
    fontWeight: "500",
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    marginTop: 20,
    marginBottom: 20,
  },
  socialRow: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
  },
});



