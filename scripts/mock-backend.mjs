import { createServer } from "node:http";

const RESERVED_ALIASES = new Set(["api", "api-docs", "assets"]);
const ALIAS_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

function normalizeTarget(value) {
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) {
    return null;
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function createMockBackend() {
  const links = new Map();
  let nextId = 1;

  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Idempotency-Key");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    let pathname;
    try {
      pathname = new URL(req.url, "http://localhost").pathname;
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }

    if (req.method === "POST" && pathname === "/api/links") {
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
      });
      req.on("end", () => {
        let body = {};
        try {
          body = JSON.parse(raw);
        } catch {
          body = {};
        }

        const target = normalizeTarget(body?.url);
        if (!target) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ detail: "A valid http(s) url is required" }));
          return;
        }

        const alias = body?.alias;
        if (alias !== undefined && alias !== "") {
          if (
            typeof alias !== "string" ||
            !ALIAS_PATTERN.test(alias) ||
            RESERVED_ALIASES.has(alias)
          ) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ detail: "Invalid alias" }));
            return;
          }
        }

        let code = alias && alias !== "" ? alias : `x${String(nextId++).padStart(3, "0")}`;
        if (!alias || alias === "") {
          while (links.has(code)) {
            code = `x${String(nextId++).padStart(3, "0")}`;
          }
        }

        if (links.has(code)) {
          res.writeHead(409, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ detail: "Alias already in use" }));
          return;
        }

        links.set(code, target);
        res.writeHead(201, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ code, url: target }));
      });
      return;
    }

    const match = pathname.match(/^\/([A-Za-z0-9_-]{3,32})$/);
    if (req.method === "GET" && match && links.has(match[1])) {
      res.writeHead(302, { Location: links.get(match[1]) });
      res.end();
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "Not found" }));
  });

  function reset() {
    links.clear();
    nextId = 1;
  }

  return { server, links, reset };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;

if (isMain) {
  const port = Number(process.env.PORT || 8000);
  const { server } = createMockBackend();
  server.listen(port, process.env.HOST || "127.0.0.1", () => {
    console.log(`Mock backend listening on http://127.0.0.1:${port}`);
  });
}
