# Deployment and security

## Architecture

- Caddy serves the built SPA and proxies `/api/*` and short codes to the backend.
- The backend is a TypeScript/Fastify service using parameterized Postgres queries.
- Postgres stores links, click counts, creation time and idempotency keys.

## Deploy

1. Copy `.env.example` to `.env` and set `DOMAIN` and a strong `POSTGRES_PASSWORD`. Keep `POSTGRES_USER` / `POSTGRES_DB` as needed, and set `CORS_ORIGIN` to your frontend origin instead of `*` when the frontend is served from another origin. Optionally set `PUBLIC_URL`, `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW`.
2. Run `docker compose up -d --build`. The backend runs `CREATE TABLE IF NOT EXISTS` on startup, so no manual migration is needed.
3. Point your DDNS record at the home server and forward only ports 80/443.

On a fresh Postgres volume, `backend/db/01-schema.sql` creates the `links` table and `backend/db/02-app-role.sh` creates `POSTGRES_APP_USER` (a non-superuser login role) with only `SELECT`, `INSERT` and `UPDATE` on `links`. The backend connects as that app role; the `POSTGRES_USER` bootstrap superuser is never used by the application. For an existing volume, run `backend/db/01-schema.sql` and `backend/db/02-app-role.sh` manually once.

There are no legacy short-code mappings to migrate: the previous implementation was an in-memory development mock with no persistent store, so Postgres is the first authoritative store. Keep the `postgres_data` volume when deploying updates so acknowledged links stay resolvable, and do not roll back to the mock image while Postgres is authoritative.

`VITE_API_URL=/` (the default) means same-origin requests; `VITE_PUBLIC_URL=` uses the current origin for short links. These are frontend build-time values passed to the Docker build, so rebuild after changing them. `DOMAIN` is read by Caddy at runtime.

A single `npm ci` at the root installs both frontend and backend dependencies through npm workspaces (`backend` is a workspace).

For local development, run a Postgres instance, set `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` (or `DATABASE_URL`) for the backend, and start it with `npm --prefix backend run dev`. Set `VITE_API_URL=http://localhost:8000` and `VITE_PUBLIC_URL=http://localhost:8000` for the frontend. If frontend and backend are on different origins, set `CORS_ORIGIN` to the frontend origin; the backend already allows the `Idempotency-Key` header.

`PUBLIC_URL` on the backend is optional. When omitted, the backend omits `shortUrl` from the response so the frontend builds an absolute link from its own origin.

## Logs

- Caddy emits JSON logs to stdout with query strings removed; Compose rotates files at 10 MB with three retained files.
- The backend logs only method, short code, status and latency — never destination URLs or bodies.
- Keep logs access-restricted and avoid logging request bodies.

## Rate limiting

- Caddy trusts only Cloudflare's published IP ranges and forwards a sanitized client address; the backend enforces a per-client-IP limit on all routes (default 60 requests/minute, configurable with `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW`), returning `429` with a JSON `detail` message.
- Add a matching rule at Cloudflare for early rejection before traffic reaches the home server.
- `Idempotency-Key` is stored in a unique Postgres column (maximum 255 characters), so retries return the original link instead of creating duplicates.

## DDoS

- A home connection cannot absorb volumetric attacks. Put the site behind Cloudflare proxy mode and hide the origin IP.
- Restrict inbound 80/443 to Cloudflare IP ranges and do not expose Postgres or the backend port.
- Caddy's 1 MB body limit, timeouts and TLS handle application-level abuse only.

## SQL injection

- The backend uses parameterized queries via `pg`; it never concatenates user input into SQL.
- Aliases are validated with `^[A-Za-z0-9_-]{3,32}$`, reserved aliases (`api`, `api-docs`, `assets`, `health`) are rejected, and the database enforces a primary key.
- Short links may point to loopback or private addresses (e.g. `http://localhost`); add a deny-list in `normalizeUrl` if that is not acceptable for your deployment.
- Use a least-privilege Postgres account, keep the database outside the static web root, and back it up regularly.
