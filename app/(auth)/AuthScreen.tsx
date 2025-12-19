// app/(auth)/AuthScreen.tsx

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Dimensions,
} from "react-native";
import { BackHandler } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import Theme from "../../constants/theme";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { loginUser, registerUser } from "../../services/_authService";

const { height: screenHeight } = Dimensions.get('window');

export default function AuthScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Validate email format
  const validateEmailFormat = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Handle phone number input - restrict to 10 digits
  const handlePhoneChange = (text: string) => {
    // Remove non-digit characters
    const numericText = text.replace(/\D/g, '');

    // Limit to 10 digits
    if (numericText.length <= 10) {
      setPhone(numericText);

      // Clear error if format is correct
      if (errors.phone && /^\d{10}$/.test(numericText)) {
        const newErrors = { ...errors };
        delete newErrors.phone;
        setErrors(newErrors);
      }
    }
  };

  const validateLogin = () => {
    const newErrors: { [key: string]: string } = {};
    if (!email.trim()) newErrors.email = "*required";
    else if (!validateEmailFormat(email)) newErrors.email = "*invalid email format (must contain @)";
    if (!password) newErrors.password = "*required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateRegister = () => {
    const newErrors: { [key: string]: string } = {};
    if (!name.trim()) newErrors.name = "*required";
    if (!email.trim()) newErrors.email = "*required";
    else if (!validateEmailFormat(email)) newErrors.email = "*invalid email format (must contain @)";

    if (!phone.trim()) newErrors.phone = "*required";
    else if (!/^\d{10}$/.test(phone)) newErrors.phone = "*must be 10 digits";

    if (!password) newErrors.password = "*required";
    else if (password.length < 8) newErrors.password = "*min 8 chars";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateLogin()) return;
    try {
      const data = await loginUser({ email, password });
      await AsyncStorage.setItem("token", data.token);
      await AsyncStorage.setItem("user", JSON.stringify(data.user));
      Alert.alert("Success", "Logged in successfully!");
      router.replace("/(tabs)/news");
    } catch (error: any) {
      console.error("Login error:", error);
      let message = "An error occurred. Please try again.";
      if (error.response?.status === 422) {
        message = error.response.data.message || "Validation failed.";
      } else if (error.message === "Network Error") {
        message = "Network Error: Unable to connect to server.";
      } else if (error.response) {
        message = error.response.data?.message || "Server error.";
      }
      Alert.alert("Login Failed", `Check email and password. \n${message}`);
    }
  };


  
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (activeTab === "login" || activeTab === "register") {
          BackHandler.exitApp();
          return true;
        }
        return false;
      }
    );

    return () => backHandler.remove();
  }, [activeTab]);

  const handleRegister = async () => {
    if (!validateRegister()) return;
    try {
      const data = await registerUser({
        name,
        email,
        phone,
        password,
      });

      await AsyncStorage.setItem("token", data.token);
      await AsyncStorage.setItem("user", JSON.stringify(data.user));
      Alert.alert("Success", "Registered successfully!");
      router.replace("/(tabs)/news");
    } catch (error: any) {
      console.error("Register error:", error);
      let message = "An error occurred. Please try again.";
      if (error.response?.status === 422) {
        message =
          error.response.data.message ||
          "Validation failed. Check name and password.";
      } else if (error.message === "Network Error") {
        message = "Network Error: Unable to connect to server.";
      } else if (error.response) {
        message = error.response.data?.message || "Server error.";
      }
      Alert.alert("Register Failed", message);
    }
  };

  const renderError = (field: string) =>
    errors[field] ? (
      <Text style={styles.errorText}>{errors[field]}</Text>
    ) : null;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.headerContainer}>
          <Text style={styles.getStarted}>Basilstar</Text>
          <Text style={styles.appName}>Get Started now</Text>
          <Text style={styles.subText}>
            Create an account or log in to explore about our app
          </Text>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "login" && styles.activeTab]}
            onPress={() => {
              setActiveTab("login");
              setErrors({});
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "login" && styles.activeTabText,
              ]}
            >
              Login
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === "register" && styles.activeTab]}
            onPress={() => {
              setActiveTab("register");
              setErrors({});
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === "register" && styles.activeTabText,
              ]}
            >
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formContainer}>
          {activeTab === "register" && (
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Name</Text>
                {renderError("name")}
              </View>
              <TextInput
                style={[styles.input, errors.name && { borderColor: "red" }]}
                placeholder="Enter your name"
                placeholderTextColor={Theme.Colors.light.icon}
                value={name}
                onChangeText={setName}
              />
            </View>
          )}

          {/* EMAIL */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Email</Text>
              {renderError("email")}
            </View>
            <TextInput
              style={[styles.input, errors.email && { borderColor: "red" }]}
              placeholder="Enter your email"
              placeholderTextColor={Theme.Colors.light.icon}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          {/* PHONE (REGISTER ONLY) */}
          {activeTab === "register" && (
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Phone</Text>
                {renderError("phone")}
              </View>
              <View style={[styles.inputContainer, errors.phone && { borderColor: "red" }]}>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Enter 10-digit phone number"
                  placeholderTextColor={Theme.Colors.light.icon}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={handlePhoneChange}
                  maxLength={10}
                />
                {phone.length > 0 && (
                  <Text style={styles.charCount}>
                    {phone.length}/10
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* PASSWORD with show/hide toggle */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              {renderError("password")}
            </View>
            <View style={[styles.passwordContainer, errors.password && { borderColor: "red" }]}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Enter your password"
                placeholderTextColor={Theme.Colors.light.icon}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={Theme.Colors.light.icon}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={activeTab === "login" ? handleLogin : handleRegister}
          >
            <Text style={styles.buttonText}>
              {activeTab === "login" ? "Login" : "Register"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.Colors.light.background,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    minHeight: screenHeight * 0.8, // Ensures enough space for scrolling
  },
  headerContainer: {
    marginTop: 30,
    marginBottom: 20,
    alignItems: "center"
  },
  getStarted: {
    fontSize: 24,
    fontWeight: "600",
    color: Theme.Colors.light.tint,
    marginBottom: 8,
  },
  appName: {
    fontSize: 32,
    fontWeight: "bold",
    color: Theme.Colors.light.text,
    marginBottom: 12,
  },
  subText: {
    fontSize: 12,
    color: "#12353084",
    textAlign: "center",
    width: "70%",
  },
  tabContainer: {
    flexDirection: "row",
    marginBottom: 30,
    borderRadius: 15,
    backgroundColor: "#F5F6F9",
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 10,
  },
  activeTab: { backgroundColor: Theme.Colors.light.tint },
  tabText: {
    fontSize: Theme.Typography.subHeading.fontSize,
    color: Theme.Colors.light.text,
    fontWeight: Theme.FontWeights.semiBold,
  },
  activeTabText: { color: Theme.Colors.light.background },

  formContainer: {},
  inputGroup: { marginBottom: 15 },
  label: {
    fontSize: Theme.Typography.paragraph.fontSize,
    color: Theme.Colors.light.text,
    marginBottom: 5,
    fontWeight: Theme.FontWeights.semiBold,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  input: {
    backgroundColor: "#E4E5E73D",
    color: Theme.Colors.light.text,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    borderColor: "#00000030",
    borderWidth: 1,
  },
  // Phone input container with character count
  inputContainer: {
    backgroundColor: "#E4E5E73D",
    borderRadius: 10,
    borderColor: "#00000030",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },
  phoneInput: {
    flex: 1,
    color: Theme.Colors.light.text,
    paddingVertical: 12,
  },
  charCount: {
    fontSize: 12,
    color: Theme.Colors.light.icon,
    marginLeft: 8,
  },
  // Password container with eye icon
  passwordContainer: {
    backgroundColor: "#E4E5E73D",
    borderRadius: 10,
    borderColor: "#00000030",
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
  },
  passwordInput: {
    flex: 1,
    color: Theme.Colors.light.text,
    paddingVertical: 12,
  },
  eyeIcon: {
    padding: 4,
  },
  extraOptions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  checkboxContainer: { flexDirection: "row", alignItems: "center" },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: Theme.Colors.light.text,
    borderRadius: 4,
    marginRight: 8,
  },
  checkboxChecked: { backgroundColor: Theme.Colors.light.tint },
  rememberMe: { fontSize: 14, color: Theme.Colors.light.text },

  button: {
    backgroundColor: Theme.Colors.light.tint,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: {
    color: Theme.Colors.light.background,
    fontSize: Theme.Typography.subHeading.fontSize,
    fontWeight: Theme.FontWeights.bold,
  },

  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  line: { flex: 1, height: 1, backgroundColor: "#E4E5E73D" },
  orText: { marginHorizontal: 10, color: Theme.Colors.light.text },

  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#00000030",
    backgroundColor: "#E4E5E73D",
    paddingVertical: 12,
    borderRadius: 10,
  },
  googleText: { color: "#1A1C1E", fontWeight: "600", fontSize: 16 },

  errorText: { color: "red", fontSize: 12 },
});

