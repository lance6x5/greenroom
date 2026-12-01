# Third-party notices

Greenroom bundles these files, unmodified, so it can run without downloading anything from anyone else:

| Files | What | License |
|---|---|---|
| `vendor/mediapipe/` | MediaPipe Tasks Vision 1.2.3 (`@mediapipe/tasks-vision`), Copyright Google LLC. https://mediapipe.dev | Apache License 2.0, in `vendor/mediapipe/LICENSE` |
| `models/face_landmarker.task` | MediaPipe Face Landmarker model, Google LLC | Apache License 2.0, per the MediaPipe model card |

`tests/unit/project.test.js` pins each file's SHA-256, so any change to them fails the tests.

The rest of Greenroom uses no third-party code, and is © 2026 Silverlight DevTech, all rights reserved; see `LICENSE`.
