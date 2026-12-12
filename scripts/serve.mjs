/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// Local static server, Node built-ins only. Listens on this computer only;
// browsers treat localhost as secure, so the camera and microphone work.
//   node scripts/serve.mjs [--port=5184] [--open] [--base=/greenroom/]
// --base mounts the app at a sub-path, like GitHub Pages does, to check that
// every URL in the app is relative.
import http from "node:http";
import fs from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_PORT = 5184;

/** @type {Record<string, string>} */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
  ".md": "text/plain; charset=utf-8",
};

/**
 * @param {{ base?: string }} [opts] base: URL prefix the app is mounted at, "/" or like "/greenroom/".
 * @returns {http.RequestListener}
 */
export function handler({ base = "/" } = {}) {
  return (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname + "/" === base) {
      res.writeHead(301, { Location: base });
      return res.end();
    }
    if (!url.pathname.startsWith(base)) return send(res, 404, "Not found");
    let rel;
    try {
      rel = "/" + decodeURIComponent(url.pathname.slice(base.length));
    } catch {
      return send(res, 400, "Bad request");
    }
    const file = path.resolve(ROOT, "." + (rel.endsWith("/") ? rel + "index.html" : rel));
    const inside = path.relative(ROOT, file);
    const parts = inside.split(path.sep);
    // Stay inside the project and never serve dotfiles (.git, .cert, ...).
    if (inside.startsWith("..") || path.isAbsolute(inside) || parts.some((p) => p.startsWith("."))) {
      return send(res, 404, "Not found");
    }
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) return send(res, 404, "Not found");
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream",
        "Content-Length": stat.size,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      });
      fs.createReadStream(file).pipe(res);
    });
  };
}

/** @param {http.ServerResponse} res @param {number} code @param {string} body */
function send(res, code, body) {
  res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(body);
}

/**
 * @param {{ port?: number, host?: string, base?: string }} opts
 * @returns {Promise<http.Server>}
 */
export function startServer({ port = DEFAULT_PORT, host = "127.0.0.1", base = "/" } = {}) {
  const server = http.createServer(handler({ base }));
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolve(server));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const portArg = process.argv.find((a) => a.startsWith("--port="));
  const port = portArg ? Number(portArg.split("=")[1]) : process.env.PORT ? Number(process.env.PORT) : DEFAULT_PORT;
  const baseArg = process.argv.find((a) => a.startsWith("--base="));
  const base = baseArg ? `/${baseArg.split("=")[1].replace(/^\/+|\/+$/g, "")}/`.replace("//", "/") : "/";
  const url = `http://localhost:${port}${base}`;
  try {
    await startServer({ port, base });
  } catch (err) {
    if (/** @type {NodeJS.ErrnoException} */ (err).code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Greenroom may already be running at ${url}`);
      console.error(`To use another port: node scripts/serve.mjs --port=${port + 1}`);
      if (process.argv.includes("--open")) openBrowser(url);
    } else {
      console.error(err instanceof Error ? err.message : err);
    }
    process.exit(1);
  }
  console.log(`Greenroom is serving on this computer only: ${url}`);
  console.log("Ctrl+C to stop.");
  if (process.argv.includes("--open")) openBrowser(url);
}

/** Open the default browser, now that the server is listening. @param {string} url */
function openBrowser(url) {
  const [cmd, args] =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] :
    process.platform === "darwin" ? ["open", [url]] :
    ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {
    console.log(`Open ${url} in your browser.`);
  }).unref();
}
