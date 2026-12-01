/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { loadSettings, saveSettings, pickDevice, SETTINGS_KEY } from "../../src/app/settings.js";

function memoryStorage() {
  /** @type {Map<string, string>} */
  const m = new Map();
  return { getItem: (/** @type {string} */ k) => m.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void m.set(k, v), m };
}

test("settings round-trip and store only the two device ids", () => {
  const s = memoryStorage();
  saveSettings(s, /** @type {any} */ ({ cameraId: "cam1", micId: "mic2", extra: "x" }));
  assert.deepEqual(loadSettings(s), { cameraId: "cam1", micId: "mic2" });
  assert.deepEqual(Object.keys(JSON.parse(/** @type {string} */ (s.m.get(SETTINGS_KEY)))), ["cameraId", "micId"]);
});

test("missing or corrupt settings fall back to defaults", () => {
  assert.deepEqual(loadSettings(null), { cameraId: "", micId: "" });
  const s = memoryStorage();
  s.setItem(SETTINGS_KEY, "{not json");
  assert.deepEqual(loadSettings(s), { cameraId: "", micId: "" });
});

test("a saved device is used only while it's connected", () => {
  const devices = [{ deviceId: "a" }, { deviceId: "b" }];
  assert.equal(pickDevice("b", devices), "b");
  assert.equal(pickDevice("gone", devices), "");
  assert.equal(pickDevice("", devices), "");
});
