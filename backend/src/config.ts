import dotenv from "dotenv";

dotenv.config();

export const config = {
  host: process.env.HOST || "0.0.0.0",
  port: Number(process.env.PORT || 8000),
  databaseUrl: process.env.DATABASE_URL || "",
  pgHost: process.env.PGHOST || process.env.POSTGRES_HOST || "localhost",
  pgPort: Number(process.env.PGPORT || 5432),
  pgUser: process.env.PGUSER || process.env.POSTGRES_USER || "postgres",
  pgPassword: process.env.PGPASSWORD || process.env.POSTGRES_PASSWORD || "postgres",
  pgDatabase: process.env.PGDATABASE || process.env.POSTGRES_DB || "linkshort",
  publicUrl: (process.env.PUBLIC_URL || "").replace(/\/+$/, ""),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 60),
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW || "1 minute",
};
