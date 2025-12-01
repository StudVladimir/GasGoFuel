import { authClient } from "./betterAuth";

// LOGIN
export const loginService = async (email: string, password: string) => {
  const response = await authClient.signIn.email({ email, password });

  if (response.error) {
    throw new Error(response.error?.message || "Login failed");
  }

  return response.data;
};

// SIGNUP
export const signupService = async (name: string, email: string, password: string) => {
  const response = await authClient.signUp.email({ name, email, password });

  if (response.error) {
    console.error(response.error);
    
    throw new Error(response.error?.message || "Signup failed");
  }

  return response.data;
};