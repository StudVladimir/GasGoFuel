// styles/global.ts
import { StyleSheet } from "react-native";

export const globalStyles = StyleSheet.create({
  // --- Layout ---
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 60,
  },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 24,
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

  // --- Text ---
  title: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 4,
  },

  subtitle: {
    fontSize: 14,
    color: "#777",
    textAlign: "center",
    marginBottom: 20,
  },

  sectionTitle: {
    fontWeight: "600",
    fontSize: 16,
    marginBottom: 10,
    color: "#222",
  },

  mixSectionTitle: {
    fontWeight: "600",
    fontSize: 18,
    color: "#222",
  },

  label: {
    marginTop: 8,
    marginBottom: 4,
    color: "#333",
  },

  greeting: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6e6e6e",
    marginBottom: 8,
    textAlign: "center",
    paddingVertical: 8,
  },

  value: {
    color: "#444",
  },

  // --- Inputs & Dropdowns ---
  input: {
    backgroundColor: "#f6f6f6",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 12,
    marginBottom: 12,
  },

  dropdown: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    backgroundColor: "#fff",
    textAlign: "left",
  },

  // --- Buttons ---
  mainButton: {
    backgroundColor: "#000",
    paddingVertical: 14,
    borderRadius: 10,
    marginTop: 8,
    alignItems: "center",
  },

  mainButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },

  button: {
    marginTop: 16,
    backgroundColor: "#333",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },

  // --- Toggle Switch ---
  toggleContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
  },

  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 20,
  },

  toggleText: {
    fontSize: 16,
    color: "#555",
  },

  activeToggle: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
  },

  activeText: {
    color: "#000",
    fontWeight: "600",
  },

  // --- Divider ---
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#ddd",
  },

  or: {
    marginHorizontal: 8,
    color: "#999",
  },

  // --- Google Button ---
  googleButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  googleText: {
    fontSize: 15,
  },

  skipText: {
    textAlign: "center",
    color: "#555",
    marginTop: 30,
    textTransform: 'uppercase',
    textDecorationLine: "underline",
  },

  // --- Profile Screen Additions ---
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

  avatarText: {
    fontSize: 22,
    fontWeight: "600",
    color: "#333",
  },

  name: {
    textAlign: "center",
    fontWeight: "600",
    fontSize: 18,
  },

  email: {
    textAlign: "center",
    color: "#666",
    marginBottom: 10,
  },

  floatingEditButton: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#f5f5f5",
    borderRadius: 24,
    padding: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  addCarButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  addCarText: {
    color: "#fff",
    marginRight: 4,
    fontWeight: "500",
  },

  carCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#eee",
  },

  carHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  carName: {
    fontWeight: "600",
    fontSize: 15,
  },

  carDetails: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },

  carText: {
    color: "#555",
  },

  fuelTag: {
    backgroundColor: "#ffe9b5",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },

  fuelText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#aa7d00",
  },

  defaultButton: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    alignItems: "center",
    paddingVertical: 6,
  },

  defaultButtonText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#333",
  },

  logoutButton: {
    backgroundColor: "#d63031",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },

  logoutText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 15,
  },
});