/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// WCAG AA for the color pairs the page actually uses, read from styles.css,
// in both themes: the dark backstage look (the default) and the light programme.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../../src/ui/styles.css", import.meta.url), "utf8");

/** @param {string} block @returns {Record<string, string>} */
function tokens(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]));
}
const darkBlock = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
const lightBlock = /@media \(prefers-color-scheme: light\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
const dark = tokens(darkBlock);
const light = { ...dark, ...tokens(lightBlock) };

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

// Text (4.5:1).
const TEXT = [
  ["ink", "bg"], ["ink", "surface"], ["ink", "surface-sunk"], ["ink-muted", "surface"], ["ink-muted", "surface-sunk"],
  ["gold", "bg"], ["gold", "surface"], ["gold", "surface-sunk"],
  ["btn-ink", "btn-bg"], ["btn-ink", "btn-bg-hover"],
  ["cue-ink", "cue-bg"], ["cue-pass", "cue-bg"], ["cue-warn", "cue-bg"], ["cue-fail", "cue-bg"],
  ["pass", "ticket"], ["warn", "ticket"], ["fail", "ticket"], ["ticket-ink", "ticket"], ["ink-muted", "ticket"], ["gold", "ticket"],
  ["fail", "surface"], ["error-ink", "error-bg"],
  ["vu-ink", "vu-face"], ["vu-ink", "vu-face-warm"],
];
// Controls and meaningful graphics (3:1).
const UI = [["ui-border", "surface"], ["ui-border", "surface-sunk"], ["focus", "bg"], ["focus", "surface"], ["vu-needle", "vu-face"], ["vu-loud", "vu-face"], ["vu-floor", "vu-face"]];

for (const [name, theme] of /** @type {const} */ ([["dark", dark], ["light", light]])) {
  test(`${name} theme: text, status and control colors meet WCAG AA`, () => {
    assert.ok(Object.keys(theme).length > 20, `${name} tokens parsed`);
    for (const [pairs, min] of /** @type {const} */ ([[TEXT, 4.5], [UI, 3]])) {
      for (const [a, b] of pairs) {
        assert.ok(theme[a] && theme[b], `${name}: --${a} and --${b} exist`);
        const r = ratio(theme[a], theme[b]);
        assert.ok(r >= min, `${name}: ${a} on ${b}: ${r.toFixed(2)}`);
      }
    }
  });
}
