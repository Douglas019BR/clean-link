import { useTheme } from "next-themes";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";
import spec from "../../docs/openapi.json";
import { API_URL } from "@/lib/api";
import Header from "@/components/Header";
import "./swagger-dark.css";

const configuredSpec = {
  ...spec,
  servers: [{ url: API_URL, description: "Configured backend" }],
};

const ApiDocs = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="container mx-auto px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold">API reference</h1>
        <div
          className={`rounded-lg overflow-hidden ${isDark ? "swagger-dark border border-border" : "bg-white"}`}
        >
          <SwaggerUI spec={configuredSpec} />
        </div>
      </div>
    </div>
  );
};

export default ApiDocs;
