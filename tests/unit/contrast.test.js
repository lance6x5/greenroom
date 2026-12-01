/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// WCAG AA (4.5:1) for the color pairs the page actually uses, read from styles.css.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../../src/ui/styles.css", import.meta.url), "utf8");
/** @param {string} name */
const token = (name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
  assert.ok(m, name);
  return m[1];
};
/** @param {string} hex */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** @param {string} a @param {string} b */
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test("text and status colors meet WCAG AA", () => {
  const white = "#FFFFFF";
  const pairs = [
    ["ink", "paper"], ["graphite", "paper"], ["graphite", white], ["accent", "paper"], ["accent", white],
    ["hold", white], ["hold", "paper"], ["stop", white], ["stop", "paper"],
    ["pass-on-dark", "ink"], ["hold-on-dark", "ink"], ["stop-on-dark", "ink"],
  ];
  for (const [a, b] of pairs) {
    const ca = a.startsWith("#") ? a : token(a);
    const cb = b.startsWith("#") ? b : token(b);
    assert.ok(ratio(ca, cb) >= 4.5, `${a} on ${b}: ${ratio(ca, cb).toFixed(2)}`);
  }
});
