/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Framing verdicts: is there one face, is it a good size, centered, with the
// eyes about a third from the top. Pure.
import { gradeAbove } from "../config/thresholds.js";

/**
 * @typedef {import("../config/thresholds.js").Level} Level
 * @typedef {{ id: string, level: Level, value?: number, data?: Record<string, unknown> }} Check
 * @typedef {import("./face.js").FaceGeometry} FaceGeometry
 */

/** @param {Level[]} levels @returns {Level} */
export function worst(levels) {
  if (levels.includes("fail")) return "fail";
  if (levels.includes("warn")) return "warn";
  return "pass";
}

/**
 * @param {number} faceCount
 * @param {FaceGeometry | null} face The (largest) face, in frame pixels.
 * @param {number} width @param {number} height Frame size.
 * @param {typeof import("../config/thresholds.js").THRESHOLDS.framing} cfg
 * @returns {Check[]}
 */
export function framingChecks(faceCount, face, width, height, cfg) {
  if (faceCount === 0 || !face) return [{ id: "face-count", level: "fail", value: 0 }];
  /** @type {Check[]} */
  const checks = [{ id: "face-count", level: faceCount > 1 ? "warn" : "pass", value: faceCount }];

  // Head height: crown (above the forehead landmark) to chin.
  const crownY = face.forehead.y - cfg.crownAboveForehead * face.faceHeight;
  const head = (face.chin.y - crownY) / height;
  const small = head < cfg.headMin.pass;
  const sizeLevel = small
    ? gradeAbove(-head, { pass: -cfg.headMin.pass, fail: -cfg.headMin.fail })
    : gradeAbove(head, cfg.headMax);
  checks.push({ id: "framing-size", level: sizeLevel, value: head, data: { direction: small ? "closer" : "back" } });

  // Horizontal centering. In the un-mirrored frame, image-left is the
  // person's right, so a face left of center should move to their left.
  const offset = face.centerX / width - 0.5;
  checks.push({
    id: "framing-center",
    level: gradeAbove(Math.abs(offset), cfg.centerOffset),
    value: offset,
    data: { move: offset < 0 ? "left" : "right" },
  });

  // Eye line about a third from the top.
  const eyes = face.eyeY / height;
  const high = eyes < cfg.eyesHigh.pass;
  const eyeLevel = high
    ? gradeAbove(-eyes, { pass: -cfg.eyesHigh.pass, fail: -cfg.eyesHigh.fail })
    : gradeAbove(eyes, cfg.eyesLow);
  checks.push({ id: "framing-eyes", level: eyeLevel, value: eyes, data: { position: high ? "high" : "low" } });
  return checks;
}
