import { useTheme } from "next-themes";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";
import spec from "../../docs/openapi.json";
import "./swagger-dark.css";

const ApiDocs = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container mx-auto px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold">API reference</h1>
        <div
          className={`rounded-lg overflow-hidden ${isDark ? "swagger-dark border border-border" : "bg-white"}`}
        >
          <SwaggerUI spec={spec} />
        </div>
      </div>
    </div>
  );
};

export default ApiDocs;
