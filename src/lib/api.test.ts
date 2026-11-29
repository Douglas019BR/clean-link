import { afterEach, describe, expect, it, vi } from "vitest";
import { API_URL, PUBLIC_URL, resolvedShortUrl, shortenUrl } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("shortenUrl", () => {
  it("posts the URL and returns the parsed response", async () => {
    const result = { code: "abc123", shortUrl: "https://sho.rt/abc123" };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => result,
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(shortenUrl({ url: "https://example.com" })).resolves.toEqual(result);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_URL}/api/links`);
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(fetchMock.mock.calls[0][1].headers["Idempotency-Key"]).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      url: "https://example.com",
    });
  });

  it("includes a custom alias when provided", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ code: "my-link" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await shortenUrl({ url: "https://example.com", alias: "my-link" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      url: "https://example.com",
      alias: "my-link",
    });
  });

  it("throws an API error message on a failed request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ detail: "Alias already in use" }),
      }),
    );

    await expect(shortenUrl({ url: "https://example.com", alias: "my-link" })).rejects.toThrow(
      "Alias already in use",
    );
  });

  it("propagates network failures without an HTTP status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(shortenUrl({ url: "https://example.com" })).rejects.toThrow("Failed to fetch");
  });

  it("falls back to the status when the error body is not JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => {
          throw new Error("invalid json");
        },
      }),
    );

    await expect(shortenUrl({ url: "https://example.com" })).rejects.toThrow("status 503");
  });
});

describe("resolvedShortUrl", () => {
  it("uses the configured public host when the API omits shortUrl", () => {
    expect(resolvedShortUrl({ code: "abc123" })).toBe(`${PUBLIC_URL}/abc123`);
  });

  it("keeps an explicit shortUrl", () => {
    expect(resolvedShortUrl({ code: "abc", shortUrl: "https://sho.rt/abc" })).toBe(
      "https://sho.rt/abc",
    );
  });
});

describe("deployment configuration", () => {
  it("maps VITE_API_URL=/ to same-origin requests", async () => {
    vi.stubEnv("VITE_API_URL", "/");
    vi.resetModules();
    const config = await import("./api");
    expect(config.API_URL).toBe("");
  });

  it("defaults the public host to the current origin for same-origin APIs", async () => {
    vi.stubEnv("VITE_API_URL", "/");
    vi.stubEnv("VITE_PUBLIC_URL", "");
    vi.resetModules();
    const config = await import("./api");
    expect(config.PUBLIC_URL).toBe(window.location.origin);
  });

  it("uses the absolute API host as the public fallback in development", async () => {
    vi.stubEnv("VITE_API_URL", "http://example.test:8000");
    vi.stubEnv("VITE_PUBLIC_URL", "");
    vi.resetModules();
    const config = await import("./api");
    expect(config.PUBLIC_URL).toBe("http://example.test:8000");
  });
});
