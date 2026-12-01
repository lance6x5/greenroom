/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// @ts-check
// The only thing Greenroom stores: which camera and microphone you picked.
// No images, sound or measurements are ever stored.

export const SETTINGS_KEY = "greenroom.devices";

/** @typedef {{ cameraId: string, micId: string }} Settings */
/** @typedef {Pick<Storage, "getItem" | "setItem">} StorageLike */

/** @param {StorageLike | null} storage @returns {Settings} */
export function loadSettings(storage) {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    const v = raw ? JSON.parse(raw) : null;
    return {
      cameraId: typeof v?.cameraId === "string" ? v.cameraId : "",
      micId: typeof v?.micId === "string" ? v.micId : "",
    };
  } catch {
    return { cameraId: "", micId: "" };
  }
}

/** @param {StorageLike | null} storage @param {Settings} s */
export function saveSettings(storage, s) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify({ cameraId: s.cameraId, micId: s.micId }));
  } catch {
    // Private windows can refuse storage; the choice just isn't remembered.
  }
}

/**
 * The saved device if it's still connected, else "" (the browser's default).
 * @param {string} savedId @param {{ deviceId: string }[]} devices
 */
export function pickDevice(savedId, devices) {
  return savedId && devices.some((d) => d.deviceId === savedId) ? savedId : "";
}
