# Changelog

## 0.2.0 — 2026-12-11
- A new look: backstage at an Art Deco theatre. The dark theme (the main one) is deep theatre green and black with marquee gold and cream lettering; with a light system setting you get a cream theatre programme printed in green ink with gold rules. Headings use the Art Deco face Limelight and the rest uses Figtree, both bundled with the app, so nothing is downloaded.
- Your camera sits in a dressing-room mirror ringed with round bulbs. The bulbs light up, one after another, as the checks pass.
- The checks are a strip of ticket stubs: each one shows its icon and a word, and is stamped "Passed" (with the stub torn a little) when it's done.
- The microphone level is a stage VU meter with a needle, a red loud zone, a peak lamp and a green mark for the noise floor.
- When everything passes, the curtains part on "You're on".
- The start page is laid out like a theatre programme, with each check as an act. Every check still works the same way, with the same instructions, keyboard use and saved camera and microphone choice. Animations stay off if your system asks for reduced motion.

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
