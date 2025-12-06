import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { globalStyles } from "../styles/global";
import { useAuth } from "../contexts/AuthContext";
import { RootStackParamList } from "../types";

type AuthNav = StackNavigationProp<RootStackParamList, "Authentication">;

const AuthScreen = () => {
  const navigation = useNavigation<AuthNav>();
  const { login, signup, isLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  // Clear form state when modal is dismissed or unmounted
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        // Cleanup when screen loses focus (dismissed)
        setFormData({ name: "", email: "", password: "" });
      };
    }, [])
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setFormData({ name: "", email: "", password: "" });
    };
  }, []);

  const handleSubmit = async () => {
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await signup(formData.name, formData.email, formData.password);
      }

      // Clear form state
      setFormData({ name: "", email: "", password: "" });

      // Go back to close modal
      navigation.goBack();
    } catch (error: any) {
      Alert.alert("Authentication Error", error.message);
    }
  };

  return (
    <View style={globalStyles.container}>
      <Text style={globalStyles.title}>Go Gas Fuel</Text>
      <Text style={globalStyles.subtitle}>Plan your perfect car trip</Text>

      {/* Toggle */}
      <View style={globalStyles.toggleContainer}>
        <TouchableOpacity
          style={[
            globalStyles.toggleButton,
            isLogin && globalStyles.activeToggle,
          ]}
          onPress={() => setIsLogin(true)}
        >
          <Text
            style={[
              globalStyles.toggleText,
              isLogin && globalStyles.activeText,
            ]}
          >
            Login
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            globalStyles.toggleButton,
            !isLogin && globalStyles.activeToggle,
          ]}
          onPress={() => setIsLogin(false)}
        >
          <Text
            style={[
              globalStyles.toggleText,
              !isLogin && globalStyles.activeText,
            ]}
          >
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>

      {/* Inputs */}
      {!isLogin && (
        <TextInput
          style={globalStyles.input}
          placeholder="Enter your name"
          value={formData.name}
          onChangeText={(text) => handleChange("name", text)}
        />
      )}
      <TextInput
        style={globalStyles.input}
        placeholder="Enter your email"
        value={formData.email}
        onChangeText={(text) => handleChange("email", text)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <TextInput
        style={globalStyles.input}
        placeholder={isLogin ? "Enter your password" : "Create a password"}
        secureTextEntry
        value={formData.password}
        onChangeText={(text) => handleChange("password", text)}
      />

      {/* Buttons */}
      <TouchableOpacity style={globalStyles.mainButton} onPress={handleSubmit} disabled={isLoading}>
        <Text style={globalStyles.mainButtonText}>
          {isLoading ? "Processing..." : isLogin ? "Login" : "Sign Up"}
        </Text>
      </TouchableOpacity>

      <View style={globalStyles.dividerContainer}>
        <View style={globalStyles.line} />
        <Text style={globalStyles.or}>or</Text>
        <View style={globalStyles.line} />
      </View>

      {/* <TouchableOpacity style={globalStyles.googleButton}>
        <Text style={globalStyles.googleText}>🌐 Continue with Google</Text>
      </TouchableOpacity> */}

      <TouchableOpacity onPress={() => {
        setFormData({ name: "", email: "", password: "" });
        navigation.goBack();
      }}>
        <Text style={globalStyles.skipText}>Skip for now!</Text>
      </TouchableOpacity>
    </View>
  );
};

export default AuthScreen;