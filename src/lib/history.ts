const STORAGE_KEY = "linkshort:recent";
const MAX_ITEMS = 10;

export interface RecentLink {
  code: string;
  shortUrl: string;
  url: string;
}

function isEntry(entry: unknown): entry is RecentLink {
  if (entry === null || typeof entry !== "object") return false;
  const item = entry as RecentLink;
  return (
    typeof item.code === "string" &&
    typeof item.shortUrl === "string" &&
    typeof item.url === "string" &&
    Boolean(item.code || item.shortUrl)
  );
}

export function readRecentLinks(
  storage: Storage | undefined = globalThis.localStorage,
): RecentLink[] {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveRecentLink(
  entry: RecentLink,
  storage: Storage | undefined = globalThis.localStorage,
): RecentLink[] {
  const current = readRecentLinks(storage);
  if (!isEntry(entry)) return current;

  const next = [entry, ...current.filter((item) => item.code !== entry.code)].slice(0, MAX_ITEMS);

  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return next;
  }
  return next;
}

export function clearRecentLinks(storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}
