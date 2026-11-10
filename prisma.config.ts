import { defineConfig, env } from "prisma/config";

try {
  process.loadEnvFile();
} catch {
  // Deployment platforms inject environment variables without a local .env file.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
