import path from "node:path";
import { config as loadEnv } from "dotenv";
import { defineConfig } from "prisma/config";

loadEnv()

export default defineConfig({
    migrations: {
      seed: `node prisma/seed.js`, // or tsx if using TypeScript
    },
  });