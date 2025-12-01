import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import { globalStyles } from "../styles/global";
import { useNavigation } from "@react-navigation/native";
import RecentSearches from "../components/RecentSearches";

// Mock user data
const userData = {
  id: 1,
  name: "Matti Virtanen",
  email: "matti@example.com",
  cars: [
    { id: 1, name: "Toyota Corolla", year: 2020, fuelType: "Bensiini", consumption: "6.2 L/100km", isDefault: true },
    { id: 2, name: "Volkswagen Golf", year: 2019, fuelType: "Diesel", consumption: "4.8 L/100km", isDefault: false },
  ],
};

export default function TripPlannerScreen() {
  const navigation = useNavigation<any>();
  const [startingPoint, setStartingPoint] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedCar, setSelectedCar] = useState<string>(
    userData.cars.find((c) => c.isDefault)?.name ?? "Select Car"
  );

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
    if (!startingPoint || !destination || !selectedCar) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    const formData = { startingPoint, destination, selectedCar };
    navigation.navigate("TripResultScreen", { formData });
  };

  // Disable button if any field is empty
  const isDisabled = !startingPoint.trim() || !destination.trim();

  return (
    <View style={globalStyles.container}>
      <Text style={{ fontSize: 15, fontWeight: "500", color: "#6e6e6e", textAlign: "center", marginTop: 5, marginBottom: 12 }}>
        👋 Hello, {userData.name}!
      </Text>

      <Text style={globalStyles.title}>Plan Your Trip</Text>
      <Text style={globalStyles.subtitle}>Enter trip details to get started</Text>

      <View style={globalStyles.card}>
        <Text style={globalStyles.sectionTitle}>Trip Details</Text>

        <Text style={globalStyles.label}>Starting Point</Text>
        <TextInput
          style={globalStyles.input}
          placeholder="e.g. Mikkeli"
          value={startingPoint}
          onChangeText={setStartingPoint}
        />

        <Text style={globalStyles.label}>Destination</Text>
        <TextInput
          style={globalStyles.input}
          placeholder="e.g. Helsinki"
          value={destination}
          onChangeText={setDestination}
        />

        <Text style={globalStyles.label}>Select Car</Text>
        <TouchableOpacity style={globalStyles.dropdown} onPress={handleSelectCar}>
          <Text>{selectedCar}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            globalStyles.button,
            isDisabled && { backgroundColor: "#aaa", opacity: 0.6 },
          ]}
          onPress={handleSearchTrip}
          disabled={isDisabled}
        >
          <Text style={globalStyles.buttonText}>Search Trip</Text>
        </TouchableOpacity>
      </View>

      <RecentSearches />
    </View>
  );
}