import React, { useRef } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import ViewShot, { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { Ionicons } from "@expo/vector-icons";
import { globalStyles } from "../styles/global";

export default function TripResultsScreen({ route, navigation }: any) {
  const { formData } = route.params;
  const viewShotRef = useRef<ViewShot>(null);

  // Handle PDF download
  const handleDownloadPDF = async () => {
    try {
      const uri = await captureRef(viewShotRef, { format: "png", quality: 1 });
      const { uri: pdfUri } = await Print.printToFileAsync({
        html: `<img src="${uri}" style="width:100%;" />`,
      });
      await Sharing.shareAsync(pdfUri);
    } catch (error) {
      console.error("Error generating PDF:", error);
    }
  };

  const handleSaveTrip = () => {
    const tripData = {
      ...formData,
      fuelConsumption: "14.3 L",
      totalCost: "23.60 €",
      breakdown: {
        fuel: "20.06 €",
        tolls: "2.36 €",
        wear: "1.18 €",
      },
    };
    console.log("🧭 Trip Saved:", tripData);
  };

  return (
    <ScrollView style={globalStyles.container}>
      {/* Top Buttons */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <TouchableOpacity onPress={handleDownloadPDF}>
            <Ionicons name="download" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Capture Area */}
      <ViewShot ref={viewShotRef} options={{ format: "png", quality: 1 }}>
        <Text style={globalStyles.title}>Trip Results</Text>
        <Text style={globalStyles.subtitle}>Your trip calculation results</Text>

        <View style={globalStyles.card}>
          <Text style={globalStyles.sectionTitle}>Route Summary</Text>
          <Text>From: {formData.startingPoint}</Text>
          <Text>To: {formData.destination}</Text>
        </View>

        <View style={globalStyles.card}>
          <Text style={globalStyles.sectionTitle}>Fuel & Cost Details</Text>
          <Text>Vehicle: {formData.selectedCar}</Text>
          <Text>Fuel Consumption: 14.3 L</Text>
          <Text>Estimated Cost: 23.60 €</Text>
        </View>

        <View style={globalStyles.card}>
          <Text style={globalStyles.sectionTitle}>Cost Breakdown</Text>
          <Text>Fuel cost: 20.06 €</Text>
          <Text>Tolls (estimated): 2.36 €</Text>
          <Text>Vehicle wear: 1.18 €</Text>
          <Text>Total Estimated Cost: 23.60 €</Text>
        </View>
      </ViewShot>

      {/* ✅ Save Trip Button */}
      <TouchableOpacity
        style={[globalStyles.button, { backgroundColor: "#3b82f6", marginTop: 20 }]}
        onPress={handleSaveTrip}
      >
        <Text style={globalStyles.buttonText}>Save Trip</Text>
      </TouchableOpacity>

      {/* Plan Another Trip Button */}
      <TouchableOpacity
        style={[globalStyles.button, { marginTop: 10 }]}
        onPress={() => navigation.goBack()}
      >
        <Text style={globalStyles.buttonText}>Plan Another Trip</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}