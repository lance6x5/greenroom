/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Microphone level math on raw samples (floats in −1…1). Pure; time is
// passed in, so Node can test it on synthetic signals.
import { gradeAbove, gradeBelow } from "../config/thresholds.js";

/** @typedef {typeof import("../config/thresholds.js").THRESHOLDS.audio} AudioConfig */
/** @typedef {import("../analysis/framing.js").Check} Check */

/** @param {ArrayLike<number>} s */
export function rms(s) {
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += s[i] * s[i];
  return s.length ? Math.sqrt(sum / s.length) : 0;
}

/** @param {ArrayLike<number>} s */
export function peak(s) {
  let m = 0;
  for (let i = 0; i < s.length; i++) m = Math.max(m, Math.abs(s[i]));
  return m;
}

/** Amplitude to dBFS, floored at −120. @param {number} a */
export function toDb(a) {
  return a > 1e-6 ? 20 * Math.log10(a) : -120;
}

/** @param {ArrayLike<number>} s @param {number} limit */
export function clippedFraction(s, limit) {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (Math.abs(s[i]) >= limit) n++;
  return s.length ? n / s.length : 0;
}

/** p-th percentile (0–1) of values, nearest rank. @param {number[]} values @param {number} p */
export function percentile(values, p) {
  if (!values.length) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];
}

/**
 * Follows one microphone: level, noise floor (a low percentile of recent
 * frame levels), speaking level (a high percentile of speech frames since
 * the last voice test started), clipping.
 */
export class MicAnalyzer {
  /** @param {AudioConfig} cfg */
  constructor(cfg) {
    this.cfg = cfg;
    /** @type {{ t: number, db: number }[]} */
    this.frames = [];
    /** @type {{ t: number, db: number }[]} */
    this.speech = [];
    this.lastClipAt = -Infinity;
    this.lastSoundAt = -Infinity;
    this.startedAt = NaN;
    this.levelDb = -120;
    this.peakDb = -120;
  }

  /** Forget the speaking level, for a new voice test. */
  resetSpeech() {
    this.speech = [];
  }

  /** @param {ArrayLike<number>} samples @param {number} now ms */
  update(samples, now) {
    const cfg = this.cfg;
    if (Number.isNaN(this.startedAt)) this.startedAt = now;
    const db = toDb(rms(samples));
    this.levelDb = db;
    this.peakDb = toDb(peak(samples));
    if (db > cfg.silentDb) this.lastSoundAt = now;
    if (clippedFraction(samples, cfg.clipSample) >= cfg.clipFrameFraction) this.lastClipAt = now;
    this.frames.push({ t: now, db });
    while (this.frames.length && now - this.frames[0].t > cfg.floorWindowMs) this.frames.shift();
    const floor = this.noiseFloorDb;
    if (db >= cfg.speechMinDb && db >= floor + cfg.speechAboveFloorDb) this.speech.push({ t: now, db });
    while (this.speech.length && now - this.speech[0].t > cfg.speechWindowMs) this.speech.shift();
  }

  /** Quiet-frame level: the 10th percentile of recent frames. */
  get noiseFloorDb() {
    return this.frames.length ? percentile(this.frames.map((f) => f.db), 0.1) : -120;
  }

  /** Loud-percentile level of recent speech frames, or null before enough speech. */
  get speechDb() {
    if (this.speech.length < this.cfg.speechFramesNeeded) return null;
    return percentile(this.speech.map((f) => f.db), 0.8);
  }

  /** @param {number} now @returns {Check[]} */
  checks(now) {
    const cfg = this.cfg;
    if (Number.isNaN(this.startedAt)) return [{ id: "mic-none", level: "fail" }];
    /** @type {Check[]} */
    const out = [];
    const silent = now - this.startedAt >= cfg.silentAfterMs && now - this.lastSoundAt >= cfg.silentAfterMs;
    out.push({ id: "mic-silent", level: silent ? "fail" : "pass" });
    if (silent) return out;
    out.push({ id: "mic-clip", level: now - this.lastClipAt <= cfg.clipHoldMs ? "fail" : "pass" });
    const floor = this.noiseFloorDb;
    out.push({ id: "mic-noise", level: gradeAbove(floor, cfg.noise), value: floor });
    const speech = this.speechDb;
    if (speech == null) {
      out.push({ id: "mic-test", level: "warn" });
    } else if (speech > cfg.loudDb) {
      out.push({ id: "mic-level", level: "warn", value: speech, data: { direction: "loud" } });
    } else {
      out.push({ id: "mic-level", level: gradeBelow(speech, cfg.quiet), value: speech, data: { direction: "quiet" } });
    }
    return out;
  }
}

/**
 * Meter position 0–1 for a level in dBFS, over −60…0 dB.
 * @param {number} db
 */
export function meterFraction(db) {
  return Math.max(0, Math.min(1, (db + 60) / 60));
}
