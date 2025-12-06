import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { expo } from "@better-auth/expo";
import { prisma } from '../lib/prisma';

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || 'http://192.168.1.109:3000',
    secret: process.env.BETTER_AUTH_SECRET || 'HbLKtIB7kXBufI2sCpiNit7T3gDQcywf',
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    emailAndPassword: {
        enabled: true,
    },
    plugins: [
        expo(), // Add Expo plugin for mobile support
    ],
    trustedOrigins: [
        "https://fueltrip.mobile",
        "fueltrip://", // Add app scheme for deep linking
        ...(process.env.NODE_ENV === "development" ? [
            "exp://*/*",                 // Trust all Expo development URLs
            "exp://10.0.0.*:*/*",        // Trust 10.0.0.x IP range
            "exp://192.168.*.*:*/*",     // Trust 192.168.x.x IP range
            "exp://172.*.*.*:*/*",       // Trust 172.x.x.x IP range
            "exp://localhost:*/*"        // Trust localhost
        ] : [])
    ],
});