import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Header from "./Header";

function renderHeader() {
  return render(
    <ThemeProvider attribute="class" storageKey="linkshort-theme">
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Header onProfileClick={vi.fn()} onPlansClick={vi.fn()} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("Header", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("linkshort-theme", "light");
  });

  it("toggles the color theme", () => {
    renderHeader();
    fireEvent.click(screen.getByRole("button", { name: "Alternar tema" }));
    expect(window.localStorage.getItem("linkshort-theme")).toBe("dark");
  });

  it("links to the API documentation", () => {
    renderHeader();
    expect(screen.getByRole("link", { name: /documentação da api/i })).toHaveAttribute(
      "href",
      "/api-docs",
    );
  });
});
