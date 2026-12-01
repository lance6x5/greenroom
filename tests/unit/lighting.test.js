/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { lightingStats, lightingChecks, backgroundEdgeDensity, backgroundCheck, personRegion } from "../../src/analysis/lighting.js";
import { srgbToLab } from "../../src/analysis/color.js";
import { THRESHOLDS } from "../../src/config/thresholds.js";
import { image } from "./helpers/synthetic.js";

const W = 160, H = 120;
const FACE = { x: 60, y: 30, width: 40, height: 50 };
/** @param {number} x @param {number} y */
const inFace = (x, y) => x >= FACE.x && x < FACE.x + FACE.width && y >= FACE.y && y < FACE.y + FACE.height;
/** @param {number} v */
const gray = (v) => [v, v, v];
/** @param {any} px */
const levels = (px) => {
  const s = lightingStats(px, FACE, THRESHOLDS.lighting.clipL);
  assert.ok(s);
  return Object.fromEntries(lightingChecks(s, THRESHOLDS.lighting).map((c) => [c.id, c]));
};

test("color: white is L* 100, black is 0", () => {
  assert.ok(Math.abs(srgbToLab(255, 255, 255)[0] - 100) < 0.01);
  assert.ok(Math.abs(srgbToLab(0, 0, 0)[0]) < 0.01);
});

test("a well-lit face on a mid background passes", () => {
  const c = levels(image(W, H, (x, y) => (inFace(x, y) ? [200, 160, 140] : gray(150))));
  for (const id of ["light-dark", "light-bright", "light-backlit", "light-even"]) assert.equal(c[id].level, "pass", id);
});

test("a dark face fails light-dark", () => {
  const c = levels(image(W, H, (x, y) => (inFace(x, y) ? gray(40) : gray(45))));
  assert.equal(c["light-dark"].level, "fail");
});

test("a blown-out face fails light-bright", () => {
  const c = levels(image(W, H, (x, y) => (inFace(x, y) ? gray(255) : gray(150))));
  assert.equal(c["light-bright"].level, "fail");
});

test("a bright window behind a mid face is backlit", () => {
  const c = levels(image(W, H, (x, y) => (inFace(x, y) ? gray(110) : gray(250))));
  assert.equal(c["light-backlit"].level, "fail");
  assert.equal(c["light-dark"].level, "pass");
});

test("one side in shadow: the darker side is named in the person's terms", () => {
  // The image-left half is dark: that's the person's right.
  const c = levels(image(W, H, (x, y) => (inFace(x, y) ? gray(x < FACE.x + FACE.width / 2 ? 90 : 200) : gray(150))));
  assert.equal(c["light-even"].level, "fail");
  assert.equal(c["light-even"].data?.darkerSide, "right");
});

test("busy background warns (never fails); a plain one passes", () => {
  const plain = image(W, H, () => gray(180));
  const busy = image(W, H, (x, y) => gray(((x >> 2) + (y >> 2)) % 2 ? 30 : 220));
  const dPlain = backgroundEdgeDensity(plain, FACE, THRESHOLDS.background.edgeGradient);
  const dBusy = backgroundEdgeDensity(busy, FACE, THRESHOLDS.background.edgeGradient);
  assert.equal(backgroundCheck(dPlain, THRESHOLDS.background).level, "pass");
  assert.equal(backgroundCheck(dBusy, THRESHOLDS.background).level, "warn");
  assert.equal(backgroundCheck(1, THRESHOLDS.background).level, "warn");
});

test("busy texture inside the person region is ignored", () => {
  const p = personRegion(FACE, H);
  const px = image(W, H, (x, y) => (x >= p.x && x < p.x + p.width && y >= p.y ? gray((x + y) % 2 ? 0 : 255) : gray(180)));
  const d = backgroundEdgeDensity(px, FACE, THRESHOLDS.background.edgeGradient);
  assert.equal(backgroundCheck(d, THRESHOLDS.background).level, "pass");
});
