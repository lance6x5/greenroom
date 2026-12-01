/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// A short preview recording, kept in memory only. It's never saved unless
// you press Download, and it's thrown away when you record again or leave.

const TYPES = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];

export function recordingType() {
  if (typeof MediaRecorder === "undefined") return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

/**
 * @param {MediaStream} stream
 * @param {number} ms
 * @param {(remainingMs: number) => void} [onTick]
 * @returns {Promise<Blob>}
 */
export function recordPreview(stream, ms, onTick) {
  const type = recordingType();
  if (type == null) return Promise.reject(new Error("This browser can't record a preview."));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  /** @type {Blob[]} */
  const chunks = [];
  return new Promise((resolve, reject) => {
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => reject(new Error("The preview recording failed."));
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || type || "video/webm" }));
    const start = performance.now();
    const tick = setInterval(() => onTick?.(Math.max(0, ms - (performance.now() - start))), 250);
    rec.start(250);
    setTimeout(() => {
      clearInterval(tick);
      if (rec.state !== "inactive") rec.stop();
    }, ms);
  });
}
