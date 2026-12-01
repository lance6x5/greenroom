/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Turns one video frame's face landmarks (and, now and then, its pixels)
// into checks. Pure apart from the pose calibrator's learned signs.
import { THRESHOLDS } from "../config/thresholds.js";
import { faceGeometry } from "./face.js";
import { framingChecks } from "./framing.js";
import { headPose, cameraHeightCheck } from "./pose.js";
import { lightingStats, lightingChecks, backgroundEdgeDensity, backgroundCheck } from "./lighting.js";

/**
 * @typedef {{ landmarks: import("./face.js").Landmark[], matrix: ArrayLike<number> | null }} RawFace
 * @typedef {import("./framing.js").Check} Check
 */

/**
 * @param {{
 *   faces: RawFace[], width: number, height: number,
 *   pixels?: import("./lighting.js").Pixels | null,
 *   calibrator: import("./pose.js").PoseCalibrator,
 *   thresholds?: typeof THRESHOLDS,
 * }} input
 */
export function analyzeFrame({ faces, width, height, pixels = null, calibrator, thresholds = THRESHOLDS }) {
  // The largest face is the person at the computer.
  const geos = faces
    .map((f) => ({ raw: f, geo: faceGeometry(f.landmarks, width, height) }))
    .filter((g) => g.geo != null)
    .sort((a, b) => /** @type {any} */ (b.geo).faceWidth - /** @type {any} */ (a.geo).faceWidth);
  const main = geos[0] ?? null;
  const face = main?.geo ?? null;
  /** @type {Check[]} */
  const checks = framingChecks(geos.length, face, width, height, thresholds.framing);
  let pose = null;
  /** @type {Check[]} */
  const sceneChecks = [];
  if (face && main) {
    pose = headPose(face, main.raw.matrix, calibrator);
    checks.push(cameraHeightCheck(pose.pitchDeg, thresholds.cameraHeight));
    if (pixels) {
      const stats = lightingStats(pixels, face.box, thresholds.lighting.clipL);
      if (stats) sceneChecks.push(...lightingChecks(stats, thresholds.lighting));
      sceneChecks.push(backgroundCheck(backgroundEdgeDensity(pixels, face.box, thresholds.background.edgeGradient), thresholds.background));
    }
  }
  return { checks, sceneChecks, face, pose };
}
