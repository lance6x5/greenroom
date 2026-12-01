/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { faceGeometry } from "../../src/analysis/face.js";
import { geometricCues, matrixToEuler, PoseCalibrator, headPose, cameraHeightCheck } from "../../src/analysis/pose.js";
import { THRESHOLDS } from "../../src/config/thresholds.js";
import { landmarks } from "./helpers/synthetic.js";

const cfg = THRESHOLDS.cameraHeight;
/** @param {number} pitchDeg @returns {any} */
const geo = (pitchDeg) => faceGeometry(landmarks({ pitchDeg }), 640, 480);

test("geometric pitch cue recovers the encoded pitch", () => {
  for (const p of [-20, -5, 0, 12]) assert.ok(Math.abs(geometricCues(geo(p)).pitch - p) < 0.01, String(p));
});

test("camera height: level passes, below eye level asks to raise the laptop", () => {
  assert.equal(cameraHeightCheck(0, cfg).level, "pass");
  const low = cameraHeightCheck(-20, cfg);
  assert.equal(low.level, "fail");
  assert.equal(low.data?.camera, "low");
  assert.equal(cameraHeightCheck(-11, cfg).level, "warn");
  const high = cameraHeightCheck(14, cfg);
  assert.equal(high.level, "warn");
  assert.equal(high.data?.camera, "high");
  assert.equal(cameraHeightCheck(25, cfg).level, "fail");
});

test("camera height from synthetic landmarks without a matrix", () => {
  const cal = new PoseCalibrator(cfg.signCheckMinDeg);
  const low = cameraHeightCheck(headPose(geo(-18), null, cal).pitchDeg, cfg);
  assert.equal(low.data?.camera, "low");
  assert.equal(low.level, "fail");
  assert.equal(cameraHeightCheck(headPose(geo(2), null, cal).pitchDeg, cfg).level, "pass");
});

/** Column-major rotation about x by a degrees, with a translation. @param {number} a */
function rotX(a) {
  const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, -50, 1];
}

test("matrixToEuler reads pitch from a column-major matrix", () => {
  const e = matrixToEuler(rotX(15));
  assert.ok(Math.abs(e.pitch - 15) < 1e-6);
  assert.ok(Math.abs(e.yaw) < 1e-6 && Math.abs(e.roll) < 1e-6);
});

test("calibrator flips the matrix pitch sign when the cue clearly disagrees", () => {
  const cal = new PoseCalibrator(cfg.signCheckMinDeg);
  // The matrix says +15 but the geometry says chin up (-15): trust the geometry's sign.
  const p = headPose(geo(-15), rotX(15), cal);
  assert.ok(p.pitchDeg < -14, String(p.pitchDeg));
  assert.equal(cal.flip.pitch, true);
  // Small angles don't vote, so the learned sign sticks.
  const q = headPose(geo(-2), rotX(3), cal);
  assert.ok(q.pitchDeg < 0);
});
