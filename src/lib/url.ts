const ALLOWED_PROTOCOLS = ["http:", "https:"];
export const RESERVED_ALIASES = new Set(["api", "api-docs", "assets"]);
const OCTET = "(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)";
const IPV4 = new RegExp(`^${OCTET}(?:\\.${OCTET}){3}$`);
const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

function hasValidHost(hostname: string): boolean {
  if (hostname === "localhost" || IPV4.test(hostname)) return true;
  if (/^\[[0-9a-f:]+\]$/.test(hostname)) return true;
  if (/^[\d.]+$/.test(hostname)) return false;

  const labels = hostname.split(".");
  if (labels.length < 2) return false;
  return labels.every(
    (label) => label.length > 0 && label.length <= 63 && DOMAIN_LABEL.test(label),
  );
}

export function normalizeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;

  const candidate = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    if (!ALLOWED_PROTOCOLS.includes(url.protocol)) return null;
    if (!hasValidHost(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isValidUrl(value: unknown): boolean {
  return normalizeUrl(value) !== null;
}

export function isValidAlias(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return (
    trimmed === "" || (/^[A-Za-z0-9_-]{3,32}$/.test(trimmed) && !RESERVED_ALIASES.has(trimmed))
  );
}

export function buildShortUrl(base?: string, code?: string): string {
  const root = String(base || "").replace(/\/+$/, "");
  const segment = String(code || "").replace(/^\/+/, "");
  return `${root}/${segment}`;
}

export function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return normalizeUrl(trimmed);
}
