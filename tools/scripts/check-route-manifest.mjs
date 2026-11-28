import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const appDir = path.join(root, "apps", "web", "src", "app");
const manifestPath = path.join(root, "apps", "web", "public", "manus-routes.json");
const ignoredDirectories = new Set(["api"]);
const ignoredFiles = new Set(["layout", "loading", "error", "not-found", "global-error", "template", "default"]);

function segmentToRoute(segment) {
  if (segment.startsWith("[[...") && segment.endsWith("]]")) {
    return `*${segment.slice(5, -2)}`;
  }
  if (segment.startsWith("[...") && segment.endsWith("]")) {
    return `*${segment.slice(4, -1)}`;
  }
  if (segment.startsWith("[") && segment.endsWith("]")) {
    return `:${segment.slice(1, -1)}`;
  }
  return segment;
}

function collectRoutes(directory, segments = []) {
  const routes = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name.startsWith("(") && entry.name.endsWith(")")) continue;
      if (entry.name.startsWith("_") || ignoredDirectories.has(entry.name)) continue;
      routes.push(...collectRoutes(path.join(directory, entry.name), [...segments, entry.name]));
      continue;
    }

    const match = entry.name.match(/^page\.(tsx?|jsx?)$/);
    if (!match) continue;
    const route = segments.length === 0
      ? "/"
      : `/${segments.map(segmentToRoute).join("/")}`;
    routes.push(route);
  }
  return routes;
}

function sortedUnique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

if (!fs.existsSync(appDir)) {
  console.error(`Route source directory not found: ${appDir}`);
  process.exit(1);
}
if (!fs.existsSync(manifestPath)) {
  console.error(`Route manifest not found: ${manifestPath}`);
  process.exit(1);
}

const sourceRoutes = sortedUnique(collectRoutes(appDir));
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const manifestRoutes = sortedUnique((manifest.routes ?? []).map((route) => route.path));
const missing = sourceRoutes.filter((route) => !manifestRoutes.includes(route));
const stale = manifestRoutes.filter((route) => !sourceRoutes.includes(route));

if (missing.length || stale.length) {
  console.error("Route manifest is out of sync with apps/web/src/app.");
  if (missing.length) console.error(`Missing from manifest:\n${missing.map((route) => `  + ${route}`).join("\n")}`);
  if (stale.length) console.error(`Stale manifest routes:\n${stale.map((route) => `  - ${route}`).join("\n")}`);
  process.exit(1);
}

console.log(`Route manifest is synchronized (${sourceRoutes.length} routes).`);
