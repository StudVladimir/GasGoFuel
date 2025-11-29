import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { globalStyles } from "../styles/global";
import { RootStackParamList } from "../utils/types.";
import { loginService, signupService } from "../services/authService";

type AuthNav = StackNavigationProp<RootStackParamList, "Auth">;

const AuthScreen = () => {
  const navigation = useNavigation<AuthNav>();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    try {
      if (isLogin) {
        await loginService(formData.email, formData.password);
      } else {
        await signupService(formData.name, formData.email, formData.password);
        // After signup, auto login?
        await loginService(formData.email, formData.password);
      }

      navigation.navigate("Home");
    } catch (error: any) {
      Alert.alert(error.message);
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
      />
      <TextInput
        style={globalStyles.input}
        placeholder={isLogin ? "Enter your password" : "Create a password"}
        secureTextEntry
        value={formData.password}
        onChangeText={(text) => handleChange("password", text)}
      />

      {/* Buttons */}
      <TouchableOpacity style={globalStyles.mainButton} onPress={handleSubmit}>
        <Text style={globalStyles.mainButtonText}>
          {isLogin ? "Login" : "Sign Up"}
        </Text>
      </TouchableOpacity>

      <View style={globalStyles.dividerContainer}>
        <View style={globalStyles.line} />
        <Text style={globalStyles.or}>or</Text>
        <View style={globalStyles.line} />
      </View>

      <TouchableOpacity style={globalStyles.googleButton}>
        <Text style={globalStyles.googleText}>🌐 Continue with Google</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate("Home")}>
        <Text style={globalStyles.skipText}>Skip for now!</Text>
      </TouchableOpacity>
    </View>
  );
};

export default AuthScreen;