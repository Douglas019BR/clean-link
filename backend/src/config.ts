import dotenv from "dotenv";

dotenv.config();

export const config = {
  host: process.env.HOST || "0.0.0.0",
  port: Number(process.env.PORT || 8000),
  databaseUrl: process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/linkshort",
  publicUrl: (process.env.PUBLIC_URL || "").replace(/\/+$/, ""),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 60),
  rateLimitWindow: process.env.RATE_LIMIT_WINDOW || "1 minute",
};
