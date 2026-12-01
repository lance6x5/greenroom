/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeFrame } from "../../src/analysis/frame.js";
import { PoseCalibrator } from "../../src/analysis/pose.js";
import { chooseInstruction } from "../../src/guidance/instructions.js";
import { landmarks, image } from "./helpers/synthetic.js";

const W = 320, H = 240;
const cal = () => new PoseCalibrator(6);

test("no face: the instruction asks you into view", () => {
  const r = analyzeFrame({ faces: [], width: W, height: H, calibrator: cal() });
  assert.match(chooseInstruction(r.checks).text, /Move into view/);
});

test("a good synthetic frame with pixels passes framing, height, lighting and background", () => {
  const lm = landmarks({ width: W, height: H });
  const px = image(W, H, () => [170, 150, 140]);
  const r = analyzeFrame({ faces: [{ landmarks: lm, matrix: null }], width: W, height: H, pixels: px, calibrator: cal() });
  const all = [...r.checks, ...r.sceneChecks];
  const ids = all.map((c) => c.id);
  for (const id of ["face-count", "framing-size", "framing-center", "framing-eyes", "camera-height", "light-dark", "light-backlit", "light-bright", "light-even", "background"]) {
    assert.ok(ids.includes(id), id);
  }
  assert.ok(all.every((c) => c.level === "pass"), JSON.stringify(all));
});

test("the largest face is the one analyzed; a second one warns", () => {
  const near = landmarks({ cx: 0.5, faceW: 0.24, width: W, height: H });
  const far = landmarks({ cx: 0.15, faceW: 0.08, faceH: 0.1, width: W, height: H });
  const r = analyzeFrame({ faces: [{ landmarks: far, matrix: null }, { landmarks: near, matrix: null }], width: W, height: H, calibrator: cal() });
  assert.equal(r.checks.find((c) => c.id === "face-count")?.level, "warn");
  assert.equal(r.checks.find((c) => c.id === "framing-center")?.level, "pass");
});

test("low camera: raise the laptop", () => {
  const lm = landmarks({ pitchDeg: -20, width: W, height: H });
  const r = analyzeFrame({ faces: [{ landmarks: lm, matrix: null }], width: W, height: H, calibrator: cal() });
  assert.match(chooseInstruction(r.checks).text, /Raise your laptop/);
});
