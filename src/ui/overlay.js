/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Light guides over the mirrored self-view: a dashed line a third from the
// top (where the eyes should sit), a center tick, and the face box.

// Over the (always dark) video, in the cue line's tints; the guides are cream.
const COLORS = { pass: "#9BE3B4", warn: "#FFC266", fail: "#FF9A90" };
const GUIDE = "rgb(243 233 210 / 0.55)";

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ width: number, height: number } | null} frame Analysis frame size.
 * @param {import("../analysis/face.js").FaceGeometry | null} face In analysis pixels, un-mirrored.
 * @param {"pass" | "warn" | "fail" | null} level Framing level, for the box color.
 */
export function drawOverlay(canvas, frame, face, level) {
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, cw, ch);
  if (!frame) return;
  // The video uses object-fit: contain, so find the drawn video rectangle.
  const s = Math.min(cw / frame.width, ch / frame.height);
  const vw = frame.width * s, vh = frame.height * s;
  const ox = (cw - vw) / 2, oy = (ch - vh) / 2;

  ctx.lineWidth = 1.5 * dpr;
  ctx.strokeStyle = GUIDE;
  ctx.setLineDash([6 * dpr, 6 * dpr]);
  ctx.beginPath();
  ctx.moveTo(ox, oy + vh / 3);
  ctx.lineTo(ox + vw, oy + vh / 3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(ox + vw / 2, oy);
  ctx.lineTo(ox + vw / 2, oy + 14 * dpr);
  ctx.moveTo(ox + vw / 2, oy + vh - 14 * dpr);
  ctx.lineTo(ox + vw / 2, oy + vh);
  ctx.stroke();

  if (!face) return;
  // Mirror x to match the mirrored video.
  const b = face.box;
  const x = ox + (frame.width - (b.x + b.width)) * s;
  const y = oy + b.y * s;
  ctx.strokeStyle = level ? COLORS[level] : "#F3E9D2";
  ctx.lineWidth = 2 * dpr;
  const t = 12 * dpr, w = b.width * s, h = b.height * s;
  // Corner brackets rather than a full box: quieter.
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.moveTo(cx + dx * t, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * t);
  }
  ctx.stroke();
}
