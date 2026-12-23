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
await store.close();
