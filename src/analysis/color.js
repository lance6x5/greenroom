/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// sRGB (8-bit) to CIE L*a*b* (D65). Pure.

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const Xn = 0.95047;
const Zn = 1.08883;
const E = 216 / 24389;
const K = 24389 / 27;
/** @param {number} t */
const f = (t) => (t > E ? Math.cbrt(t) : (K * t + 16) / 116);

/**
 * @param {number} r @param {number} g @param {number} b 0–255
 * @returns {[number, number, number]} L* (0–100), a*, b*
 */
export function srgbToLab(r, g, b) {
  const R = LINEAR[r], G = LINEAR[g], B = LINEAR[b];
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / Xn;
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / Zn;
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** L* only, cheaper. @param {number} r @param {number} g @param {number} b */
export function lightness(r, g, b) {
  return 116 * f(0.2126729 * LINEAR[r] + 0.7151522 * LINEAR[g] + 0.072175 * LINEAR[b]) - 16;
}
