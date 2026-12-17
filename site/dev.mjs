// Serves site/dist on this machine, and builds again when a source changes.

import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync, watch } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SITE);
const OUT = path.join(SITE, "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".wasm": "application/wasm" };

// The storyboards, where `pnpm --filter @dsc/site board` has written them, at /.board/.
const BOARD = path.join(SITE, ".board");

const build = () => spawnSync(process.execPath, [path.join(SITE, "build.mjs")], { stdio: "inherit" });
build();

let waiting;
const changed = () => {
  clearTimeout(waiting);
  waiting = setTimeout(build, 200);
};
for (const [dir, recursive] of [["docs", true], ["site/assets", false], ["site", false]]) {
  watch(path.join(ROOT, dir), { recursive }, (_, name) => !["dist", "node_modules", ".board"].includes(name) && changed());
}
for (const file of ["README.md", "CONTRIBUTING.md"]) watch(path.join(ROOT, file), changed);

const port = Number(process.env.PORT ?? 4321);
createServer((request, response) => {
  const asked = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  let file = asked.startsWith("/.board/") ? path.join(BOARD, path.normalize(asked.slice(7))) : path.join(OUT, path.normalize(asked));
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!asked.endsWith("/")) return response.writeHead(301, { location: `${asked}/` }).end();
    file = path.join(file, "index.html");
  }
  if (!existsSync(file)) return response.writeHead(404, { "content-type": TYPES[".html"] }).end(readFileSync(path.join(OUT, "404.html")));
  response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  createReadStream(file).pipe(response);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}/`));
