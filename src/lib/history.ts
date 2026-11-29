export const RECENT_LINKS_KEY = "linkshort:recent";
const MAX_ITEMS = 10;

export interface RecentLink {
  code: string;
  shortUrl: string;
}

function resolveStorage(storage?: Storage): Storage | undefined {
  if (storage) return storage;
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function identity(entry: RecentLink): string {
  return entry.code || entry.shortUrl;
}

function isEntry(entry: unknown): entry is RecentLink {
  if (entry === null || typeof entry !== "object") return false;
  const item = entry as RecentLink;
  return (
    typeof item.code === "string" && typeof item.shortUrl === "string" && Boolean(identity(item))
  );
}

export function readRecentLinks(storage?: Storage): RecentLink[] {
  const target = resolveStorage(storage);
  try {
    const raw = target?.getItem(RECENT_LINKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveRecentLink(entry: RecentLink, storage?: Storage): RecentLink[] {
  const target = resolveStorage(storage);
  const current = readRecentLinks(target);
  if (!isEntry(entry)) return current;

  const next = [entry, ...current.filter((item) => identity(item) !== identity(entry))].slice(
    0,
    MAX_ITEMS,
  );

  try {
    target?.setItem(RECENT_LINKS_KEY, JSON.stringify(next));
  } catch {
    return next;
  }
  return next;
}

export function clearRecentLinks(storage?: Storage): boolean {
  const target = resolveStorage(storage);
  try {
    target?.removeItem(RECENT_LINKS_KEY);
    return true;
  } catch {
    return false;
  }
}
