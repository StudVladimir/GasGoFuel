import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = "http://YOUR_SERVER_IP:4000/api/auth"; 
// If using emulator:
// Android → http://10.0.2.2:4000/api/auth
// iOS → http://localhost:4000/api/auth

export const loginService = async (email: string, password: string) => {
    const response = await fetch(`${BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.message || "Login failed");

    const { accessToken, refreshToken, userId } = data;

    await AsyncStorage.setItem("accessToken", accessToken);
    await AsyncStorage.setItem("refreshToken", refreshToken);
    await AsyncStorage.setItem("userId", userId);

    return data;
};

export const signupService = async (name: string, email: string, password: string) => {
    const response = await fetch(`${BASE_URL}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.message || "Signup failed");

    return data;
};