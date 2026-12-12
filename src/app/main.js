/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// Wires the camera, microphone, analysis and the page together.
import { THRESHOLDS } from "../config/thresholds.js";
import { VisionEngine } from "../vision/engine.js";
import { MicInput } from "../audio/mic.js";
import { MicAnalyzer, meterFraction } from "../audio/levels.js";
import { chooseInstruction, groupLevels, Hysteresis, GROUPS } from "../guidance/instructions.js";
import { loadSettings, saveSettings, pickDevice } from "./settings.js";
import { recordPreview, recordingType } from "./recorder.js";
import { drawOverlay } from "../ui/overlay.js";

/** @typedef {import("../analysis/framing.js").Check} Check */
/** @typedef {import("../config/thresholds.js").Level} Level */

document.getElementById("boot-error")?.remove();

/** @template {HTMLElement} T @param {string} id @returns {T} */
const $ = (id) => /** @type {T} */ (document.getElementById(id));

const els = {
  start: $("start"), startBtn: /** @type {HTMLButtonElement} */ ($("start-btn")), startError: $("start-error"),
  check: $("check"), video: /** @type {HTMLVideoElement} */ ($("video")), overlay: /** @type {HTMLCanvasElement} */ ($("overlay")),
  stage: $("stage"), stageNote: $("stage-note"),
  instruction: $("instruction"), instructionIcon: $("instruction-icon"), instructionText: $("instruction-text"),
  row: $("check-row"), ready: $("ready"), readySummary: $("ready-summary"), readyNote: $("ready-note"),
  cameraSelect: /** @type {HTMLSelectElement} */ ($("camera-select")), micSelect: /** @type {HTMLSelectElement} */ ($("mic-select")),
  mirror: $("mirror"), bulbs: /** @type {HTMLElement[]} */ ([...document.querySelectorAll("#mirror .bulb")]),
  meter: $("meter"),
  levelDb: $("level-db"), floorDb: $("floor-db"), speechDb: $("speech-db"),
  retest: /** @type {HTMLButtonElement} */ ($("retest-btn")), record: /** @type {HTMLButtonElement} */ ($("record-btn")),
  preview: $("preview"), previewVideo: /** @type {HTMLVideoElement} */ ($("preview-video")),
  download: /** @type {HTMLAnchorElement} */ ($("download-btn")), discard: /** @type {HTMLButtonElement} */ ($("discard-btn")),
  modelStatus: $("model-status"),
};

/** Small stroked icons, drawn inline so they follow the text color. @param {string} d */
const svgIcon = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const ICON = {
  pass: svgIcon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  warn: svgIcon('<path d="M12 5v8.5"/><path d="M12 18.5v.01"/>'),
  fail: svgIcon('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  none: svgIcon('<path d="M7 12h.01M12 12h.01M17 12h.01"/>'),
};
const WORD = { pass: "passed", warn: "check", fail: "fix" };
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
els.bulbs.forEach((b, i) => b.style.setProperty("--i", String(i)));
const PREVIEW_MS = 5000;
const VISION_INTERVAL_MS = 80;
const AUDIO_INTERVAL_MS = 50;

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const state = {
  settings: loadSettings(storage),
  /** @type {MediaStream | null} */
  videoStream: null,
  /** @type {MediaStream | null} */
  audioStream: null,
  vision: new VisionEngine(),
  visionReady: false,
  /** @type {string | null} */
  visionError: null,
  mic: new MicInput(),
  analyzer: new MicAnalyzer(THRESHOLDS.audio),
  /** @type {Hysteresis<import("../guidance/instructions.js").Instruction>} */
  instruction: new Hysteresis(THRESHOLDS.instructionHoldMs),
  /** @type {Map<string, Hysteresis<{ key: string, level: Level | null }>>} */
  chips: new Map(GROUPS.map((g) => [g.id, new Hysteresis(THRESHOLDS.chipHoldMs)])),
  /** @type {{ checks: Check[], face: import("../analysis/face.js").FaceGeometry | null, width: number, height: number } | null} */
  lastVision: null,
  lastVisionAt: -Infinity,
  /** @type {string | null} */
  previewUrl: null,
  recording: false,
  /** @type {number[]} */
  meterHistory: [],
  shownText: "",
  running: false,
};

// ---- Devices ---------------------------------------------------------------

/** @param {string} deviceId */
async function openCamera(deviceId) {
  state.videoStream?.getTracks().forEach((t) => t.stop());
  state.videoStream = null;
  const video = { width: { ideal: 1280 }, height: { ideal: 720 }, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) };
  try {
    state.videoStream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
  } catch (err) {
    if (deviceId) return openCamera(""); // a saved camera that's gone: use the default
    noteStage(cameraErrorText(err));
    return;
  }
  els.video.srcObject = state.videoStream;
  els.stageNote.hidden = true;
  state.vision.calibrator.flip = { roll: true, yaw: false, pitch: false };
  await els.video.play().catch(() => {});
}

/** @param {string} deviceId */
async function openMic(deviceId) {
  state.audioStream?.getTracks().forEach((t) => t.stop());
  state.audioStream = null;
  state.mic.stop();
  state.analyzer = new MicAnalyzer(THRESHOLDS.audio);
  try {
    state.audioStream = await navigator.mediaDevices.getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true, video: false });
  } catch (err) {
    if (deviceId) return openMic("");
    console.warn("[greenroom] no microphone", err);
    return;
  }
  await state.mic.start(state.audioStream);
}

/** @param {unknown} err */
function cameraErrorText(err) {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError") return "Camera access is blocked. Allow the camera in your browser's address bar, then reload.";
  if (name === "NotFoundError") return "No camera found. Connect one, then pick it under Devices.";
  if (name === "NotReadableError") return "The camera is busy. Close other apps that use it (like your call app), then pick it again.";
  return "The camera couldn't start.";
}

/** @param {string} text */
function noteStage(text) {
  els.stageNote.textContent = text;
  els.stageNote.hidden = false;
}

/** @param {MediaStream | null} stream */
const currentId = (stream) => stream?.getTracks()[0]?.getSettings().deviceId ?? "";

async function populateDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  /** @param {HTMLSelectElement} select @param {MediaDeviceKind} kind @param {string} current @param {string} noun */
  const fill = (select, kind, current, noun) => {
    const list = devices.filter((d) => d.kind === kind);
    select.replaceChildren(
      ...list.map((d, i) => {
        const o = document.createElement("option");
        o.value = d.deviceId;
        o.textContent = d.label || `${noun} ${i + 1}`;
        o.selected = d.deviceId === current;
        return o;
      }),
    );
    if (!list.length) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = `No ${noun.toLowerCase()} found`;
      select.append(o);
    }
    select.disabled = !list.length;
  };
  fill(els.cameraSelect, "videoinput", currentId(state.videoStream), "Camera");
  fill(els.micSelect, "audioinput", currentId(state.audioStream), "Microphone");
  return devices;
}

els.cameraSelect.addEventListener("change", async () => {
  state.settings.cameraId = els.cameraSelect.value;
  saveSettings(storage, state.settings);
  await openCamera(els.cameraSelect.value);
});
els.micSelect.addEventListener("change", async () => {
  state.settings.micId = els.micSelect.value;
  saveSettings(storage, state.settings);
  await openMic(els.micSelect.value);
});
navigator.mediaDevices?.addEventListener?.("devicechange", () => {
  if (state.running) populateDevices().catch(() => {});
});

// ---- Start -----------------------------------------------------------------

els.startBtn.addEventListener("click", start);

async function start() {
  if (state.running) return;
  els.startError.hidden = true;
  if (!navigator.mediaDevices?.getUserMedia) {
    els.startError.textContent = "This browser can't use a camera here. Use Chrome, Edge, Firefox or Safari, opened through the local server or the online page.";
    els.startError.hidden = false;
    return;
  }
  els.startBtn.disabled = true;
  // The first enumeration hides device ids until permission is granted, so
  // the saved choice is matched after both streams are open.
  await Promise.all([openCamera(state.settings.cameraId), openMic(state.settings.micId)]);
  if (!state.videoStream && !state.audioStream) {
    els.startBtn.disabled = false;
    els.startError.textContent = "Greenroom couldn't use your camera or microphone. Allow both in your browser's address bar, then try again.";
    els.startError.hidden = false;
    return;
  }
  const devices = await populateDevices();
  // If the saved ids weren't usable before permission, try them once more.
  const cam = pickDevice(state.settings.cameraId, devices.filter((d) => d.kind === "videoinput"));
  if (cam && cam !== currentId(state.videoStream)) await openCamera(cam);
  const mic = pickDevice(state.settings.micId, devices.filter((d) => d.kind === "audioinput"));
  if (mic && mic !== currentId(state.audioStream)) await openMic(mic);
  await populateDevices();

  els.start.hidden = true;
  els.check.hidden = false;
  state.running = true;
  els.record.disabled = recordingType() == null;
  loadVision();
  setInterval(audioTick, AUDIO_INTERVAL_MS);
  requestAnimationFrame(frame);
}

function loadVision() {
  const t0 = performance.now();
  state.vision.load().then(
    () => {
      state.visionReady = true;
      els.modelStatus.textContent = `Face analysis ready (${state.vision.delegate}, ${Math.round(performance.now() - t0)} ms). Running on this device.`;
    },
    (err) => {
      console.warn("[greenroom] face analysis failed to load", err);
      state.visionError = "Face analysis couldn't load in this browser, so framing, camera height and lighting can't be checked.";
      els.modelStatus.textContent = state.visionError;
    },
  );
}

// ---- Loops -----------------------------------------------------------------

function audioTick() {
  const samples = state.mic.read();
  if (!samples) return;
  const now = performance.now();
  state.analyzer.update(samples, now);
  const db = state.analyzer.levelDb;
  state.meterHistory.push(db);
  if (state.meterHistory.length > 200) state.meterHistory.shift();
}

/** @param {number} now */
function frame(now) {
  requestAnimationFrame(frame);
  const hasVideo = !!state.videoStream?.getVideoTracks().some((t) => t.readyState === "live");
  if (hasVideo && state.visionReady && now - state.lastVisionAt >= VISION_INTERVAL_MS && els.video.readyState >= 2) {
    state.lastVisionAt = now;
    try {
      state.lastVision = state.vision.analyze(els.video, now);
    } catch (err) {
      console.warn("[greenroom] analysis error", err);
    }
  }

  /** @type {Check[]} */
  const checks = [];
  if (!hasVideo) checks.push({ id: "camera-none", level: "fail" });
  else if (state.visionReady && state.lastVision) checks.push(...state.lastVision.checks);
  checks.push(...(state.audioStream ? state.analyzer.checks(now) : [{ id: "mic-none", level: /** @type {Level} */ ("fail") }]));

  let next = chooseInstruction(checks);
  const visionPending = hasVideo && !state.visionReady;
  if (visionPending && next.key === "ready") {
    next = { key: "loading", text: state.visionError ?? "Getting face analysis ready…", level: "warn" };
  }
  const shown = state.instruction.update(next, now);
  renderInstruction(shown);
  const levels = renderChips(checks, now);
  renderMeter();
  const ready = shown.key === "ready" && !visionPending;
  renderReady(ready, checks);
  renderBulbs(levels, ready);
  drawOverlay(
    els.overlay,
    hasVideo && state.lastVision ? state.lastVision : null,
    hasVideo ? state.lastVision?.face ?? null : null,
    groupLevels(checks).find((g) => g.id === "framing")?.level ?? null,
  );
}

// ---- Rendering -------------------------------------------------------------

/** @param {import("../guidance/instructions.js").Instruction} i */
function renderInstruction(i) {
  if (state.shownText === i.text) return;
  state.shownText = i.text;
  els.instructionIcon.innerHTML = ICON[i.level];
  els.instructionIcon.dataset.level = i.level;
  els.instructionText.textContent = i.text;
  // A new cue arrives: a short rise so the change is noticed.
  if (!reducedMotion.matches) {
    els.instructionText.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "ease-out" });
  }
}

/**
 * The mirror's bulbs light clockwise from the bottom left, in proportion to
 * the checks that pass (a "check" counts half); all of them when you're ready.
 * @param {(Level | null)[]} levels @param {boolean} ready
 */
function renderBulbs(levels, ready) {
  const score = levels.reduce((s, l) => s + (l === "pass" ? 1 : l === "warn" ? 0.5 : 0), 0) / Math.max(1, levels.length);
  const lit = ready ? els.bulbs.length : Math.round(els.bulbs.length * score);
  if (els.mirror.dataset.lit === String(lit)) return;
  els.mirror.dataset.lit = String(lit);
  els.bulbs.forEach((b, i) => b.toggleAttribute("data-on", i < lit));
}

/** @param {Check[]} checks @param {number} now @returns {(Level | null)[]} */
function renderChips(checks, now) {
  const groups = groupLevels(checks);
  if (els.row.children.length !== groups.length) {
    els.row.replaceChildren(
      ...groups.map((g) => {
        const li = document.createElement("li");
        li.dataset.group = g.id;
        li.innerHTML = '<span class="chip-icon" aria-hidden="true"></span><span class="chip-label"></span><span class="chip-state"></span>';
        /** @type {HTMLElement} */ (li.querySelector(".chip-label")).textContent = g.label;
        return li;
      }),
    );
  }
  return groups.map((g, i) => {
    const h = /** @type {Hysteresis<{ key: string, level: Level | null }>} */ (state.chips.get(g.id));
    const level = h.update({ key: String(g.level), level: g.level }, now).level;
    const li = /** @type {HTMLElement} */ (els.row.children[i]);
    const key = level ?? "none";
    if (li.dataset.level === key) return level;
    li.dataset.level = key;
    /** @type {HTMLElement} */ (li.querySelector(".chip-icon")).innerHTML = ICON[key];
    /** @type {HTMLElement} */ (li.querySelector(".chip-state")).textContent = level ? WORD[level] : "waiting";
    return level;
  });
}

function renderMeter() {
  const a = state.analyzer;
  const has = !!state.audioStream;
  const db = has ? a.levelDb : -120;
  const frac = meterFraction(db);
  // The VU needle and the noise-floor mark turn with these (0 = far left, 1 = 0 dB).
  els.meter.style.setProperty("--level", frac.toFixed(3));
  els.meter.style.setProperty("--floor", meterFraction(a.noiseFloorDb).toFixed(3));
  els.meter.dataset.level = a.peakDb >= -1 ? "fail" : db > THRESHOLDS.audio.loudDb ? "warn" : "pass";
  els.meter.setAttribute("aria-valuenow", String(Math.round(Math.max(-60, db))));
  els.meter.setAttribute("aria-valuetext", has ? (db <= -60 ? "Silent" : `${Math.round(db)} dB`) : "No microphone");
  els.levelDb.textContent = has ? `${Math.max(-99, Math.round(db))} dB` : "No microphone";
  els.floorDb.textContent = has ? `${Math.max(-99, Math.round(a.noiseFloorDb))} dB` : "–";
  const s = a.speechDb;
  els.speechDb.textContent = s == null ? "Not tested yet" : `${Math.round(s)} dB`;
}

/** @param {boolean} ready @param {Check[]} checks */
function renderReady(ready, checks) {
  els.ready.hidden = !ready;
  els.check.toggleAttribute("data-ready", ready);
  if (!ready) return;
  const bg = checks.find((c) => c.id === "background");
  const busy = bg?.level === "warn";
  els.readyNote.hidden = !busy;
  if (busy) els.readyNote.textContent = "Optional: your background looks a little busy. A plainer wall or a tidier space looks calmer.";
}

// ---- Voice test and preview -------------------------------------------------

els.retest.addEventListener("click", () => {
  state.analyzer.resetSpeech();
  state.instruction.reset();
});

/** @param {number} [ms] */
async function record(ms = PREVIEW_MS) {
  if (state.recording) return;
  const tracks = [...(state.videoStream?.getVideoTracks() ?? []), ...(state.audioStream?.getAudioTracks() ?? [])];
  if (!tracks.length) return;
  discardPreview();
  state.recording = true;
  els.record.disabled = true;
  els.record.textContent = "Recording… 5";
  try {
    const blob = await recordPreview(new MediaStream(tracks), ms, (left) => {
      els.record.textContent = `Recording… ${Math.ceil(left / 1000)}`;
    });
    state.previewUrl = URL.createObjectURL(blob);
    els.previewVideo.src = state.previewUrl;
    els.download.href = state.previewUrl;
    els.download.download = `greenroom-preview.${blob.type.includes("mp4") ? "mp4" : "webm"}`;
    els.preview.hidden = false;
  } catch (err) {
    console.warn("[greenroom] preview failed", err);
    els.modelStatus.textContent = err instanceof Error ? err.message : "The preview recording failed.";
  } finally {
    state.recording = false;
    els.record.disabled = false;
    els.record.textContent = "Record a 5-second preview";
  }
}

function discardPreview() {
  if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
  state.previewUrl = null;
  els.previewVideo.removeAttribute("src");
  els.previewVideo.load();
  els.download.href = "#";
  els.preview.hidden = true;
}

els.record.addEventListener("click", () => record());
els.discard.addEventListener("click", discardPreview);
window.addEventListener("pagehide", discardPreview);

// ---- Offline support and test hook -------------------------------------------

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch((err) => console.warn("[greenroom] offline support unavailable", err));
}

if (new URLSearchParams(location.search).has("debug")) {
  /** @type {any} */ (window).__greenroom = {
    state,
    start,
    record,
    discardPreview,
    get instruction() {
      return els.instructionText.textContent;
    },
  };
}
