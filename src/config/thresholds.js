/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Every pass/warn/fail limit in one place. A band is [passLimit, failLimit]:
// within passLimit passes, beyond failLimit fails, in between warns.

export const THRESHOLDS = Object.freeze({
  framing: {
    // Head height (crown to chin) as a fraction of the frame height. A call
    // looks best head-and-shoulders: roughly 35–55 % of the frame.
    headMin: { pass: 0.28, fail: 0.18 },
    headMax: { pass: 0.62, fail: 0.8 },
    // Face center's horizontal distance from the frame center, as a fraction of the frame width.
    centerOffset: { pass: 0.1, fail: 0.2 },
    // Eye line from the top, as a fraction of the frame height. About a third is ideal.
    eyesHigh: { pass: 0.26, fail: 0.16 },
    eyesLow: { pass: 0.46, fail: 0.56 },
    // Landmark 10 sits at the top of the forehead; the crown is above it by
    // about this fraction of the forehead-to-chin distance.
    crownAboveForehead: 0.22,
  },
  cameraHeight: {
    // Head pitch relative to the camera, degrees, chin-down positive. A camera
    // below eye level sees the face from below (negative pitch).
    low: { pass: 8, fail: 15 },
    high: { pass: 10, fail: 18 },
    // Pose cross-check: both the matrix and the cue must exceed this to vote on a sign.
    signCheckMinDeg: 6,
  },
  lighting: {
    // Mean L* (0–100) of the face.
    dark: { pass: 45, fail: 32 },
    // Share of face pixels at L* ≥ clipL (blown out).
    clipL: 96,
    clipped: { pass: 0.06, fail: 0.18 },
    // Background L* minus face L*: a bright window behind you.
    backlit: { pass: 15, fail: 28 },
    // |left − right| face-half L*.
    uneven: { pass: 12, fail: 22 },
  },
  background: {
    // Luma gradient (|dx| + |dy|, 0–510) above which a pixel counts as an edge.
    edgeGradient: 48,
    // Share of background pixels that are edges. Advisory only, so it can warn but never fail.
    busy: 0.11,
  },
  audio: {
    // Below this RMS (dBFS) over a couple of seconds, the mic is sending silence (muted or dead).
    silentDb: -85,
    silentAfterMs: 2500,
    // Noise floor (quiet-frame RMS, dBFS).
    noise: { pass: -50, fail: -38 },
    // A frame is speech when it's this far above the floor (and above speechMinDb).
    speechAboveFloorDb: 12,
    speechMinDb: -55,
    // Speaking level (dBFS, loud-percentile RMS of speech frames).
    quiet: { pass: -30, fail: -40 },
    loudDb: -8,
    // A sample at or above this magnitude counts as clipped.
    clipSample: 0.985,
    // Share of samples in one frame that must be clipped to count as a clip event.
    clipFrameFraction: 0.002,
    clipHoldMs: 3000,
    // Enough speech frames to judge the level (at ~20 frames/s, about 1 s of talking).
    speechFramesNeeded: 20,
    floorWindowMs: 6000,
    speechWindowMs: 8000,
  },
  // A new instruction must stay the top choice this long before it's shown.
  instructionHoldMs: 900,
  // A check chip changes level only after the new level has held this long.
  chipHoldMs: 600,
});

/** @typedef {"pass" | "warn" | "fail"} Level */

/**
 * Grade "smaller is better": ≤ pass passes, > fail fails.
 * @param {number} v @param {{ pass: number, fail: number }} band @returns {Level}
 */
export function gradeAbove(v, band) {
  if (v <= band.pass) return "pass";
  if (v > band.fail) return "fail";
  return "warn";
}

/**
 * Grade "bigger is better": ≥ pass passes, < fail fails.
 * @param {number} v @param {{ pass: number, fail: number }} band @returns {Level}
 */
export function gradeBelow(v, band) {
  if (v >= band.pass) return "pass";
  if (v < band.fail) return "fail";
  return "warn";
}
