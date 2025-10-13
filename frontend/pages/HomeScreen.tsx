import React from "react";
import { StyleSheet } from "react-native";
import { Navigation } from "../components";

const HomeScreen = () => {
    return (
        <Navigation />
    );
};

export default HomeScreen;

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "center", alignItems: "center" },
    text: { fontSize: 22, fontWeight: "600" },
});