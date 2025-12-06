import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { config } from '../config';

export const authClient = createAuthClient({
  baseURL: config.baseUrl + "/api/auth/",
  credentials: "include",
  fetchOptions: {
    headers: {
      Origin: "https://fueltrip.mobile", // <-- IMPORTANT
    }
  },

  plugins: [
    expoClient({
      scheme: "myapp", // must match app.json
      storagePrefix: "myapp",
      storage: SecureStore, // <-- FIXED
    }),
  ],
});