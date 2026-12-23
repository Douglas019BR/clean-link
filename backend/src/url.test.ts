import { describe, expect, it } from "vitest";
import { isValidAlias, normalizeUrl } from "./url.js";

describe("normalizeUrl", () => {
  it("accepts http(s) URLs and normalizes them", () => {
    expect(normalizeUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(normalizeUrl("http://EXAMPLE.com")).toBe("http://example.com/");
  });

  it("rejects unsafe or malformed values", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("//evil.example.com")).toBeNull();
    expect(normalizeUrl("http://example.com/\r\nX: y")).toBeNull();
    expect(normalizeUrl("")).toBeNull();
  });
});

describe("isValidAlias", () => {
  it("accepts 3-32 safe characters", () => {
    expect(isValidAlias("my-link_1")).toBe(true);
    expect(isValidAlias("a".repeat(32))).toBe(true);
  });

  it("rejects invalid and reserved aliases", () => {
    expect(isValidAlias("ab")).toBe(false);
    expect(isValidAlias("api-docs")).toBe(false);
    expect(isValidAlias("assets")).toBe(false);
    expect(isValidAlias(42)).toBe(false);
  });
});
