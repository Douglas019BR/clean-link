import { createApp } from "./app.js";
import { config } from "./config.js";
import { PostgresStore } from "./db.js";

const store = new PostgresStore(
  config.databaseUrl
    ? { connectionString: config.databaseUrl }
    : {
        host: config.pgHost,
        port: config.pgPort,
        user: config.pgUser,
        password: config.pgPassword,
        database: config.pgDatabase,
      },
);
await store.migrate();

const app = await createApp(store, {
  publicUrl: config.publicUrl,
  corsOrigin: config.corsOrigin,
  rateLimitMax: config.rateLimitMax,
  rateLimitWindow: config.rateLimitWindow,
});

await app.listen({ port: config.port, host: config.host });
