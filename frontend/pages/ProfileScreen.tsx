import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { globalStyles } from "../styles/global";
import { useAuth } from "../contexts/AuthContext";
import VehicleManagement from "../components/VehicleManagement";
import AddVehicleModal from "../components/AddVehicleModal";
import { vehicleService } from "../services/vehicleService";
import { CreateVehicleDTO } from "../types/vehicle";

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const { user, isAuthenticated, logout, isLoading } = useAuth();
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);

  // Redirect to Home if not logged in (not to Authentication to avoid double modal)
  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigation.navigate("Home");
    }
  }, [isAuthenticated, isLoading, navigation]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <View style={globalStyles.container}>
        <Text style={globalStyles.title}>Loading...</Text>
      </View>
    );
  }

  // Show nothing if not authenticated (will redirect)
  if (!user) {
    return null;
  }

  const handleEditProfile = () => Alert.alert("Edit Profile", "Feature coming soon!");

  const handleAddVehicle = async (vehicleData: CreateVehicleDTO) => {
    await vehicleService.createVehicle(vehicleData);
    // VehicleManagement component will auto-refresh
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigation.navigate("Home");
    } catch (error: any) {
      Alert.alert("Logout Error", error.message);
    }
  };

  const initials = user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase();

  return (
    <ScrollView
      style={globalStyles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <Text style={globalStyles.title}>Profile</Text>
      <Text style={globalStyles.subtitle}>Manage your account information</Text>

      {/* User Info */}
      <View style={globalStyles.card}>
        <View style={globalStyles.avatar}>
          <Text style={globalStyles.avatarText}>{initials}</Text>
        </View>
        <Text style={globalStyles.name}>{user.name}</Text>
        <Text style={globalStyles.email}>{user.email}</Text>

        <TouchableOpacity
          style={globalStyles.floatingEditButton}
          onPress={handleEditProfile}
        >
          <Ionicons name="create-outline" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Vehicle Management */}
      <VehicleManagement onAddVehicle={() => setIsAddModalVisible(true)} />

      {/* Add Vehicle Modal */}
      <AddVehicleModal
        visible={isAddModalVisible}
        onClose={() => setIsAddModalVisible(false)}
        onAdd={handleAddVehicle}
      />

      {/* Logout */}
      <TouchableOpacity style={globalStyles.logoutButton} onPress={handleLogout}>
        <Text style={globalStyles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}