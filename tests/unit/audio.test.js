/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { rms, peak, toDb, clippedFraction, percentile, MicAnalyzer, meterFraction } from "../../src/audio/levels.js";
import { THRESHOLDS } from "../../src/config/thresholds.js";
import { tone, noise } from "./helpers/synthetic.js";

const cfg = THRESHOLDS.audio;
const FRAME_MS = 50;
/** @param {any[]} checks @returns {Record<string, any>} */
const byId = (checks) => Object.fromEntries(checks.map((c) => [c.id, c]));
/** @param {Float32Array} s */
const hardClip = (s) => s.map((v) => Math.max(-1, Math.min(1, v)));

test("rms and peak of a sine; dBFS conversion", () => {
  const s = tone(0.5);
  assert.ok(Math.abs(rms(s) - 0.5 / Math.SQRT2) < 1e-3);
  assert.ok(Math.abs(peak(s) - 0.5) < 1e-3);
  assert.ok(Math.abs(toDb(1)) < 1e-9);
  assert.ok(Math.abs(toDb(0.1) + 20) < 1e-9);
  assert.equal(toDb(0), -120);
});

test("clipping fraction counts samples at full scale", () => {
  assert.ok(clippedFraction(hardClip(tone(1.5)), cfg.clipSample) > 0.3);
  assert.equal(clippedFraction(tone(0.5), cfg.clipSample), 0);
});

test("percentile, nearest rank", () => {
  assert.equal(percentile([5, 1, 3, 2, 4], 0), 1);
  assert.equal(percentile([5, 1, 3, 2, 4], 0.5), 3);
  assert.equal(percentile([5, 1, 3, 2, 4], 1), 5);
  assert.ok(Number.isNaN(percentile([], 0.5)));
});

test("meter maps -60…0 dB to 0…1", () => {
  assert.equal(meterFraction(-80), 0);
  assert.equal(meterFraction(-30), 0.5);
  assert.equal(meterFraction(3), 1);
});

/**
 * Feed `frames` frames from `gen(i)`, 50 ms apart.
 * @param {MicAnalyzer} m @param {number} frames @param {(i: number) => Float32Array} gen @param {number} [t0]
 */
function feed(m, frames, gen, t0 = 0) {
  let t = t0;
  for (let i = 0; i < frames; i++, t += FRAME_MS) m.update(gen(i), t);
  return t;
}

test("before any audio, the mic is missing", () => {
  assert.equal(new MicAnalyzer(cfg).checks(0)[0].id, "mic-none");
});

test("digital silence for a few seconds: the mic is silent (muted)", () => {
  const m = new MicAnalyzer(cfg);
  const t = feed(m, 80, () => new Float32Array(1024));
  assert.equal(byId(m.checks(t))["mic-silent"].level, "fail");
});

test("quiet room, then speech: low noise floor, speaking level measured", () => {
  const m = new MicAnalyzer(cfg);
  let t = feed(m, 40, (i) => noise(0.001, 1024, i + 1)); // about -65 dBFS
  let c = byId(m.checks(t));
  assert.equal(c["mic-silent"].level, "pass");
  assert.equal(c["mic-noise"].level, "pass");
  assert.equal(c["mic-test"].level, "warn"); // still waiting for the test sentence
  t = feed(m, 30, () => tone(0.2), t); // about -17 dBFS
  c = byId(m.checks(t));
  assert.equal(c["mic-test"], undefined);
  assert.equal(c["mic-level"].level, "pass");
  assert.ok(Math.abs(/** @type {number} */ (m.speechDb) - toDb(0.2 / Math.SQRT2)) < 0.5);
});

test("quiet speech fails mic-level; very loud speech warns", () => {
  const m = new MicAnalyzer(cfg);
  let t = feed(m, 40, (i) => noise(0.0003, 1024, i + 1));
  t = feed(m, 30, () => tone(0.01), t); // about -43 dBFS
  const c = byId(m.checks(t))["mic-level"];
  assert.equal(c.level, "fail");
  assert.equal(c.data.direction, "quiet");
  const l = new MicAnalyzer(cfg);
  let t2 = feed(l, 40, (i) => noise(0.001, 1024, i + 1));
  t2 = feed(l, 30, () => tone(0.8), t2); // about -5 dBFS, no clipping
  const d = byId(l.checks(t2))["mic-level"];
  assert.equal(d.level, "warn");
  assert.equal(d.data.direction, "loud");
});

test("a noisy room warns or fails on the noise floor", () => {
  const m = new MicAnalyzer(cfg);
  const t = feed(m, 60, (i) => noise(0.03, 1024, i + 7)); // about -35 dBFS
  assert.equal(byId(m.checks(t))["mic-noise"].level, "fail");
  const w = new MicAnalyzer(cfg);
  const t2 = feed(w, 60, (i) => noise(0.008, 1024, i + 7)); // about -47 dBFS
  assert.equal(byId(w.checks(t2))["mic-noise"].level, "warn");
});

test("clipping fails, then clears after the hold time", () => {
  const m = new MicAnalyzer(cfg);
  let t = feed(m, 20, (i) => noise(0.001, 1024, i + 1));
  t = feed(m, 2, () => hardClip(tone(2)), t);
  assert.equal(byId(m.checks(t))["mic-clip"].level, "fail");
  t = feed(m, Math.ceil(cfg.clipHoldMs / FRAME_MS) + 2, (i) => noise(0.001, 1024, i + 99), t);
  assert.equal(byId(m.checks(t))["mic-clip"].level, "pass");
});

test("resetSpeech starts a new voice test", () => {
  const m = new MicAnalyzer(cfg);
  let t = feed(m, 40, (i) => noise(0.001, 1024, i + 1));
  feed(m, 30, () => tone(0.2), t);
  assert.ok(m.speechDb != null);
  m.resetSpeech();
  assert.equal(m.speechDb, null);
});
