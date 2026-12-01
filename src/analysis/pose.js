/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Head pose and the camera-height verdict. Pure.
//
// Angles are in the person's own terms:
//   roll  > 0: head tilted toward their LEFT shoulder (left eye lower)
//   yaw   > 0: face turned toward their LEFT
//   pitch > 0: chin down (relative to the camera's line of sight)
//
// Magnitudes come from MediaPipe's facial transformation matrix. Its sign
// conventions are easy to get wrong, so each axis is cross-checked against a
// geometric cue whose sign is unambiguous in the un-mirrored image, and
// flipped when they clearly disagree (PoseCalibrator).
//
// Camera height: someone looking at their screen holds their head level, so
// a camera below eye level sees the face from below (negative pitch), and a
// camera above sees it from above (positive pitch).
import { gradeAbove } from "../config/thresholds.js";

const DEG = 180 / Math.PI;

/**
 * Euler angles from a 4×4 rigid transform, R = Rz(roll)·Ry(yaw)·Rx(pitch).
 * Detects row- or column-major layout from where the translation sits.
 * @param {ArrayLike<number>} m 16 numbers.
 * @returns {{ yaw: number, pitch: number, roll: number }} Degrees, matrix conventions.
 */
export function matrixToEuler(m) {
  if (m.length !== 16) throw new Error("Expected a 4×4 matrix");
  const colMajorT = Math.abs(m[12]) + Math.abs(m[13]) + Math.abs(m[14]);
  const rowMajorT = Math.abs(m[3]) + Math.abs(m[7]) + Math.abs(m[11]);
  const colMajor = colMajorT >= rowMajorT;
  /** @param {number} r @param {number} c */
  const at = (r, c) => (colMajor ? m[c * 4 + r] : m[r * 4 + c]);
  const s = Math.hypot(at(0, 0), at(1, 0), at(2, 0)) || 1;
  const e00 = at(0, 0) / s, e10 = at(1, 0) / s, e20 = at(2, 0) / s;
  const e21 = at(2, 1) / s, e22 = at(2, 2) / s;
  return {
    yaw: Math.asin(Math.max(-1, Math.min(1, -e20))) * DEG,
    pitch: Math.atan2(e21, e22) * DEG,
    roll: Math.atan2(e10, e00) * DEG,
  };
}

/**
 * Geometric pose cues (person's terms, see top).
 * @param {import("./face.js").FaceGeometry} f
 */
export function geometricCues(f) {
  const a = f.irisImageLeft;
  const b = f.irisImageRight;
  const roll = Math.atan2(b.y - a.y, b.x - a.x) * DEG;
  const yaw = Math.atan2(f.edgeImageRight.z - f.edgeImageLeft.z, f.edgeImageRight.x - f.edgeImageLeft.x) * DEG;
  // Chin down moves the forehead toward the camera relative to the chin.
  const pitch = Math.atan2(f.chin.z - f.forehead.z, f.chin.y - f.forehead.y) * DEG;
  return { roll, yaw, pitch };
}

/**
 * Learns, per axis, whether the matrix sign must be flipped to match the
 * person's-terms convention. Defaults follow the MediaPipe face geometry
 * docs: yaw and pitch keep their sign and roll flips.
 */
export class PoseCalibrator {
  /** @param {number} minDeg Both the matrix and the cue must exceed this to vote. */
  constructor(minDeg) {
    this.minDeg = minDeg;
    this.flip = { roll: true, yaw: false, pitch: false };
  }

  /**
   * @param {{ yaw: number, pitch: number, roll: number }} matrix From matrixToEuler.
   * @param {{ yaw: number, pitch: number, roll: number }} cues From geometricCues.
   * @returns {{ rollDeg: number, yawDeg: number, pitchDeg: number }}
   */
  update(matrix, cues) {
    for (const axis of /** @type {const} */ (["roll", "yaw", "pitch"])) {
      const m = matrix[axis];
      const c = cues[axis];
      if (Math.abs(m) >= this.minDeg && Math.abs(c) >= this.minDeg) {
        this.flip[axis] = Math.sign(m) !== Math.sign(c);
      }
    }
    const signed = (/** @type {"roll" | "yaw" | "pitch"} */ axis) => (this.flip[axis] ? -matrix[axis] : matrix[axis]);
    return { rollDeg: cues.roll, yawDeg: signed("yaw"), pitchDeg: signed("pitch") };
  }
}

/**
 * Head pose for one face: from the matrix when there is one (cross-checked
 * by the calibrator), else from the geometric cues alone.
 * @param {import("./face.js").FaceGeometry} face
 * @param {ArrayLike<number> | null} matrix
 * @param {PoseCalibrator} calibrator
 */
export function headPose(face, matrix, calibrator) {
  const cues = geometricCues(face);
  if (!matrix || matrix.length !== 16) return { rollDeg: cues.roll, yawDeg: cues.yaw, pitchDeg: cues.pitch };
  return calibrator.update(matrixToEuler(matrix), cues);
}

/**
 * @param {number} pitchDeg Chin-down positive.
 * @param {typeof import("../config/thresholds.js").THRESHOLDS.cameraHeight} cfg
 * @returns {import("./framing.js").Check}
 */
export function cameraHeightCheck(pitchDeg, cfg) {
  if (pitchDeg < 0) {
    return { id: "camera-height", level: gradeAbove(-pitchDeg, cfg.low), value: pitchDeg, data: { camera: "low" } };
  }
  return { id: "camera-height", level: gradeAbove(pitchDeg, cfg.high), value: pitchDeg, data: { camera: "high" } };
}
