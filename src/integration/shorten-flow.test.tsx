import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { createApp } from "../../backend/src/app";
import { MemoryStore } from "../../backend/src/store";

const PORT = 4317;

describe("shorten flow against the real API", () => {
  let store: MemoryStore;
  let server: Awaited<ReturnType<typeof createApp>>;

  beforeAll(async () => {
    store = new MemoryStore();
    server = await createApp(store, { publicUrl: "https://sho.rt" });
    await server.listen({ port: PORT, host: "127.0.0.1" });
  });

  afterAll(async () => {
    await server.close();
  });

  beforeEach(() => {
    window.localStorage.clear();
    store.clear();
  });

  it("shortens a URL and redirects through the generated code", async () => {
    render(
      <ThemeProvider attribute="class">
        <App />
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "example.com/a/very/long/path" },
    });
    fireEvent.click(screen.getByRole("button", { name: /encurtar link/i }));

    const input = await screen.findByLabelText("Link encurtado");
    const shortUrl = (input as HTMLInputElement).value;
    const code = shortUrl.split("/").pop() as string;
    const original = "https://example.com/a/very/long/path";

    expect((await store.findByCode(code))?.url).toBe(original);

    const redirect = await fetch(`http://127.0.0.1:${PORT}/${code}`, {
      redirect: "manual",
    });
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get("location")).toBe(original);
  });
});
