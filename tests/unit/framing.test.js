/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { faceGeometry } from "../../src/analysis/face.js";
import { framingChecks, worst } from "../../src/analysis/framing.js";
import { THRESHOLDS } from "../../src/config/thresholds.js";
import { landmarks } from "./helpers/synthetic.js";

const W = 640, H = 480;
/** @param {object} o @param {number} [count] */
const run = (o, count = 1) => {
  const face = faceGeometry(landmarks(o), W, H);
  return Object.fromEntries(framingChecks(count, face, W, H, THRESHOLDS.framing).map((c) => [c.id, c]));
};

test("face geometry sorts irises and edges by image x", () => {
  const f = faceGeometry(landmarks({ cx: 0.4 }), W, H);
  assert.ok(f);
  assert.ok(f.irisImageLeft.x < f.irisImageRight.x);
  assert.ok(Math.abs(f.centerX - 0.4 * W) < 1e-6);
  assert.equal(faceGeometry([], W, H), null);
});

test("a well-framed face passes every framing check", () => {
  const c = run({});
  for (const id of ["face-count", "framing-size", "framing-center", "framing-eyes"]) assert.equal(c[id].level, "pass", id);
});

test("no face fails face-count and nothing else is graded", () => {
  const checks = framingChecks(0, null, W, H, THRESHOLDS.framing);
  assert.deepEqual(checks.map((c) => [c.id, c.level]), [["face-count", "fail"]]);
});

test("a second person warns", () => {
  assert.equal(run({}, 2)["face-count"].level, "warn");
});

test("head too small asks to come closer; too large asks to move back", () => {
  const small = run({ faceH: 0.1 })["framing-size"];
  assert.equal(small.level, "fail");
  assert.equal(small.data?.direction, "closer");
  const smallish = run({ faceH: 0.19 })["framing-size"];
  assert.equal(smallish.level, "warn");
  const big = run({ faceH: 0.7, eyeY: 0.4 })["framing-size"];
  assert.equal(big.level, "fail");
  assert.equal(big.data?.direction, "back");
});

test("off-center face: direction is in the person's terms (un-mirrored frame)", () => {
  // Image-left in the camera's frame is the person's right, so they move to their left.
  const left = run({ cx: 0.25 })["framing-center"];
  assert.equal(left.level, "fail");
  assert.equal(left.data?.move, "left");
  const right = run({ cx: 0.65 })["framing-center"];
  assert.equal(right.level, "warn");
  assert.equal(right.data?.move, "right");
});

test("eyes about a third from the top pass; too high or too low don't", () => {
  assert.equal(run({ eyeY: 0.33 })["framing-eyes"].level, "pass");
  const low = run({ eyeY: 0.6 })["framing-eyes"];
  assert.equal(low.level, "fail");
  assert.equal(low.data?.position, "low");
  const high = run({ eyeY: 0.2 })["framing-eyes"];
  assert.equal(high.level, "warn");
  assert.equal(high.data?.position, "high");
});

test("worst picks fail over warn over pass", () => {
  assert.equal(worst(["pass", "warn", "fail"]), "fail");
  assert.equal(worst(["pass", "warn"]), "warn");
  assert.equal(worst([]), "pass");
});
