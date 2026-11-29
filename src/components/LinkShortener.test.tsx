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

vi.mock("qrcode", () => ({
  default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,QR") },
}));

const { shortenUrl } = await import("@/lib/api");

describe("LinkShortener", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it("shortens a URL and replaces the input with the short link", async () => {
    vi.mocked(shortenUrl).mockResolvedValue({
      code: "abc123",
      shortUrl: "https://sho.rt/abc123",
      url: "https://example.com/",
    });

    render(<LinkShortener />);
    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "example.com/path" },
    });
    fireEvent.click(screen.getByRole("button", { name: /encurtar link/i }));

    await waitFor(() =>
      expect(screen.getByLabelText("Link encurtado")).toHaveValue("https://sho.rt/abc123"),
    );
    expect(shortenUrl).toHaveBeenCalledWith({
      url: "https://example.com/path",
    });
    expect(screen.getByRole("button", { name: /copiar link encurtado/i })).toBeInTheDocument();
    expect(window.localStorage.getItem("linkshort:recent")).toContain("abc123");
  });

  it("does not call the API for an invalid URL", () => {
    render(<LinkShortener />);
    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "javascript:alert(1)" },
    });
    fireEvent.click(screen.getByRole("button", { name: /encurtar link/i }));
    expect(shortenUrl).not.toHaveBeenCalled();
  });

  it("opens a QR dialog with the short link and copy options", async () => {
    vi.mocked(shortenUrl).mockResolvedValue({
      code: "abc123",
      shortUrl: "https://sho.rt/abc123",
      url: "https://example.com/",
    });

    render(<LinkShortener />);
    fireEvent.change(screen.getByLabelText("URL longa"), {
      target: { value: "https://example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /gerar qr code/i }));

    expect(await screen.findByText("Link encurtado e QR Code")).toBeInTheDocument();
    expect(screen.getByAltText("QR Code")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /copiar link do qr code/i })).toBeInTheDocument();
  });
});
