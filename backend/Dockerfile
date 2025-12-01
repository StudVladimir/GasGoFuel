# -------------------------------
# 1. Build stage
# -------------------------------
FROM node:20-slim AS build

# Set working dir
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install deps (only production)
RUN npm ci --omit=dev

# Copy app code
COPY . .

# Generate Prisma client (in your custom path)
RUN npx prisma generate

# -------------------------------
# 2. Runtime stage
# -------------------------------
FROM node:20-slim

WORKDIR /app

# Copy files from build stage
COPY --from=build /app /app

# Install PostGIS dependencies (for prisma introspection or raw queries)
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g ts-node typescript

# Default environment (override in docker-compose)
ENV NODE_ENV=production

# Run migrations + seeder
CMD ["sh", "-c", "ts-node index.ts"]
