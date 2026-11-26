import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { createMockBackend } from "../../scripts/mock-backend.mjs";

const PORT = 4317;

describe("shorten flow against a real local backend", () => {
  let backend: ReturnType<typeof createMockBackend>;

  beforeAll(async () => {
    backend = createMockBackend();
    await new Promise<void>((resolve) => backend.server.listen(PORT, "127.0.0.1", resolve));
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => backend.server.close(resolve));
  });

  beforeEach(() => {
    window.localStorage.clear();
    backend.reset();
  });

  it("shortens a URL and redirects through the generated code", async () => {
    const { container } = render(
      <ThemeProvider attribute="class">
        <App />
      </ThemeProvider>,
    );

    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "example.com/a/very/long/path" },
    });
    fireEvent.click(container.querySelector(".send-button") as Element);

    await waitFor(() =>
      expect(screen.getAllByText(/https:\/\/sho\.rt\/x\d+/).length).toBeGreaterThan(0),
    );
    const shortUrl = screen.getAllByText(/https:\/\/sho\.rt\/x\d+/)[0];
    const code = shortUrl.textContent?.split("/").pop() as string;
    const original = "https://example.com/a/very/long/path";

    expect(backend.links.get(code)).toBe(original);

    const redirect = await fetch(`http://127.0.0.1:${PORT}/${code}`, {
      redirect: "manual",
    });
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get("location")).toBe(original);
  });
});
