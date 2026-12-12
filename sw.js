/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// Offline support. Network first (so updates show up at once), falling back
// to the cache when offline. Same-origin GET requests only; every path is
// relative to this file, so it works at any sub-path (e.g. GitHub Pages).
const VERSION = "0.2.0";
const CACHE = `greenroom-${VERSION}`;
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon.svg",
  "fonts/limelight-latin-400-normal.woff",
  "fonts/figtree-latin-400-normal.woff2",
  "fonts/figtree-latin-600-normal.woff2",
  "fonts/figtree-latin-700-normal.woff2",
  "src/ui/styles.css",
  "src/app/main.js",
  "src/app/settings.js",
  "src/app/recorder.js",
  "src/audio/levels.js",
  "src/audio/mic.js",
  "src/analysis/color.js",
  "src/analysis/face.js",
  "src/analysis/frame.js",
  "src/analysis/framing.js",
  "src/analysis/lighting.js",
  "src/analysis/pose.js",
  "src/config/thresholds.js",
  "src/guidance/instructions.js",
  "src/ui/overlay.js",
  "src/vision/engine.js",
  "src/vision/models.js",
  "vendor/mediapipe/vision_bundle.mjs",
  "vendor/mediapipe/wasm/vision_wasm_internal.js",
  "vendor/mediapipe/wasm/vision_wasm_internal.wasm",
  "models/face_landmarker.task",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new URL(f, self.registration.scope).href))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("greenroom-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit ?? Response.error())),
  );
});
