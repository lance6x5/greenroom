/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Runs the Face Landmarker on live video frames and turns the result into
// checks. Frames are drawn un-mirrored into a small canvas; nothing is kept.
import { THRESHOLDS } from "../config/thresholds.js";
import { createFaceLandmarker } from "./models.js";
import { analyzeFrame } from "../analysis/frame.js";
import { PoseCalibrator } from "../analysis/pose.js";

/** @typedef {import("../analysis/framing.js").Check} Check */

/** Long side of the analysis canvas, in pixels. */
const ANALYSIS_LONG_SIDE = 480;
/** Pixel metrics (lighting, background) are slower; run them this often. */
const SCENE_INTERVAL_MS = 400;

export class VisionEngine {
  constructor() {
    /** @type {import("./models.js").FaceLandmarker | null} */
    this.task = null;
    this.delegate = "";
    this.calibrator = new PoseCalibrator(THRESHOLDS.cameraHeight.signCheckMinDeg);
    this.canvas = document.createElement("canvas");
    this.ctx = /** @type {CanvasRenderingContext2D} */ (this.canvas.getContext("2d", { willReadFrequently: true }));
    this.lastTs = 0;
    this.lastSceneAt = -Infinity;
    /** @type {Check[]} */
    this.sceneChecks = [];
    this.frameMs = 0;
    /** @type {Promise<void> | null} */
    this.ready = null;
  }

  /** Load the model. Safe to call more than once. */
  load() {
    this.ready ??= createFaceLandmarker("VIDEO").then((r) => {
      this.task = r.task;
      this.delegate = r.delegate;
    });
    return this.ready;
  }

  /**
   * @param {HTMLVideoElement} video
   * @param {number} now performance.now()
   * @returns {{ checks: Check[], face: import("../analysis/face.js").FaceGeometry | null, width: number, height: number } | null}
   */
  analyze(video, now) {
    if (!this.task || !video.videoWidth || !video.videoHeight) return null;
    const s = Math.min(1, ANALYSIS_LONG_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * s));
    const height = Math.max(1, Math.round(video.videoHeight * s));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx.drawImage(video, 0, 0, width, height);
    // detectForVideo needs strictly increasing timestamps.
    const ts = Math.max(now, this.lastTs + 1);
    this.lastTs = ts;
    const t0 = performance.now();
    const r = this.task.detectForVideo(this.canvas, ts);
    this.frameMs = performance.now() - t0;
    const faces = r.faceLandmarks.map((landmarks, i) => ({
      landmarks,
      matrix: r.facialTransformationMatrixes?.[i]?.data ?? null,
    }));
    const doScene = now - this.lastSceneAt >= SCENE_INTERVAL_MS;
    const pixels = doScene ? this.ctx.getImageData(0, 0, width, height) : null;
    const result = analyzeFrame({ faces, width, height, pixels, calibrator: this.calibrator });
    if (doScene) {
      this.lastSceneAt = now;
      this.sceneChecks = result.sceneChecks;
    }
    const checks = result.face ? [...result.checks, ...this.sceneChecks] : result.checks;
    return { checks, face: result.face, width, height };
  }

  close() {
    this.task?.close();
    this.task = null;
    this.ready = null;
  }
}
