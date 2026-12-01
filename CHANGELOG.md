# Changelog

## 0.1.3 — 2026-12-01
- Every version is now tagged on GitHub (v0.1.3 and on) and has a release, so the version history is easy to browse.

## 0.1.2 — 2026-11-30
- Fix: the offline copy's cache version now follows the app version, so installed copies pick up updates.

## 0.1.1 — 2026-11-30
- Published online at https://lance6x5.github.io/greenroom/ (GitHub Pages), as well as running from this folder.
- The source is kept on GitHub and synced automatically after every change.

## 0.1.0 — 2026-11-30
- First version: a private check before a video call. Pick your camera and microphone, see yourself mirrored like a call app, and get one clear instruction at a time, most important first: framing (one face, centered, a good size, eyes about a third from the top), camera height (raise or lower the camera to eye level), lighting (too dark, washed out, backlit, uneven) and microphone (live meter, noise floor, speaking level from "testing, one, two, three", distortion). The background gets an optional note if it looks busy. A "Ready" summary shows when everything passes.
- An optional 5-second preview recording lets you see and hear yourself. It stays in memory and is thrown away unless you download it.
- Everything runs on your device: no network requests, nothing uploaded, and only your camera and microphone choice is remembered. Works offline after the first visit, and from a sub-path such as GitHub Pages.
- Tooling: unit tests, a type check and a headless-Chrome smoke test with a fake camera and microphone, all with Node built-ins only.
