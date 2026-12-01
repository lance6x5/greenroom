/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// One instruction at a time, most important fix first, plus hysteresis so
// the line doesn't flicker. Pure; time is passed in.

/**
 * @typedef {import("../analysis/framing.js").Check} Check
 * @typedef {import("../config/thresholds.js").Level} Level
 * @typedef {{ key: string, text: string, level: Level }} Instruction
 */

/** Most important first. The background is advisory, so it comes last. */
export const PRIORITY = /** @type {const} */ ([
  "camera-none", "face-count",
  "framing-size", "framing-center", "framing-eyes",
  "camera-height",
  "light-dark", "light-backlit", "light-bright", "light-even",
  "mic-none", "mic-silent", "mic-clip", "mic-level", "mic-noise", "mic-test",
  "background",
]);

/** The check row: each group is the worst of its checks. */
export const GROUPS = /** @type {const} */ ([
  { id: "framing", label: "Framing", checks: ["camera-none", "face-count", "framing-size", "framing-center", "framing-eyes"] },
  { id: "height", label: "Camera height", checks: ["camera-height"] },
  { id: "lighting", label: "Lighting", checks: ["light-dark", "light-backlit", "light-bright", "light-even"] },
  { id: "background", label: "Background", checks: ["background"] },
  { id: "mic", label: "Microphone", checks: ["mic-none", "mic-silent", "mic-clip", "mic-level", "mic-noise", "mic-test"] },
]);

export const TEST_SENTENCE = "testing, one, two, three";

/**
 * @param {Check} c
 * @returns {string | null}
 */
export function textFor(c) {
  const v = c.value ?? 0;
  switch (c.id) {
    case "camera-none":
      return "Turn on a camera to start.";
    case "face-count":
      return v === 0 ? "Move into view of the camera." : "Someone else is in view. Make sure only you are in the picture.";
    case "framing-size":
      return c.data?.direction === "closer" ? "Move a little closer to the camera." : "Move back from the camera a little.";
    case "framing-center":
      return `Move a little to your ${c.data?.move === "left" ? "left" : "right"} to center yourself.`;
    case "framing-eyes":
      return c.data?.position === "high"
        ? "Tilt the camera up a little, so there's some space above your head."
        : "Tilt the camera down a little, so your eyes sit about a third from the top.";
    case "camera-height":
      return c.data?.camera === "low"
        ? "Raise your laptop a little, so the camera is at eye level."
        : "Lower the camera a little, to eye level.";
    case "light-dark":
      return "Your face is too dark. Turn on a light in front of you, or face a window.";
    case "light-backlit":
      return "The light behind you is brighter than your face. Close the blinds behind you, or turn to face the window.";
    case "light-bright":
      return "Part of your face is washed out. Dim or move the light, or move back from it.";
    case "light-even":
      return `Your ${c.data?.darkerSide === "left" ? "left" : "right"} side is in shadow. Face the light, or add a lamp on that side.`;
    case "mic-none":
      return "Turn on a microphone to check your sound.";
    case "mic-silent":
      return "Your microphone is silent. Check that it isn't muted.";
    case "mic-clip":
      return "Your sound is distorting. Move back from the mic, or turn its input volume down.";
    case "mic-level":
      return c.data?.direction === "loud"
        ? "You're a little loud. Move back from the mic a bit."
        : "You're quiet. Speak up, or move closer to the mic.";
    case "mic-noise":
      return "There's background noise. Close a door or window, or turn off a fan.";
    case "mic-test":
      return `Say: "${TEST_SENTENCE.replace(/^t/, "T")}."`;
    case "background":
      return "Your background looks busy. A plainer wall or a tidier space looks calmer. (Optional)";
  }
  return null;
}

export const READY_TEXT = "You're ready. You look and sound good.";

/**
 * The most important fix right now: the first failing check by priority,
 * else the first warning (the background is advisory: never blocks ready),
 * else ready.
 * @param {Check[]} checks
 * @returns {Instruction}
 */
export function chooseInstruction(checks) {
  const byId = new Map(checks.map((c) => [c.id, c]));
  for (const level of /** @type {const} */ (["fail", "warn"])) {
    for (const id of PRIORITY) {
      const c = byId.get(id);
      if (c && c.level === level && !(id === "background" && level === "warn")) {
        const text = textFor(c);
        if (text) return { key: `${id}:${text}`, text, level };
      }
    }
  }
  return { key: "ready", text: READY_TEXT, level: "pass" };
}

/**
 * Group levels for the check row: the worst check in each group, or null
 * when the group has no checks yet.
 * @param {Check[]} checks
 * @returns {{ id: string, label: string, level: Level | null }[]}
 */
export function groupLevels(checks) {
  const byId = new Map(checks.map((c) => [c.id, c.level]));
  return GROUPS.map((g) => {
    const levels = g.checks.map((id) => byId.get(id)).filter((l) => l != null);
    const level = levels.includes("fail") ? "fail" : levels.includes("warn") ? "warn" : levels.length ? "pass" : null;
    return { id: g.id, label: g.label, level: /** @type {Level | null} */ (level) };
  });
}

/**
 * A new instruction must stay the top choice for `holdMs` before it's shown.
 * Works for anything with a `key`.
 * @template {{ key: string }} T
 */
export class Hysteresis {
  /** @param {number} holdMs */
  constructor(holdMs) {
    this.holdMs = holdMs;
    /** @type {T | null} */
    this.current = null;
    /** @type {T | null} */
    this.candidate = null;
    this.since = 0;
  }

  /** @param {T} next @param {number} now ms @returns {T} */
  update(next, now) {
    if (!this.current) {
      this.current = next;
      return next;
    }
    if (next.key === this.current.key) {
      this.current = next;
      this.candidate = null;
      return this.current;
    }
    if (!this.candidate || this.candidate.key !== next.key) {
      this.candidate = next;
      this.since = now;
    } else if (now - this.since >= this.holdMs) {
      this.current = next;
      this.candidate = null;
    }
    return this.current;
  }

  reset() {
    this.current = null;
    this.candidate = null;
  }
}
