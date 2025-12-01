# -------------------------------
# 1. Build stage
# -------------------------------
FROM node:20-slim AS build

# Set working dir
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install deps
RUN npm install

# Copy app code
COPY . .

# Generate Prisma client (in your custom path)
RUN npx prisma generate

RUN npm run build

# -------------------------------
# 2. Runtime stage
# -------------------------------
FROM node:20-slim

# Install PostGIS dependencies (for prisma introspection or raw queries)
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*


WORKDIR /app

# deps 
COPY --from=build /app/package*.json /app/

RUN npm ci --omit=dev

# Copy files from build stage
COPY --from=build /app/dist /app/dist
COPY --from=build /app/generated /app/generated
COPY --from=build /app/prisma /app/prisma

# Default environment (override in docker-compose)
ENV NODE_ENV=production
ENV HOST='0.0.0.0'

# Run migrations + seeder
CMD ["sh", "-c", "npm run start"]
