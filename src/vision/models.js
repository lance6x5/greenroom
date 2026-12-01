/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Loads the vendored MediaPipe bundle and creates the Face Landmarker, GPU
// first with CPU fallback. Everything is served from this origin.

/** Paths are relative to index.html (the document). */
export const VISION = Object.freeze({
  bundlePath: "vendor/mediapipe/vision_bundle.mjs",
  wasmBase: "vendor/mediapipe/wasm",
  faceModel: "models/face_landmarker.task",
  // Two faces, so a second person in view is noticed.
  numFaces: 2,
});

/** @typedef {typeof import("../../vendor/mediapipe/vision.d.ts")} VisionModule */
/** @typedef {import("../../vendor/mediapipe/vision.d.ts").FaceLandmarker} FaceLandmarker */
/** @typedef {"GPU" | "CPU"} Delegate */
/** @typedef {Awaited<ReturnType<VisionModule["FilesetResolver"]["forVisionTasks"]>>} WasmFileset */

/** @type {Promise<{ mp: VisionModule, fileset: WasmFileset }> | null} */
let runtime = null;

/** @param {string} p */
const fromDocument = (p) => new URL(p, document.baseURI).href;

function loadRuntime() {
  runtime ??= (async () => {
    const mp = /** @type {VisionModule} */ (await import(fromDocument(VISION.bundlePath)));
    const fileset = await mp.FilesetResolver.forVisionTasks(fromDocument(VISION.wasmBase));
    return { mp, fileset };
  })();
  return runtime;
}

/**
 * @param {"VIDEO" | "IMAGE"} runningMode
 * @param {Delegate} [prefer]
 * @returns {Promise<{ task: FaceLandmarker, delegate: Delegate }>}
 */
export async function createFaceLandmarker(runningMode, prefer = "GPU") {
  const { mp, fileset } = await loadRuntime();
  /** @param {Delegate} delegate */
  const create = (delegate) =>
    mp.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: fromDocument(VISION.faceModel), delegate },
      canvas: document.createElement("canvas"),
      runningMode,
      numFaces: VISION.numFaces,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
    });
  if (prefer === "GPU") {
    try {
      return { task: await create("GPU"), delegate: "GPU" };
    } catch (err) {
      console.warn("[greenroom] GPU delegate unavailable, using CPU", err);
    }
  }
  return { task: await create("CPU"), delegate: "CPU" };
}
