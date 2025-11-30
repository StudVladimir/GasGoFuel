import React, { useState } from "react";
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
import { User } from "../utils/types.";
import { authClient } from "../services/betterAuth";

const userData: User = {
  id: 1,
  name: "Matti Virtanen",
  email: "matti@example.com",
  cars: [
    {
      id: 1,
      name: "Toyota Corolla",
      year: 2020,
      fuelType: "Bensiini",
      consumption: "6.2 L/100km",
      isDefault: true,
    },
    {
      id: 2,
      name: "Volkswagen Golf",
      year: 2019,
      fuelType: "Diesel",
      consumption: "4.8 L/100km",
      isDefault: false,
    },
  ],
};

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const [user, setUser] = useState<User>(userData);
  const session = authClient.useSession();

  const handleEditProfile = () => Alert.alert("Edit Profile", "Feature coming soon!");
  const handleAddCar = () => Alert.alert("Add Car", "Feature coming soon!");

  const handleDeleteCar = (id: number) => {
    const updatedCars = user.cars.filter((car) => car.id !== id);
    setUser({ ...user, cars: updatedCars });
  };

  const handleSetDefault = (id: number) => {
    const updatedCars = user.cars.map((car) => ({
      ...car,
      isDefault: car.id === id,
    }));
    setUser({ ...user, cars: updatedCars });
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Logging out...", [
      {
        text: "OK",
        onPress: () => navigation.replace("Login"),
      },
    ]);
  };

  console.log("User session:", session.data);

  const initials = user.name.split(" ").map((n) => n[0]).join("").toUpperCase();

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

      {/* Cars Section */}
      <View style={globalStyles.card}>
        <View style={globalStyles.cardHeader}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="car-outline" size={25} color="#000" />
            <Text style={globalStyles.mixSectionTitle}>
              Cars ({user.cars.length})
            </Text>
          </View>

          <TouchableOpacity style={globalStyles.addCarButton} onPress={handleAddCar}>
            <Text style={globalStyles.addCarText}>Add Car</Text>
            <Ionicons name="add-outline" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {user.cars.map((car) => (
          <View key={car.id} style={globalStyles.carCard}>
            <View style={globalStyles.carHeader}>
              <Text style={globalStyles.carName}>
                {car.name} {car.isDefault && "⭐"}
              </Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Ionicons name="eye-outline" size={18} color="#444" />
                <TouchableOpacity onPress={() => handleDeleteCar(car.id)}>
                  <Ionicons name="trash-outline" size={18} color="#c00" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={globalStyles.carDetails}>
              <Text style={globalStyles.carText}>{car.year}</Text>
              <View style={globalStyles.fuelTag}>
                <Text style={globalStyles.fuelText}>{car.fuelType}</Text>
              </View>
              <Text style={globalStyles.carText}>{car.consumption}</Text>
            </View>

            {!car.isDefault && (
              <TouchableOpacity
                style={globalStyles.defaultButton}
                onPress={() => handleSetDefault(car.id)}
              >
                <Text style={globalStyles.defaultButtonText}>Set as Default</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={globalStyles.logoutButton} onPress={handleLogout}>
        <Text style={globalStyles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}