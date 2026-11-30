import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { createApp } from "./app.js";
import { MemoryStore } from "./store.js";

describe("link API", () => {
  let store: MemoryStore;
  let app: FastifyInstance;

  beforeEach(async () => {
    store = new MemoryStore();
    app = await createApp(store, { publicUrl: "https://sho.rt" });
  });

  afterEach(async () => {
    await app.close();
  });

  it("reports health", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("creates a short link and redirects through its code", async () => {
    const created = await app.inject({
      method: "POST",
      url: "/api/links",
      payload: { url: "https://example.com/long/path" },
    });
    expect(created.statusCode).toBe(201);
    const link = created.json();
    expect(link.shortUrl).toBe(`https://sho.rt/${link.code}`);
    expect(link.url).toBe("https://example.com/long/path");

    const redirect = await app.inject({
      method: "GET",
      url: `/${link.code}`,
    });
    expect(redirect.statusCode).toBe(302);
    expect(redirect.headers.location).toBe("https://example.com/long/path");
  });

  it("keeps a custom alias and rejects duplicates", async () => {
    const payload = { url: "https://example.com", alias: "my-link" };
    expect((await app.inject({ method: "POST", url: "/api/links", payload })).statusCode).toBe(201);
    const duplicate = await app.inject({ method: "POST", url: "/api/links", payload });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json()).toEqual({ detail: "Alias already in use" });
  });

  it("rejects invalid and reserved aliases", async () => {
    for (const alias of ["ab", "api-docs", "bad alias"]) {
      const response = await app.inject({
        method: "POST",
        url: "/api/links",
        payload: { url: "https://example.com", alias },
      });
      expect(response.statusCode).toBe(400);
    }
  });

  it("returns the original link for a repeated idempotency key", async () => {
    const headers = { "idempotency-key": "client-key-1" };
    const payload = { url: "https://example.com" };
    const first = await app.inject({ method: "POST", url: "/api/links", headers, payload });
    const second = await app.inject({ method: "POST", url: "/api/links", headers, payload });
    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(200);
    expect(second.json().code).toBe(first.json().code);
  });

  it("returns the original link for a repeated idempotency key with a custom alias", async () => {
    const headers = { "idempotency-key": "alias-key" };
    const payload = { url: "https://example.com", alias: "fixed-alias" };
    const first = await app.inject({ method: "POST", url: "/api/links", headers, payload });
    const second = await app.inject({ method: "POST", url: "/api/links", headers, payload });
    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(200);
    expect(second.json().code).toBe("fixed-alias");
  });

  it("rejects an oversized idempotency key", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/links",
      headers: { "idempotency-key": "k".repeat(300) },
      payload: { url: "https://example.com" },
    });
    expect(response.statusCode).toBe(400);
  });

  it("limits requests per forwarded IP behind a proxy", async () => {
    const limited = await createApp(new MemoryStore(), { rateLimitMax: 2 });
    const payload = { url: "https://example.com" };
    const fromA = { "x-forwarded-for": "1.1.1.1" };
    const fromB = { "x-forwarded-for": "2.2.2.2" };

    expect(
      (await limited.inject({ method: "POST", url: "/api/links", headers: fromA, payload }))
        .statusCode,
    ).toBe(201);
    expect(
      (await limited.inject({ method: "POST", url: "/api/links", headers: fromA, payload }))
        .statusCode,
    ).toBe(201);
    expect(
      (await limited.inject({ method: "POST", url: "/api/links", headers: fromA, payload }))
        .statusCode,
    ).toBe(429);
    expect(
      (await limited.inject({ method: "POST", url: "/api/links", headers: fromB, payload }))
        .statusCode,
    ).toBe(201);

    await limited.close();
  });

  it("allows Idempotency-Key in the CORS preflight", async () => {
    const response = await app.inject({
      method: "OPTIONS",
      url: "/api/links",
      headers: {
        origin: "http://localhost:5173",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type,idempotency-key",
      },
    });
    expect(response.headers["access-control-allow-headers"]?.toLowerCase()).toContain(
      "idempotency-key",
    );
  });
});
