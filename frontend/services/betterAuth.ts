import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { config } from "../config";

export const authClient = createAuthClient({
  baseURL: config.baseUrl,
  plugins: [
    expoClient({
      scheme: "fueltrip", // Must match app.json scheme
      storagePrefix: "fueltrip",
      storage: SecureStore,
    }),
  ],
});