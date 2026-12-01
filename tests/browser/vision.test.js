/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Loads the vendored Face Landmarker under the app's CSP and runs it on a
// synthetic image. No faces are involved.
import { test, assert, run, syntheticImage } from "./harness.js";
import { createFaceLandmarker } from "../../src/vision/models.js";

/** @type {Record<string, unknown>} */
const info = {};

test("face landmarker loads (VIDEO mode) and finds no face in a faceless image", async () => {
  const t0 = performance.now();
  const { task, delegate } = await createFaceLandmarker("VIDEO");
  info.delegate = delegate;
  info.loadMs = Math.round(performance.now() - t0);
  const t1 = performance.now();
  const r = task.detectForVideo(syntheticImage(640, 480), performance.now());
  info.frameMs = Math.round(performance.now() - t1);
  assert(Array.isArray(r.faceLandmarks) && r.faceLandmarks.length === 0, `faces: ${r.faceLandmarks?.length}`);
  task.close();
});

test("face landmarker also loads on the CPU fallback", async () => {
  const { task, delegate } = await createFaceLandmarker("IMAGE", "CPU");
  assert(delegate === "CPU", delegate);
  assert(task.detect(syntheticImage(320, 240)).faceLandmarks.length === 0, "unexpected face");
  task.close();
});

test("runtime info", () => JSON.stringify(info));

run();
