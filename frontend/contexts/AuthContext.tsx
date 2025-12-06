import React, { createContext, useContext, ReactNode } from 'react';
import { authClient } from '../services/betterAuth';
import { loginService, signupService } from '../services/authService';

interface User {
    id: string;
    email: string;
    name: string;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    signup: (name: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const { data: session, isPending } = authClient.useSession();

    const login = async (email: string, password: string) => {
        await loginService(email, password);
        // Better Auth handles session update automatically
    };

    const signup = async (name: string, email: string, password: string) => {
        await signupService(name, email, password);
        await loginService(email, password);
    };

    const logout = async () => {
        await authClient.signOut();
    };

    const value: AuthContextType = {
        user: session?.user || null,
        isAuthenticated: !!session?.user,
        isLoading: isPending,
        login,
        signup,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
