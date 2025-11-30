import { authClient } from "./betterAuth";

export const startTokenRefresh = () => {
    setInterval(async () => {
        try {
            await authClient.session.refresh();
            console.log("Session refreshed");
        } catch (err) {
            console.log("Refresh failed:", err);
        }
    }, 30 * 60 * 1000); // every 30 minutes
};