const ALLOWED_PROTOCOLS = ["http:", "https:"];
export const RESERVED_ALIASES = new Set(["api", "api-docs", "assets", "health"]);

export function normalizeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;
  if ([...trimmed].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.includes(url.protocol)) return null;
    if (!url.hostname) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isValidAlias(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return /^[A-Za-z0-9_-]{3,32}$/.test(value.trim()) && !RESERVED_ALIASES.has(value.trim());
}
