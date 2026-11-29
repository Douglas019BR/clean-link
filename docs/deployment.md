# Deployment and security

## Deploy

1. Copy `.env.example` to `.env` and set `DOMAIN`, `BACKEND_IMAGE`, and optionally `VITE_API_URL` / `VITE_PUBLIC_URL`.
2. Run `docker compose up -d --build`. Caddy serves the built SPA, proxies `/api/*` and short codes to the backend, and obtains TLS certificates automatically.
3. Point your DDNS record at the home server and forward only ports 80/443.

`VITE_API_URL=/` (the default) means same-origin requests; `VITE_PUBLIC_URL=` uses the current origin for short links. These are build-time values passed to the Docker build, so rebuild after changing them. `DOMAIN` is read by Caddy at runtime.

For local development with `npm run mock:backend`, set `VITE_API_URL=http://localhost:8000` and `VITE_PUBLIC_URL=http://localhost:8000`; the mock listens on port 8000 by default and can be changed with `PORT`. If the frontend and backend are on different origins, allow CORS for the frontend origin and include `Idempotency-Key` in `Access-Control-Allow-Headers`.

## Logs

- Caddy emits JSON logs to stdout; Compose rotates files at 10 MB with three retained files.
- Log method, short code, status and latency. Do not log full destination URLs, query strings or request bodies — they can contain tokens or private links.
- The backend must avoid logging request bodies too, and logs should be access-restricted.

## Rate limiting

- Enforce a per-IP limit on `POST /api/links` in the backend (authoritative), for example 10 requests/minute with a burst of 20, returning `429` with `Retry-After`.
- Add a matching rule at Cloudflare or the proxy for early rejection.
- Honor the `Idempotency-Key` header so retries do not create duplicate links.

## DDoS

- A home connection cannot absorb volumetric attacks. Put the site behind Cloudflare proxy mode and hide the origin IP.
- Restrict inbound 80/443 to Cloudflare IP ranges and do not expose the backend port.
- Caddy's 1 MB body limit, timeouts and TLS handle application-level abuse only.

## SQL injection

- The frontend cannot prevent it. The backend must use parameterized queries or an ORM, never string-concatenated SQL.
- Validate aliases with `^[A-Za-z0-9_-]{3,32}$`, reject reserved aliases (`api`, `api-docs`, `assets`), enforce uniqueness, and use a least-privilege database account.
- Keep the database outside the static web root, back it up, and never serve its files.
