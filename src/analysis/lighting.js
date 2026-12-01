/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Lighting and background metrics from RGBA pixels of the un-mirrored frame
// and the face box. Pure, so Node can test them on synthetic images.
import { lightness } from "./color.js";
import { gradeAbove, gradeBelow } from "../config/thresholds.js";

/**
 * @typedef {{ data: Uint8ClampedArray | Uint8Array, width: number, height: number }} Pixels RGBA
 * @typedef {{ x: number, y: number, width: number, height: number }} Box
 * @typedef {import("./framing.js").Check} Check
 */

/** @param {number} v @param {number} lo @param {number} hi */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * The inner face (cheeks, nose, forehead), avoiding hair and background at the edges.
 * @param {Box} face @returns {Box}
 */
export function innerFace(face) {
  return { x: face.x + face.width * 0.18, y: face.y + face.height * 0.05, width: face.width * 0.64, height: face.height * 0.85 };
}

/**
 * Where the person (head, hair, shoulders, body) probably is: the face box
 * widened and extended up for hair and down to the bottom of the frame.
 * @param {Box} face @param {number} height Frame height. @returns {Box}
 */
export function personRegion(face, height) {
  const x = face.x - face.width * 0.75;
  const y = face.y - face.height * 0.6;
  return { x, y, width: face.width * 2.5, height: height - y };
}

/** @param {Box} b @param {number} x @param {number} y */
const inBox = (b, x, y) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height;

/**
 * @param {Pixels} px
 * @param {Box} face Face box in the same pixels.
 * @param {number} clipL L* at or above which a pixel counts as blown out.
 * @param {number} [step] Sample every step-th pixel in each direction.
 */
export function lightingStats(px, face, clipL, step = 2) {
  const { data, width: w, height: h } = px;
  const inner = innerFace(face);
  const x0 = clamp(Math.floor(inner.x), 0, w), x1 = clamp(Math.ceil(inner.x + inner.width), 0, w);
  const y0 = clamp(Math.floor(inner.y), 0, h), y1 = clamp(Math.ceil(inner.y + inner.height), 0, h);
  const midX = (x0 + x1) / 2;
  let n = 0, sum = 0, clipped = 0, nL = 0, sumL = 0, nR = 0, sumR = 0;
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * w + x) * 4;
      const l = lightness(data[i], data[i + 1], data[i + 2]);
      n++;
      sum += l;
      if (l >= clipL) clipped++;
      if (x < midX) { nL++; sumL += l; } else { nR++; sumR += l; }
    }
  }
  const person = personRegion(face, h);
  let nB = 0, sumB = 0;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      if (inBox(person, x, y)) continue;
      const i = (y * w + x) * 4;
      nB++;
      sumB += lightness(data[i], data[i + 1], data[i + 2]);
    }
  }
  if (!n) return null;
  return {
    faceL: sum / n,
    clippedFraction: clipped / n,
    // Image left/right of the un-mirrored frame.
    imageLeftL: nL ? sumL / nL : sum / n,
    imageRightL: nR ? sumR / nR : sum / n,
    backgroundL: nB ? sumB / nB : null,
  };
}

/**
 * @param {NonNullable<ReturnType<typeof lightingStats>>} s
 * @param {typeof import("../config/thresholds.js").THRESHOLDS.lighting} cfg
 * @returns {Check[]}
 */
export function lightingChecks(s, cfg) {
  const diff = s.imageLeftL - s.imageRightL;
  return [
    { id: "light-dark", level: gradeBelow(s.faceL, cfg.dark), value: s.faceL },
    { id: "light-bright", level: gradeAbove(s.clippedFraction, cfg.clipped), value: s.clippedFraction },
    {
      id: "light-backlit",
      level: s.backgroundL == null ? "pass" : gradeAbove(s.backgroundL - s.faceL, cfg.backlit),
      value: s.backgroundL == null ? 0 : s.backgroundL - s.faceL,
    },
    {
      id: "light-even",
      level: gradeAbove(Math.abs(diff), cfg.uneven),
      value: diff,
      // Image-left is the person's right side.
      data: { darkerSide: diff < 0 ? "right" : "left" },
    },
  ];
}

/**
 * Share of background pixels on a strong luma edge: a rough "busy
 * background" estimate. Ignores the person region.
 * @param {Pixels} px @param {Box | null} face @param {number} edgeGradient
 */
export function backgroundEdgeDensity(px, face, edgeGradient) {
  const { data, width: w, height: h } = px;
  const person = face ? personRegion(face, h) : null;
  /** @param {number} x @param {number} y */
  const luma = (x, y) => {
    const i = (y * w + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };
  let n = 0, edges = 0;
  for (let y = 1; y < h - 1; y += 2) {
    for (let x = 1; x < w - 1; x += 2) {
      if (person && inBox(person, x, y)) continue;
      const g = Math.abs(luma(x + 1, y) - luma(x - 1, y)) + Math.abs(luma(x, y + 1) - luma(x, y - 1));
      n++;
      if (g > edgeGradient) edges++;
    }
  }
  return n ? edges / n : 0;
}

/**
 * Advisory: warns, never fails.
 * @param {number} density @param {typeof import("../config/thresholds.js").THRESHOLDS.background} cfg
 * @returns {Check}
 */
export function backgroundCheck(density, cfg) {
  return { id: "background", level: density > cfg.busy ? "warn" : "pass", value: density };
}
