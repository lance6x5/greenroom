/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Face geometry from MediaPipe face-mesh landmarks. Pure. Landmarks are
// normalized (x, y in 0–1 of the frame; z on the same scale as x); results
// are in pixels of the un-mirrored frame, with z scaled like x.

/** MediaPipe face mesh indices. Left/right never depends on these names: the two irises and face edges are sorted by image x. */
export const LANDMARKS = Object.freeze({
  chin: 152,
  forehead: 10,
  irisA: 468,
  irisB: 473,
  noseTip: 1,
  faceEdgeA: 234,
  faceEdgeB: 454,
});

/**
 * @typedef {{ x: number, y: number, z?: number }} Landmark
 * @typedef {{ x: number, y: number, z: number }} Point
 * @typedef {{
 *   forehead: Point, chin: Point, noseTip: Point,
 *   irisImageLeft: Point, irisImageRight: Point,
 *   edgeImageLeft: Point, edgeImageRight: Point,
 *   eyeY: number, centerX: number, faceWidth: number, faceHeight: number,
 *   box: { x: number, y: number, width: number, height: number },
 * }} FaceGeometry
 */

/**
 * @param {Landmark[]} lm
 * @param {number} width Frame width in pixels.
 * @param {number} height Frame height in pixels.
 * @returns {FaceGeometry | null}
 */
export function faceGeometry(lm, width, height) {
  if (!lm || lm.length < 474) return null;
  /** @param {number} i @returns {Point} */
  const p = (i) => ({ x: lm[i].x * width, y: lm[i].y * height, z: (lm[i].z ?? 0) * width });
  const [irisImageLeft, irisImageRight] = [p(LANDMARKS.irisA), p(LANDMARKS.irisB)].sort((a, b) => a.x - b.x);
  const [edgeImageLeft, edgeImageRight] = [p(LANDMARKS.faceEdgeA), p(LANDMARKS.faceEdgeB)].sort((a, b) => a.x - b.x);
  const forehead = p(LANDMARKS.forehead);
  const chin = p(LANDMARKS.chin);
  const faceWidth = edgeImageRight.x - edgeImageLeft.x;
  const faceHeight = chin.y - forehead.y;
  if (faceWidth <= 0 || faceHeight <= 0) return null;
  return {
    forehead, chin, noseTip: p(LANDMARKS.noseTip),
    irisImageLeft, irisImageRight, edgeImageLeft, edgeImageRight,
    eyeY: (irisImageLeft.y + irisImageRight.y) / 2,
    centerX: (edgeImageLeft.x + edgeImageRight.x) / 2,
    faceWidth, faceHeight,
    box: { x: edgeImageLeft.x, y: forehead.y, width: faceWidth, height: faceHeight },
  };
}
