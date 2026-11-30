import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "next-themes";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import spec from "../../docs/openapi.json";
import { API_URL } from "@/lib/api";

vi.mock("swagger-ui-react", () => ({
  default: ({ spec: doc }: { spec: { info: { title: string }; servers: { url: string }[] } }) => (
    <div data-testid="swagger">
      {doc.info.title} {doc.servers[0].url}
    </div>
  ),
}));

import ApiDocs from "./ApiDocs";

describe("ApiDocs", () => {
  it("renders the OpenAPI specification", () => {
    render(
      <ThemeProvider attribute="class">
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ApiDocs />
        </MemoryRouter>
      </ThemeProvider>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("API reference");
    expect(screen.getByTestId("swagger")).toHaveTextContent("encurtalink API");
    expect(screen.getByTestId("swagger")).toHaveTextContent(API_URL);
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("href", "/");
  });

  it("documents the create and resolve endpoints", () => {
    expect(spec.openapi).toBe("3.1.0");
    expect(Object.keys(spec.paths)).toEqual(["/api/links", "/{code}", "/api/health"]);
    expect(spec.paths["/api/links"].post.operationId).toBe("createLink");
    expect(spec.paths["/{code}"].get.parameters[0].name).toBe("code");
  });
});
