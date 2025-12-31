# 🚗⛽ GasGoFuel

**GasGoFuel** is an intelligent mobile application for route planning with minimal fuel costs. The app finds optimal gas stations along your route, helping you save money on every trip.

[![React Native](https://img.shields.io/badge/React%20Native-0.81-blue.svg)](https://reactnative.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-blue.svg)](https://www.docker.com/)

---

## 📋 Table of Contents

- [Introduction](#-introduction)
- [Screenshots](#-screenshots)
- [Features](#-features--how-to-use)
- [Quick Start with Docker](#-quick-start-with-docker)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Technologies Used](#-technologies-used)

---

## 🎯 Introduction

GasGoFuel solves one of the most pressing problems for drivers — how to save on fuel during long trips. The application uses a greedy algorithm to determine optimal refueling points, taking into account:

- 📍 Real fuel prices at gas stations
- 🗺️ Geographic location of stations along the route
- ⛽ Your vehicle characteristics (consumption, tank capacity)
- 💰 Minimization of total fuel costs

Key advantages:
- ✅ **Save money** — finds the cheapest gas stations along the route
- ✅ **Intelligent algorithm** — considers driving range and tank capacity
- ✅ **Vehicle management** — save profiles of your vehicles
- ✅ **Trip history** — track all your routes
- ✅ **Authentication** — secure data storage with Better Auth

---

## 📸 Screenshots

![alt text](<Main screen login user.png>)


## ✨ Features / How to Use

### 🚀 Route Planning

1. **Enter origin and destination**
   - Use autocomplete for quick address search
   - System uses Google Places API for accurate geolocation

2. **Select or create a vehicle profile**
   - Specify fuel type (95, 98, diesel)
   - Enter fuel consumption (L/100km)
   - Specify tank capacity and current fuel level

3. **Get optimal refueling plan**
   - App calculates route with minimal costs
   - See list of recommended gas stations with prices
   - Route visualization on map

4. **Follow recommendations**
   - Each stop shows: station name, address, price, and liters to refuel
   - Total trip cost displayed at the bottom

### 👤 Account Management

- **Sign Up/Sign In** — use email to create an account
- **Profile** — view and edit your information
- **Vehicles** — manage multiple vehicles
- **History** — view and delete past trips

### 📱 Additional Features

- **Recent searches** — quick access to recent routes
- **Offline mode** — basic functions work without internet
- **Multilingual** — supports English and Finnish

---

## 🚀 Quick Start with Docker

### Prerequisites

- **Docker** и **Docker Compose** установлены
- **Node.js 18+** и **npm** (для frontend)
- **Expo CLI** установлен глобально: `npm install -g expo-cli`

### 1. Clone Repository

```bash
git clone https://github.com/XamkVika/project-group-b.git
cd project-group-b
```

### 2. Network Configuration Setup

⚠️ **IMPORTANT**: Backend and Frontend must be on the same network for authentication to work correctly.

#### Find Your Local IP Address

**macOS/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
# Look for something like: 192.168.1.109 or 172.20.10.3
```

**Windows:**
```bash
ipconfig
# Look for "IPv4 Address" under your active network adapter
```

Save this IP address — you'll need it for configuration.

### 3. Backend Setup

#### a) Create Environment Variables

Create `backend/.env`:

```bash
cd backend
nano .env  # or use any text editor
```

Add the following variables:

```env
# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fueltrip?schema=public"

# Better Auth Configuration
BETTER_AUTH_SECRET=HbLKtIB7kXBufI2sCpiNit7T3gDQcywf
BETTER_AUTH_URL=http://YOUR_IP_HERE:3000

# Server Configuration
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
```

**Replace `YOUR_IP_HERE` with your local IP address!**

#### b) Update Auth Configuration

Open `backend/lib/auth.ts` and update:

```typescript
export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || 'http://YOUR_IP_HERE:3000',
    // ...
    trustedOrigins: [
        "https://fueltrip.mobile",
        "http://localhost:8081",
        "http://YOUR_IP_HERE:8081",  // Add your IP
    ],
});
```

#### c) Start Backend with Docker

```bash
# Start PostgreSQL and backend
docker compose up --build

# Or in detached mode:
docker compose up -d
```

Backend will be available at `http://YOUR_IP:3000`

Check server health:
```bash
curl http://YOUR_IP:3000/health
# Should return: {"status":"ok"}
```

### 4. Frontend Setup

#### a) Install Dependencies

```bash
cd frontend
npm install
```

#### b) Configure Frontend

Open `frontend/config.ts` and update:

```typescript
export const config = {
  baseUrl: 'http://YOUR_IP_HERE:3000',  // Replace with your IP
  BETTER_AUTH_SECRET: 'HbLKtIB7kXBufI2sCpiNit7T3gDQcywf',
  BETTER_AUTH_URL: 'http://YOUR_IP_HERE:3000'  // Replace with your IP
};
```

#### c) Start Frontend

```bash
npm start
```

This will open Expo Dev Tools. Choose:
- **Press `i`** — launch on iOS Simulator
- **Press `a`** — launch on Android Emulator
- **Scan QR code** — launch on physical device

### 5. Testing the Setup

1. Register through the "Sign Up" screen
2. Sign in with your credentials
3. Try creating a route:
   - From: "Helsinki Central Station"
   - To: "Turku"
4. Check the list of gas stations and plan

### Common Issues & Solutions

#### ❌ 401 Unauthorized Errors

**Problem**: `GET /api/search-history 401` or `GET /api/vehicles 401`

**Solution**:
1. Ensure IP addresses match in all configuration files
2. Verify both devices are on the same Wi-Fi network
3. Restart backend: `docker compose restart`
4. Restart frontend: press `r` in Expo CLI
5. Clear app data and sign in again

#### ❌ CORS Errors

**Problem**: `CORS policy: No 'Access-Control-Allow-Origin' header`

**Solution**:
1. Check backend logs: `docker compose logs app`
2. Find the line `[CORS] Blocked origin: ...`
3. Add that origin to `trustedOrigins` in `backend/lib/auth.ts`
4. Restart backend

#### ❌ Connection Refused

**Problem**: `Network Error` or `ECONNREFUSED`

**Solution**:
1. Check that backend is running: `docker compose ps`
2. Check availability: `curl http://YOUR_IP:3000/health`
3. Ensure firewall is not blocking port 3000
4. Verify you're on the same network (don't use VPN)

#### ❌ Database Connection Errors

**Solution**:
```bash
# Recreate the database
docker compose down -v
docker compose up --build
```

### Docker Commands Reference

```bash
# Show logs
docker compose logs -f

# Stop all services
docker compose down

# Full cleanup (including volumes)
docker compose down -v

# Rebuild after changes
docker compose up --build

# Check status
docker compose ps

# Enter container
docker exec -it fueltrip-app sh
```

---

## 📚 API Documentation

Base URL: `http://YOUR_IP:3000/api`

### Authentication Endpoints

Handled by Better Auth at `/api/auth/*`

**Sign Up:**
```http
POST /api/auth/sign-up/email
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe"
}
```

**Sign In:**
```http
POST /api/auth/sign-in/email
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

### Route Planning Endpoints

#### 1. Geocode Address

```http
POST /api/geocode
Content-Type: application/json

{
  "address": "Helsinki Central Station, Finland"
}
```

**Response:**
```json
{
  "coordinates": [24.9414, 60.1699],
  "address": "Helsinki Central Railway Station, Finland"
}
```

#### 2. Get Directions

```http
POST /api/directions
Content-Type: application/json

{
  "origin": [24.9414, 60.1699],
  "destination": [22.2666, 60.4518]
}
```

**Response:**
```json
{
  "distance": 165234,
  "duration": 6543,
  "geometry": {
    "type": "LineString",
    "coordinates": [[24.9414, 60.1699], ...]
  }
}
```

#### 3. Find Fuel Stations

```http
POST /api/stations
Content-Type: application/json

{
  "geometry": {
    "type": "LineString",
    "coordinates": [[24.9414, 60.1699], ...]
  },
  "radiusMeters": 3000
}
```

**Response:**
```json
{
  "stations": [
    {
      "id": 1,
      "name": "ABC Station",
      "brand": "ABC",
      "country": "Finland",
      "coordinates": [24.9500, 60.1700],
      "distanceFromRoute": 250,
      "fuel_prices": [
        {
          "fuel_type": "95",
          "price": 1.899
        }
      ]
    }
  ]
}
```

#### 4. Calculate Optimal Plan

```http
POST /api/plan
Content-Type: application/json

{
  "geometry": {
    "type": "LineString",
    "coordinates": [[24.9414, 60.1699], ...]
  },
  "fuelType": "95",
  "consumption": 7.5,
  "tankCapacity": 50,
  "currentFuel": 20,
  "radiusMeters": 3000
}
```

**Response:**
```json
{
  "feasible": true,
  "planStops": [
    {
      "station": {
        "id": 1,
        "name": "ABC Station",
        "coordinates": [24.9500, 60.1700],
        "price": 1.899
      },
      "litersToFill": 25.5,
      "cost": 48.42,
      "distanceFromStart": 50000,
      "fuelBeforeStop": 12.5,
      "fuelAfterStop": 38.0
    }
  ],
  "totalCost": 96.85,
  "waypoints": [[24.9500, 60.1700]],
  "message": "Trip is feasible with 2 refueling stops"
}
```

### Vehicle Management Endpoints

🔒 **All vehicle endpoints require authentication**

#### 1. Get User Vehicles

```http
GET /api/vehicles
Authorization: Bearer <token>
```

**Response:**
```json
{
  "vehicles": [
    {
      "id": "uuid",
      "name": "My Toyota",
      "fuelType": "95",
      "consumption": 7.5,
      "tankCapacity": 50,
      "createdAt": "2025-12-22T10:30:00Z"
    }
  ]
}
```

#### 2. Create Vehicle

```http
POST /api/vehicles
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "BMW X5",
  "fuelType": "diesel",
  "consumption": 8.5,
  "tankCapacity": 70
}
```

#### 3. Update Vehicle

```http
PUT /api/vehicles/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "BMW X5 (Updated)",
  "consumption": 8.2
}
```

#### 4. Delete Vehicle

```http
DELETE /api/vehicles/:id
Authorization: Bearer <token>
```

### Search History Endpoints

🔒 **All history endpoints require authentication**

#### 1. Get Search History

```http
GET /api/search-history?limit=10&offset=0
Authorization: Bearer <token>
```

#### 2. Save Search

```http
POST /api/search-history
Authorization: Bearer <token>
Content-Type: application/json

{
  "origin": "Helsinki",
  "destination": "Turku",
  "fuelType": "95",
  "consumption": 7.5,
  "tankCapacity": 50,
  "totalCost": 96.85,
  "distance": 165234,
  "planStops": [...]
}
```

#### 3. Delete Search

```http
DELETE /api/search-history/:id
Authorization: Bearer <token>
```

#### 4. Delete All History

```http
DELETE /api/search-history
Authorization: Bearer <token>
```

### Error Responses

All endpoints return standard error format:

```json
{
  "error": "Validation Error",
  "message": "Detailed error description",
  "hint": "Suggestion for fixing the error"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (authentication required)
- `404` - Not Found
- `500` - Internal Server Error

---

## 📁 Project Structure

```
GasGoFuel/
│
├── backend/                    # Node.js/Express backend
│   ├── compose.yml            # Docker Compose configuration
│   ├── Dockerfile             # Backend Docker image
│   ├── index.ts               # Main application entry point
│   ├── package.json           # Backend dependencies
│   ├── tsconfig.json          # TypeScript configuration
│   │
│   ├── lib/                   # Core libraries
│   │   ├── auth.ts           # Better Auth configuration
│   │   └── prisma.ts         # Prisma client instance
│   │
│   ├── middleware/            # Express middleware
│   │   └── auth.ts           # Authentication middleware
│   │
│   ├── prisma/                # Database schema and migrations
│   │   ├── schema.prisma     # Prisma schema definition
│   │   ├── seed.js           # Database seeding script
│   │   └── migrations/       # Database migrations
│   │
│   ├── routes/                # API route handlers
│   │   ├── directions.js     # Route directions API
│   │   ├── geocode.js        # Geocoding API
│   │   ├── plan.js           # Fuel planning algorithm
│   │   ├── stations.js       # Fuel stations API
│   │   ├── vehicles.ts       # Vehicle management
│   │   └── searchHistory.ts  # Search history
│   │
│   ├── services/              # Business logic services
│   │   ├── fuelPrices.js     # Fuel price management
│   │   ├── vehicleService.ts # Vehicle CRUD operations
│   │   └── searchHistoryService.ts
│   │
│   ├── types/                 # TypeScript type definitions
│   │   ├── api.ts
│   │   └── routes.d.ts
│   │
│   └── tests/                 # Backend tests
│       ├── plan.test.ts
│       ├── stations.test.ts
│       └── ...
│
├── frontend/                   # React Native/Expo frontend
│   ├── App.tsx                # Main React component
│   ├── app.json               # Expo configuration
│   ├── package.json           # Frontend dependencies
│   ├── tsconfig.json          # TypeScript configuration
│   ├── config.ts              # App configuration
│   │
│   ├── components/            # Reusable React components
│   │   ├── AddVehicleModal.tsx
│   │   ├── AppHeader.tsx
│   │   ├── AutocompleteDropdown.tsx
│   │   ├── FuelStopsList.tsx
│   │   ├── RouteMap.tsx
│   │   ├── RoutePlanner.tsx   # Main planning component
│   │   ├── VehicleManagement.tsx
│   │   └── ...
│   │
│   ├── pages/                 # Screen components
│   │   ├── AuthScreen.tsx     # Login/Register
│   │   ├── ProfileScreen.tsx  # User profile
│   │   ├── SearchHistoryScreen.tsx
│   │   └── TripPlannerScreen.tsx
│   │
│   ├── contexts/              # React Context providers
│   │   └── AuthContext.tsx    # Authentication state
│   │
│   ├── services/              # API service layer
│   │   ├── authService.ts     # Auth API calls
│   │   ├── routeService.ts    # Route planning API
│   │   ├── vehicleService.ts  # Vehicle API calls
│   │   └── searchHistoryService.ts
│   │
│   ├── types/                 # TypeScript interfaces
│   │   ├── index.ts
│   │   ├── vehicle.ts
│   │   └── searchHistory.ts
│   │
│   ├── localization/          # i18n strings
│   │   ├── en.json           # English
│   │   ├── fi.json           # Finnish
│   │   └── strings.ts
│   │
│   ├── styles/                # Global styles
│   │   └── global.ts
│   │
│   └── __tests__/             # Frontend tests
│       └── ...
│
├── NETWORK_SETUP.md           # Network configuration guide
└── README.md                  # This file
```

### Key Directories Explained

**Backend:**
- **`routes/`** - RESTful API endpoints, each file handles specific domain
- **`services/`** - Business logic separated from route handlers
- **`prisma/`** - Database ORM with schema and migrations
- **`lib/`** - Shared utilities like auth and database client
- **`middleware/`** - Express middleware for auth, validation, etc.

**Frontend:**
- **`components/`** - Reusable UI components following atomic design
- **`pages/`** - Full-screen views/screens for navigation
- **`services/`** - API client layer with axios
- **`contexts/`** - React Context for global state (auth, etc.)
- **`types/`** - TypeScript type definitions

---

## 🛠 Technologies Used

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | 18+ | Runtime environment |
| **TypeScript** | 5.9 | Type-safe JavaScript |
| **Express** | 5.1 | Web framework |
| **Prisma** | 6.17 | ORM for database |
| **PostgreSQL** | 16 | Database with PostGIS |
| **PostGIS** | 3.4 | Geospatial extensions |
| **Better Auth** | 1.3 | Authentication library |
| **Docker** | - | Containerization |
| **Jest** | 30.2 | Testing framework |
| **Axios** | 1.12 | HTTP client |

**Key Libraries:**
- `cors` - Cross-Origin Resource Sharing
- `morgan` - HTTP request logger
- `@better-auth/expo` - Expo integration for Better Auth

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **React Native** | 0.81 | Mobile framework |
| **Expo** | 54 | React Native toolchain |
| **TypeScript** | 5.9 | Type-safe JavaScript |
| **React Navigation** | 7.x | Navigation library |
| **React Native Paper** | 5.14 | Material Design UI |
| **React Native Maps** | 1.20 | Map visualization |
| **Axios** | 1.12 | HTTP client |
| **Jest** | 29.7 | Testing framework |

**Key Libraries:**
- `@react-navigation/stack` - Stack-based navigation
- `@react-navigation/bottom-tabs` - Tab navigation
- `localized-strings` - Internationalization (i18n)
- `react-native-toast-message` - Toast notifications
- `expo-secure-store` - Secure token storage
- `@better-auth/expo` - Authentication for Expo

### Database Schema

**PostgreSQL with PostGIS** provides:
- ✅ Geospatial queries (ST_Distance, ST_DWithin)
- ✅ Efficient spatial indexing
- ✅ Point, LineString, Polygon support

**Key Tables:**
- `fuel_station` - Gas station locations with geometry
- `fuel_price` - Historical fuel prices
- `vehicle` - User vehicles
- `search_history` - Trip planning history
- `user` & `session` - Authentication (Better Auth)

### Development Tools

- **Docker Compose** - Multi-container orchestration
- **Nodemon** - Backend hot-reload
- **Expo CLI** - Frontend development server
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **ts-node** - TypeScript execution

### APIs & Services

- **Google Maps API** - Geocoding and directions
- **OpenStreetMap** - Fallback geocoding
- **Better Auth** - Email/password authentication

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is part of an academic project at XAMK (South-Eastern Finland University of Applied Sciences).

---

## 🙏 Acknowledgments

- XAMK for project guidance
- Open Street Maps API for geocoding services
- Better Auth team for authentication library
- PostGIS community for spatial database support

---

## 📞 Support

For questions or issues:
- Open an issue on GitHub
- Contact the development team

---

**Made with ❤️ by Project Group B**
