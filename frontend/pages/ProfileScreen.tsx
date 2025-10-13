import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { User } from "../utils/types.";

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

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>Profile</Text>
      <Text style={styles.subtitle}>Manage your account information</Text>

      {/* User Info Card */}
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>

        <View style={{ marginTop: 16 }}>
          <Text style={styles.label}>Name</Text>
          <Text style={styles.value}>{user.name}</Text>

          <Text style={[styles.label, { marginTop: 8 }]}>Email</Text>
          <Text style={styles.value}>{user.email}</Text>
        </View>

        <TouchableOpacity style={styles.editButton} onPress={handleEditProfile}>
          <Ionicons name="create-outline" size={16} color="#000" />
          <Text style={styles.editText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Cars Section */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons name="car-outline" size={18} color="#000" />
            <Text style={styles.sectionTitle}>Cars ({user.cars.length})</Text>
          </View>

          <TouchableOpacity style={styles.addCarButton} onPress={handleAddCar}>
            <Ionicons name="add-outline" size={18} color="#fff" />
            <Text style={styles.addCarText}>Add Car</Text>
          </TouchableOpacity>
        </View>

        {user.cars.map((car) => (
          <View key={car.id} style={styles.carCard}>
            <View style={styles.carHeader}>
              <Text style={styles.carName}>
                {car.name} {car.isDefault && "⭐"}
              </Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Ionicons name="eye-outline" size={18} color="#444" />
                <TouchableOpacity onPress={() => handleDeleteCar(car.id)}>
                  <Ionicons name="trash-outline" size={18} color="#c00" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.carDetails}>
              <Text style={styles.carText}>{car.year}</Text>
              <View style={styles.fuelTag}>
                <Text style={styles.fuelText}>{car.fuelType}</Text>
              </View>
              <Text style={styles.carText}>{car.consumption}</Text>
            </View>

            {!car.isDefault && (
              <TouchableOpacity
                style={styles.defaultButton}
                onPress={() => handleSetDefault(car.id)}
              >
                <Text style={styles.defaultButtonText}>Set as Default</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 20, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "600", textAlign: "center" },
  subtitle: { color: "#666", textAlign: "center", marginBottom: 20 },
  card: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
  },
  avatar: {
    backgroundColor: "#ddd",
    width: 70,
    height: 70,
    borderRadius: 35,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  avatarText: { fontSize: 22, fontWeight: "600", color: "#333" },
  name: { textAlign: "center", fontWeight: "600", fontSize: 18 },
  email: { textAlign: "center", color: "#666", marginBottom: 10 },
  label: { color: "#333", fontWeight: "500" },
  value: { color: "#444" },
  editButton: {
    marginTop: 12,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editText: { marginLeft: 6, fontWeight: "500" },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { fontWeight: "600", fontSize: 16 },
  addCarButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addCarText: { color: "#fff", marginLeft: 4, fontWeight: "500" },
  carCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#eee",
  },
  carHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  carName: { fontWeight: "600", fontSize: 15 },
  carDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  carText: { color: "#555" },
  fuelTag: {
    backgroundColor: "#ffe9b5",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  fuelText: { fontSize: 12, fontWeight: "600", color: "#aa7d00" },
  defaultButton: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    alignItems: "center",
    paddingVertical: 6,
  },
  defaultButtonText: { fontSize: 13, fontWeight: "500", color: "#333" },
  logoutButton: {
    backgroundColor: "#d63031",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  logoutText: { color: "#fff", fontWeight: "600", fontSize: 15 },
});