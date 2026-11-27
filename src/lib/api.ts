import { buildShortUrl } from "./url";

const configuredApi = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const localDefault = import.meta.env.DEV ? "http://localhost:8000" : "";

export const API_URL = configuredApi || localDefault;

export const PUBLIC_URL = (
  import.meta.env.VITE_PUBLIC_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export interface ShortenRequest {
  url: string;
  alias?: string;
}

export interface ShortenResponse {
  code: string;
  shortUrl?: string;
  url?: string;
  clicks?: number;
  createdAt?: string;
}

export function resolvedShortUrl(data: ShortenResponse): string {
  return data.shortUrl || (data.code ? buildShortUrl(PUBLIC_URL, data.code) : "");
}

export async function shortenUrl({ url, alias }: ShortenRequest): Promise<ShortenResponse> {
  if (!API_URL) throw new Error("Configure VITE_API_URL before using the API");

  const body: ShortenRequest = { url };
  if (alias) body.alias = alias;

  const idempotencyKey = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

  const response = await fetch(`${API_URL}/api/links`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(body),
  });

  let data: Record<string, unknown> = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const detail = data?.detail;
    const message =
      (typeof detail === "string" && detail) ||
      (typeof data?.message === "string" && data.message) ||
      `API request failed with status ${response.status}`;
    const error = new Error(message) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  return data as unknown as ShortenResponse;
}

export default { API_URL, PUBLIC_URL, shortenUrl, resolvedShortUrl };
