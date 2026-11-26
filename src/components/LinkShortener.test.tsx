import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LinkShortener from "./LinkShortener";

vi.mock("@/lib/api", () => ({
  shortenUrl: vi.fn(),
  resolvedShortUrl: vi.fn((data) => data.shortUrl || `https://sho.rt/${data.code}`),
  API_URL: "http://localhost:8000",
  PUBLIC_URL: "https://sho.rt",
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

const { shortenUrl } = await import("@/lib/api");

describe("LinkShortener", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it("shortens a normalized URL and shows the result", async () => {
    vi.mocked(shortenUrl).mockResolvedValue({
      code: "abc123",
      shortUrl: "https://sho.rt/abc123",
      url: "https://example.com/",
    });

    const { container } = render(<LinkShortener />);
    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "example.com/path" },
    });
    fireEvent.click(container.querySelector(".send-button") as Element);

    await waitFor(() =>
      expect(screen.getAllByText("https://sho.rt/abc123").length).toBeGreaterThan(0),
    );
    expect(shortenUrl).toHaveBeenCalledWith({
      url: "https://example.com/path",
    });
    expect(window.localStorage.getItem("linkshort:recent")).toContain("abc123");
  });

  it("does not call the API for an invalid URL", () => {
    const { container } = render(<LinkShortener />);
    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(container.querySelector(".send-button") as Element);
    expect(shortenUrl).not.toHaveBeenCalled();
  });
});
