import { beforeEach, describe, expect, it } from "vitest";
import { clearRecentLinks, readRecentLinks, saveRecentLink } from "./history";

function makeStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

const entry = (code: string, shortUrl: string) => ({
  code,
  shortUrl,
  url: `https://example.com/${code}`,
});

describe("recent links history", () => {
  let storage: ReturnType<typeof makeStorage>;

  beforeEach(() => {
    storage = makeStorage();
  });

  it("starts empty", () => {
    expect(readRecentLinks(storage)).toEqual([]);
  });

  it("adds a link and keeps the newest first", () => {
    saveRecentLink(entry("one", "https://sho.rt/one"), storage);
    saveRecentLink(entry("two", "https://sho.rt/two"), storage);
    expect(readRecentLinks(storage).map((item) => item.code)).toEqual(["two", "one"]);
  });

  it("replaces an entry with the same code", () => {
    saveRecentLink(entry("one", "old"), storage);
    saveRecentLink(entry("one", "new"), storage);
    expect(readRecentLinks(storage)).toEqual([entry("one", "new")]);
  });

  it("ignores invalid entries and truncates to ten items", () => {
    for (let index = 0; index < 12; index += 1) {
      saveRecentLink(entry(`code-${index}`, `https://sho.rt/${index}`), storage);
    }
    expect(readRecentLinks(storage)).toHaveLength(10);
    expect(saveRecentLink({ code: 1 } as never, storage)).toHaveLength(10);
  });

  it("ignores entries without a code or short URL", () => {
    expect(saveRecentLink({ code: "", shortUrl: "", url: "" }, storage)).toEqual([]);
    expect(readRecentLinks(storage)).toEqual([]);
  });

  it("clears the history", () => {
    saveRecentLink(entry("one", "url"), storage);
    clearRecentLinks(storage);
    expect(readRecentLinks(storage)).toEqual([]);
  });
});
