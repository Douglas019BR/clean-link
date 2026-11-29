import { describe, expect, it } from "vitest";
import { buildShortUrl, isValidAlias, isValidUrl, normalizeUrl, safeHref } from "./url";

describe("normalizeUrl", () => {
  it("adds https:// when the protocol is missing", () => {
    expect(normalizeUrl("example.com/path")).toBe("https://example.com/path");
  });

  it("keeps an explicit http or https URL", () => {
    expect(normalizeUrl("  http://example.com  ")).toBe("http://example.com/");
  });

  it("accepts localhost and IP hosts with ports", () => {
    expect(normalizeUrl("localhost:3000")).toBe("https://localhost:3000/");
    expect(normalizeUrl("127.0.0.1:8080/a")).toBe("https://127.0.0.1:8080/a");
  });

  it("rejects empty, unsafe or unsupported values", () => {
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("   ")).toBeNull();
    expect(normalizeUrl(null)).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("ftp://example.com/file")).toBeNull();
  });

  it("rejects malformed hosts and invalid IP octets", () => {
    expect(normalizeUrl("https://foo..com")).toBeNull();
    expect(normalizeUrl("https://999.999.999.999")).toBeNull();
    expect(normalizeUrl("https://-bad.example.com")).toBeNull();
  });
});

describe("isValidUrl", () => {
  it("matches normalizeUrl results", () => {
    expect(isValidUrl("https://example.com")).toBe(true);
    expect(isValidUrl("not a url")).toBe(false);
  });
});

describe("isValidAlias", () => {
  it("allows an omitted or blank alias", () => {
    expect(isValidAlias(undefined)).toBe(true);
    expect(isValidAlias("   ")).toBe(true);
  });

  it("allows 3 to 32 safe characters", () => {
    expect(isValidAlias("my-link_1")).toBe(true);
    expect(isValidAlias("a".repeat(32))).toBe(true);
  });

  it("rejects invalid characters and lengths", () => {
    expect(isValidAlias("ab")).toBe(false);
    expect(isValidAlias("a".repeat(33))).toBe(false);
    expect(isValidAlias("bad alias")).toBe(false);
    expect(isValidAlias(42)).toBe(false);
  });

  it("rejects reserved aliases", () => {
    expect(isValidAlias("api-docs")).toBe(false);
    expect(isValidAlias("api")).toBe(false);
    expect(isValidAlias("assets")).toBe(false);
  });
});

describe("buildShortUrl", () => {
  it("joins the base URL and code with one slash", () => {
    expect(buildShortUrl("https://sho.rt/", "/abc123")).toBe("https://sho.rt/abc123");
  });

  it("supports an empty base for same-origin links", () => {
    expect(buildShortUrl("", "abc123")).toBe("/abc123");
  });
});

describe("safeHref", () => {
  it("allows same-origin relative paths and safe URLs", () => {
    expect(safeHref("/abc123")).toBe("/abc123");
    expect(safeHref("sho.rt/abc123")).toBe("https://sho.rt/abc123");
  });

  it("rejects unsafe schemes and protocol-relative URLs", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("//evil.example.com")).toBeNull();
    expect(safeHref(null)).toBeNull();
  });
});
