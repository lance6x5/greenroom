# Greenroom

A private check before a video call. Before an interview or a meeting, Greenroom looks at your webcam
and listens to your microphone, then tells you, one fix at a time, how to look and sound your best.

© 2026 Silverlight DevTech. All rights reserved.

## What it checks

| Area | What it looks for | Example instruction |
|---|---|---|
| Framing | One face; centered; head a good size; eyes about a third from the top | "Move a little closer to the camera." |
| Camera height | Camera near eye level, from head pitch | "Raise your laptop a little, so the camera is at eye level." |
| Lighting | Face bright enough, not washed out, not backlit, even left and right | "The light behind you is brighter than your face…" |
| Background | Busy or cluttered background (edge density around you). Advisory only | "Your background looks busy… (Optional)" |
| Microphone | Live meter, noise floor, speaking level from a test sentence, distortion | "Say: \"Testing, one, two, three.\"" |

Each area shows pass (✓), check (!) or fix (×), on a ticket stub that's stamped when it passes, and the bulbs
round the mirror light up as the checks pass. The instruction line shows the most important fix first and
waits a moment before changing, so it doesn't flicker. When everything passes the curtains part on **You're on**.
Network quality is not tested.

You can record a 5-second preview to see and hear yourself as others will. It stays in memory, and it's
thrown away when you record again or leave the page, unless you press Download.

## Privacy

Everything runs in your browser tab. The face analysis (MediaPipe Face Landmarker) is bundled with the app,
and a Content-Security-Policy allows nothing but the app's own files. Greenroom makes no network requests to
anyone, uploads nothing, keeps no images or sound, and stores only which camera and microphone you picked
(in `localStorage`).

## Run it

**Use it online:** https://lance6x5.github.io/greenroom/

**Or run it on this computer:**

- Windows: double-click `start.cmd`. It uses Node.js if it's installed, otherwise PowerShell's built-in server.
- Mac or Linux: double-click `start.command` (or run `./start.command`).
- Any system with Node.js 22 or later: `node scripts/serve.mjs --open`

The app opens at http://localhost:5184/. Use another port with `--port=5185`. To try it the way GitHub Pages
serves it, from a sub-path: `node scripts/serve.mjs --base=/greenroom/` and open http://localhost:5184/greenroom/.

Opening `index.html` straight from the folder doesn't work: browsers block modules and the camera on `file://`.

Greenroom works in current Chrome, Edge, Firefox and Safari, on desktops first and on phones too.

## Test

No npm and no build step: everything uses Node built-ins.

```
node --test "tests/unit/**/*.test.js"   # unit tests: framing, camera height, lighting, audio, instructions, settings, project rules
node scripts/typecheck.mjs              # type check of the JSDoc types, using the TypeScript copy inside VS Code
node scripts/test-browser.mjs           # headless Chrome or Edge with a fake camera and microphone
```

The browser test loads the face model under the app's CSP, then runs the app with Chrome's fake camera and
microphone (at the root and from a `/greenroom/` sub-path at a phone size): the model loads, the mic meter
moves, the preview records and discards, no request leaves the origin, there are no 404s and no console
errors. Set `CHROME_PATH` to choose a browser.

The fake camera has no face in it, so the framing, camera-height and lighting verdicts are tested in the unit
tests with synthetic landmarks and pixels. Try it on yourself for the real thing.

## Publish on GitHub Pages

Every URL in the app is relative, the manifest's `start_url` and `scope` are `./`, the service worker is
registered as `sw.js`, and `.nojekyll` stops Jekyll from processing the files. Publish the repository root.
After changing app files, bump `VERSION` in `sw.js` (the tests check it matches `package.json`).

## Layout

```
index.html               the page, with the CSP
manifest.webmanifest     install metadata (relative paths)
sw.js                    offline support: network first, cache fallback
src/app/                 main.js (wiring), settings.js (device choice), recorder.js (preview)
src/analysis/            face geometry, framing, pose and camera height, lighting and background
src/audio/               levels.js (level, noise floor, speaking level, clipping), mic.js (Web Audio input)
src/guidance/            instruction priority, wording and hysteresis
src/vision/              MediaPipe loading (GPU, falling back to CPU) and the per-frame engine
src/config/thresholds.js every pass/warn/fail limit
src/ui/                  styles.css, overlay.js
fonts/                   Limelight and Figtree (SIL Open Font License); see THIRD-PARTY-NOTICES.md
vendor/, models/         MediaPipe and the face model, byte-for-byte; see THIRD-PARTY-NOTICES.md
scripts/                 serve.mjs, serve.ps1, typecheck.mjs, test-browser.mjs
tests/unit/, tests/browser/
```

See `DESIGN.md` for the look, and `LICENSE`.
