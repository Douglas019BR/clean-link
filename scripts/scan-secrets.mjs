import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const skippedDirs = new Set([".git", "dist", "node_modules", "coverage"]);
const scannedExtensions = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".html",
  ".env",
  ".example",
  ".md",
]);
const rules = [
  { name: "aws-access-key", pattern: /AKIA[0-9A-Z]{16}/g },
  { name: "google-api-key", pattern: /AIza[0-9A-Za-z_-]{35}/g },
  { name: "github-token", pattern: /ghp_[A-Za-z0-9]{36}/g },
  { name: "github-fine-token", pattern: /github_pat_[A-Za-z0-9_]{22,}/g },
  { name: "slack-token", pattern: /xox[baprs]-[A-Za-z0-9-]{10,}/g },
  {
    name: "jwt",
    pattern: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
  },
  {
    name: "private-key",
    pattern: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    name: "credential-assignment",
    pattern: /(?:api[_-]?key|secret|password|passwd|access[_-]?token)\s*[:=]\s*['"][^'"]{8,}['"]/gi,
  },
];

function collect(dir) {
  const paths = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skippedDirs.has(entry.name)) {
        paths.push(...collect(join(dir, entry.name)));
      }
      continue;
    }
    const dot = entry.name.lastIndexOf(".");
    const extension = dot === -1 ? "" : entry.name.slice(dot);
    if (scannedExtensions.has(extension) || entry.name.startsWith(".env")) {
      paths.push(join(dir, entry.name));
    }
  }
  return paths;
}

const findings = [];
for (const file of collect(root)) {
  const content = readFileSync(file, "utf8");
  for (const { name, pattern } of rules) {
    pattern.lastIndex = 0;
    for (const match of content.matchAll(pattern)) {
      const line = content.slice(0, match.index).split("\n").length;
      findings.push(`${relative(root, file)}:${line} ${name}`);
    }
  }
}

if (findings.length > 0) {
  console.error("Potential secrets found:");
  for (const finding of findings) console.error(`  ${finding}`);
  process.exitCode = 1;
} else {
  console.log("Secret scan passed: no credential patterns found.");
}
