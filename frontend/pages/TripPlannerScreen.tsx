import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { RecentSearches } from "../components";

// Mock user data
const userData = {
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

export default function TripPlannerScreen() {
    const [startingPoint, setStartingPoint] = useState("");
    const [destination, setDestination] = useState("");
    const [selectedCar, setSelectedCar] = useState<string>(
        userData.cars.length > 0
        ? `${userData.cars.find((c) => c.isDefault)?.name ?? "Select Car"}`
        : "No car data added yet"
    );

    // Car selection handler
    const handleSelectCar = () => {
        if (userData.cars.length === 0) {
        Alert.alert("Cars", "No car data added yet");
        return;
        }

        const carNames = userData.cars.map((car) => car.name);

        Alert.alert(
            "Select Car",
            "Choose your car for this trip",
            carNames.map((carName) => ({
                text: carName,
                onPress: () => setSelectedCar(carName),
            }))
        );
    };

    const handleSearchTrip = () => {
        const formData = { startingPoint, destination, selectedCar };
        console.log("Form Data:", formData);
        Alert.alert("Trip Data", JSON.stringify(formData, null, 2));
    };

    return (
        <View style={styles.container}>
            {/* Greeting */}
            <Text style={styles.greeting}>👋 Hello, {userData.name}!</Text>

            <Text style={styles.title}>Plan Your Trip</Text>
            <Text style={styles.subtitle}>Enter trip details to get started</Text>

            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Trip Details</Text>

                <Text style={styles.label}>Starting Point</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g. Mikkeli"
                    value={startingPoint}
                    onChangeText={setStartingPoint}
                />

                <Text style={styles.label}>Destination</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g. Helsinki"
                    value={destination}
                    onChangeText={setDestination}
                />

                <Text style={styles.label}>Select Car</Text>
                <TouchableOpacity style={styles.dropdown} onPress={handleSelectCar}>
                    <Text>{selectedCar}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.button} onPress={handleSearchTrip}>
                    <Text style={styles.buttonText}>Search Trip</Text>
                </TouchableOpacity>
            </View>

            {/* Recent Searches */}
            <RecentSearches />
        </View>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
  },
  greeting: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6e6e6eff",
    marginBottom: 8,
    textAlign: 'center',
    paddingVertical: 8,
  },
  title: { fontSize: 22, fontWeight: "600", textAlign: "center" },
  subtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionTitle: { fontWeight: "600", marginBottom: 10 },
  label: { marginTop: 8, marginBottom: 4, color: "#333" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    backgroundColor: "#fff",
    textAlign: 'left',
    display: 'flex',
    justifyContent: 'flex-start'
  },
  button: {
    marginTop: 16,
    backgroundColor: "#333",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "600" },
});