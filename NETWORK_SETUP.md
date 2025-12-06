# Network Configuration Guide

## ⚠️ Important: Network Setup Required

This application requires **frontend and backend to be on the same network** for authentication to work properly.

## Quick Setup

### 1. Find Your Local IP Address

**Windows**:
```bash
ipconfig
# Look for "IPv4 Address" under your active network adapter
# Example: 192.168.1.109
```

**macOS/Linux**:
```bash
ifconfig
# Look for "inet" under your active network adapter
# Example: 192.168.1.109
```

### 2. Update Configuration Files

#### Frontend (`frontend/config.ts`):
```typescript
export const config = {
  baseUrl: 'http://YOUR_IP_HERE:3000',  // Replace with your IP
  BETTER_AUTH_SECRET: 'HbLKtIB7kXBufI2sCpiNit7T3gDQcywf',
  BETTER_AUTH_URL: 'http://YOUR_IP_HERE:3000'  // Replace with your IP
};
```

#### Backend (`backend/lib/auth.ts`):
```typescript
export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || 'http://YOUR_IP_HERE:3000',
    // ... rest of config
    trustedOrigins: [
        "https://fueltrip.mobile",
        "http://localhost:8081",
        "http://YOUR_IP_HERE:8081",  // Add your IP
    ],
});
```

#### Backend CORS (`backend/index.ts`):
The CORS configuration already accepts any local network IP pattern:
```typescript
/^http:\/\/192\.168\.\d+\.\d+:8081$/  // Matches 192.168.x.x:8081
```

If you're on a different network (e.g., 10.0.x.x), update the regex pattern.

### 3. Restart Services

**Backend**:
```bash
cd backend
docker compose down
docker compose up --build
```

**Frontend**:
```bash
cd frontend
npm start
# Press 'r' to reload
```

## Common Issues

### 401 Unauthorized Errors

**Symptom**: `GET /api/search-history 401` or `GET /api/vehicles 401`

**Cause**: Frontend and backend are on different networks or IPs don't match

**Solution**:
1. Verify both devices are on the same WiFi network
2. Check IP addresses match in all config files
3. Restart both frontend and backend
4. Clear app data and re-login

### CORS Errors

**Symptom**: `CORS policy: No 'Access-Control-Allow-Origin' header`

**Cause**: Backend CORS doesn't allow frontend origin

**Solution**:
1. Check backend logs for `[CORS] Blocked origin: ...`
2. Add that origin to `trustedOrigins` in `backend/lib/auth.ts`
3. Update CORS pattern in `backend/index.ts` if needed
4. Restart backend

### Connection Refused

**Symptom**: `Failed to fetch` or `Network request failed`

**Cause**: Backend not running or wrong IP/port

**Solution**:
1. Verify backend is running: `docker ps`
2. Test backend directly: `curl http://YOUR_IP:3000/api/message`
3. Check firewall isn't blocking port 3000
4. Verify IP address is correct

## Network Requirements

### Same Network
- ✅ Frontend and backend **must** be on the same local network
- ✅ Use WiFi (not mobile data) on your phone/emulator
- ✅ Computer and phone on same WiFi network

### Firewall
- ✅ Allow port 3000 (backend)
- ✅ Allow port 8081 (Expo dev server)
- ✅ Allow port 5432 (PostgreSQL - Docker only)

### IP Address Stability
- ⚠️ Your IP may change when reconnecting to WiFi
- ⚠️ Update config files if IP changes
- 💡 Consider setting a static IP on your router

## Development Workflow

### When Switching Networks

1. **Find new IP address**
2. **Update `frontend/config.ts`**
3. **Update `backend/lib/auth.ts`** (if needed)
4. **Restart backend**: `docker compose up --build`
5. **Reload frontend**: Press 'r' in Expo
6. **Re-login** to the app

### Testing on Physical Device

1. **Connect phone to same WiFi as computer**
2. **Scan QR code** from Expo dev server
3. **If login fails**:
   - Check IP addresses match
   - Verify both on same network
   - Check backend logs for CORS errors

### Testing on Emulator

- ✅ Android Emulator: Use computer's IP (e.g., 192.168.1.109)
- ✅ iOS Simulator: Use computer's IP (e.g., 192.168.1.109)
- ❌ Don't use `localhost` - it refers to the emulator, not your computer

## Environment Variables (Optional)

Instead of hardcoding IPs, you can use environment variables:

**Backend** (`.env`):
```env
BETTER_AUTH_URL=http://192.168.1.109:3000
BETTER_AUTH_SECRET=HbLKtIB7kXBufI2sCpiNit7T3gDQcywf
```

**Frontend** (`.env`):
```env
EXPO_PUBLIC_API_URL=http://192.168.1.109:3000
```

Then update `config.ts`:
```typescript
export const config = {
  baseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.109:3000',
  // ...
};
```

## Troubleshooting Checklist

- [ ] Both devices on same WiFi network
- [ ] IP address correct in `frontend/config.ts`
- [ ] IP address correct in `backend/lib/auth.ts`
- [ ] Backend running (`docker ps` shows containers)
- [ ] Backend accessible (`curl http://YOUR_IP:3000/api/message`)
- [ ] Frontend reloaded after config change
- [ ] Logged out and logged back in
- [ ] No firewall blocking ports 3000 or 8081

## Quick Test

Test if backend is accessible from your phone:

1. Open browser on phone
2. Navigate to: `http://YOUR_IP:3000/api/message`
3. Should see: `{"message":"Hello from backend!"}`

If this works, the network is configured correctly!
