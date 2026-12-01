/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// Synthetic landmarks and images for unit tests. No real faces.
import { LANDMARKS } from "../../../src/analysis/face.js";

/**
 * 478 normalized landmarks for a frontal face.
 * @param {{ cx?: number, eyeY?: number, faceH?: number, faceW?: number, pitchDeg?: number }} o
 *   cx: face center x (0–1); eyeY: eye line (0–1); faceH: forehead-to-chin
 *   height (0–1 of frame height); faceW: face width (0–1 of frame width);
 *   pitchDeg: chin-down positive, encoded as a z difference.
 */
export function landmarks({ cx = 0.5, eyeY = 0.36, faceH = 0.32, faceW = 0.24, pitchDeg = 0, width = 640, height = 480 } = {}) {
  const lm = Array.from({ length: 478 }, () => ({ x: cx, y: eyeY, z: 0 }));
  // Forehead landmark is ~40 % of the face height above the eyes.
  const foreheadY = eyeY - faceH * 0.4;
  const chinY = foreheadY + faceH;
  lm[LANDMARKS.forehead] = { x: cx, y: foreheadY, z: 0 };
  // z is on the x scale: dz (in pixels) = tan(pitch) * dy (pixels).
  const dyPx = faceH * height;
  lm[LANDMARKS.chin] = { x: cx, y: chinY, z: (Math.tan((pitchDeg * Math.PI) / 180) * dyPx) / width };
  lm[LANDMARKS.irisA] = { x: cx - faceW * 0.2, y: eyeY, z: 0 };
  lm[LANDMARKS.irisB] = { x: cx + faceW * 0.2, y: eyeY, z: 0 };
  lm[LANDMARKS.faceEdgeA] = { x: cx - faceW / 2, y: eyeY + 0.02, z: 0 };
  lm[LANDMARKS.faceEdgeB] = { x: cx + faceW / 2, y: eyeY + 0.02, z: 0 };
  lm[LANDMARKS.noseTip] = { x: cx, y: eyeY + faceH * 0.25, z: -0.05 };
  return lm;
}

/**
 * RGBA image filled by a function of (x, y) → [r, g, b].
 * @param {number} w @param {number} h @param {(x: number, y: number) => number[]} fn
 */
export function image(w, h, fn) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = fn(x, y);
      const i = (y * w + x) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  return { data, width: w, height: h };
}

/** A sine tone. @param {number} amp @param {number} n @param {number} [freq] cycles per frame */
export function tone(amp, n = 1024, freq = 20) {
  return Float32Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / n));
}

/** Deterministic white-ish noise. @param {number} amp @param {number} n @param {number} seed */
export function noise(amp, n = 1024, seed = 1) {
  let s = seed;
  return Float32Array.from({ length: n }, () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return amp * ((s / 2147483648) * 2 - 1);
  });
}
