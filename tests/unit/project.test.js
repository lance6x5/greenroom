/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// Project rules: pinned vendored files, copyright headers, relative URLs
// (GitHub Pages serves the app from a sub-path), one CSP, no dependencies.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** @param {string} p */
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

/** First-party files, relative to the root. @param {string} dir @returns {string[]} */
function walk(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) return [".git", "vendor", "models", "node_modules", "dist", ".cert"].includes(e.name) ? [] : walk(rel);
    return [rel];
  });
}

const PINNED = {
  "vendor/mediapipe/vision_bundle.mjs": "fb0c02c296f44ce0cc324ba16bd646d8773eb4a7847db4019cc4d0430db7a9b5",
  "vendor/mediapipe/vision.d.ts": "01a6bb182a9a060d7adaad37f785747aefd81a703f781d078fc339a965f8568a",
  "vendor/mediapipe/wasm/vision_wasm_internal.js": "2aa5fd3fdd3d8208cd7587df0bb19fb6925c4ea16a76dd025aedc1f64d6a6309",
  "vendor/mediapipe/wasm/vision_wasm_internal.wasm": "225bc06c0f51a9cf31fea0e9e0b0243e9e01fb5ef332cc1a7fa6656dbdfdaabf",
  "models/face_landmarker.task": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
  "fonts/limelight-latin-400-normal.woff": "a8bbe5044292690489165012f1544ef48f200967eaeb7448f79acd9bf0950d40",
  "fonts/figtree-latin-400-normal.woff2": "6bb15b2794673fdf34d6cb3967ef43fc455b0cfc45edb8b60c771ad059ebdc8e",
  "fonts/figtree-latin-600-normal.woff2": "68a672ca99ef4eaa642d689724e3b97b5915353486f863f592761e7f5b005835",
  "fonts/figtree-latin-700-normal.woff2": "857266a2584328c75970bcb4f156b9cc0ac7ac755e9c360680724fff2ce84cc3",
};

test("vendored MediaPipe files, the model and the fonts match their pinned SHA-256", () => {
  for (const [file, hash] of Object.entries(PINNED)) {
    const got = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, file))).digest("hex");
    assert.equal(got, hash, file);
  }
});

test("every first-party source file starts with the copyright header", () => {
  const exts = /\.(js|mjs|css|html|ps1|cmd|command|svg)$/;
  const files = walk(".").filter((f) => exts.test(f) || f === ".gitignore" || f === ".gitattributes");
  assert.ok(files.length > 20, String(files.length));
  for (const f of files) {
    const head = read(f).split(/\r?\n/).slice(0, 3).join("\n");
    assert.match(head, /Greenroom · © 2026 Silverlight DevTech\. All rights reserved\./, f);
  }
});

test("no stray product or personal names in first-party files", () => {
  // Built from pieces so this file doesn't match itself.
  const banned = new RegExp(["r" + "²", "r" + "2", "raj" + "at", "raj" + "an", "r-" + "squared"].join("|"), "i");
  for (const f of walk(".")) {
    if (/\.(png|wasm|task|woff2?)$/.test(f)) continue;
    assert.doesNotMatch(read(f), banned, f);
  }
});

test("all app URLs are relative, so the app works from a sub-path", () => {
  const files = ["index.html", "manifest.webmanifest", "sw.js", "src/ui/styles.css", ...walk("src").filter((f) => f.endsWith(".js"))];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, /(?:href|src)="\/(?!\/)/, `${f}: root-relative href/src`);
    assert.doesNotMatch(text, /url\(\s*["']?\//, `${f}: root-relative CSS url()`);
    assert.doesNotMatch(text, /["'`]\/(?:vendor|models|src|icons|sw\.js|index\.html)/, `${f}: root-relative path`);
    assert.doesNotMatch(text, /https?:\/\/(?!localhost)[a-z]/i, `${f}: absolute URL`);
  }
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.match(read("src/app/main.js"), /serviceWorker\.register\("sw\.js"\)/);
  assert.ok(fs.existsSync(path.join(ROOT, ".nojekyll")), ".nojekyll");
});

test("the app and the vision test page share one CSP: self only, wasm allowed", () => {
  const csp = (/** @type {string} */ html) => /Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];
  const app = csp(read("index.html"));
  assert.ok(app);
  assert.equal(csp(read("tests/browser/vision.html")), app);
  assert.match(app, /default-src 'self'/);
  assert.match(app, /'wasm-unsafe-eval'/);
  assert.match(app, /connect-src 'self' blob:/);
  assert.doesNotMatch(app, /https?:|\*/);
});

test("the service worker caches every app module", () => {
  const sw = read("sw.js");
  for (const f of walk("src").filter((x) => /\.(js|css)$/.test(x))) assert.ok(sw.includes(`"${f}"`), f);
  const pkg = JSON.parse(read("package.json"));
  assert.match(sw, new RegExp(`VERSION = "${pkg.version.replace(/\./g, "\\.")}"`));
});

test("package.json: private, unlicensed, no dependencies", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "greenroom");
  assert.equal(pkg.private, true);
  assert.equal(pkg.type, "module");
  assert.equal(pkg.license, "UNLICENSED");
  assert.equal(pkg.author, "Silverlight DevTech");
  for (const k of ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]) assert.equal(pkg[k], undefined, k);
});

test("the changelog's latest version matches package.json", () => {
  const top = /^## (\d+\.\d+\.\d+) — \d{4}-\d{2}-\d{2}$/m.exec(read("CHANGELOG.md"));
  assert.ok(top);
  assert.equal(top[1], JSON.parse(read("package.json")).version);
});
