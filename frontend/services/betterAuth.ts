// services/betterAuth.ts
import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";

const BASE_URL =
  process.env.EXPO_PUBLIC_BETTER_AUTH_BASE_URL ||
  "http://10.0.2.2:3000"; // Android emulator URL

export const authClient = createAuthClient({
  baseURL: BASE_URL,

  plugins: [
    expoClient({
      scheme: "myapp", // must match app.json
      storagePrefix: "myapp",
      sessionStorage: SecureStore,
    }),
  ],
});