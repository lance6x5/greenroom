/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
// Injected into index.html?debug=1 by scripts/test-browser.mjs, with
// Chrome's fake camera and microphone. Resolves to a list of results.
(async () => {
  /** @type {{ name: string, ok: boolean, detail?: string }[]} */
  const results = [];
  /** @param {string} name @param {unknown} ok @param {string} [detail] */
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, ...(detail ? { detail } : {}) });
  const sleep = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
  /** @param {() => unknown} fn @param {number} ms */
  const until = async (fn, ms) => {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (fn()) return true;
      await sleep(100);
    }
    return false;
  };
  const $ = (/** @type {string} */ s) => document.querySelector(s);
  try {
    const csp = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute("content") ?? "";
    check("CSP allows only this origin (plus wasm and blob:)", /default-src 'self'/.test(csp) && /'wasm-unsafe-eval'/.test(csp) && !/https?:/.test(csp));
    check("the load-failure notice was removed (main.js ran)", !$("#boot-error"));
    const g = /** @type {any} */ (window).__greenroom;
    check("debug hook present", !!g);
    /** @type {HTMLButtonElement} */ ($("#start-btn")).click();
    check("check screen shows after Start", await until(() => !(/** @type {HTMLElement} */ ($("#check"))).hidden, 15000));
    check("camera stream is live", await until(() => g.state.videoStream?.getVideoTracks()[0]?.readyState === "live", 5000));
    check("microphone stream is live", await until(() => g.state.audioStream?.getAudioTracks()[0]?.readyState === "live", 5000));
    const camOpts = /** @type {HTMLSelectElement} */ ($("#camera-select")).options.length;
    const micOpts = /** @type {HTMLSelectElement} */ ($("#mic-select")).options.length;
    check("camera and microphone pickers list devices", camOpts >= 1 && micOpts >= 1, `${camOpts} cameras, ${micOpts} mics`);
    const t0 = performance.now();
    const modelOk = await until(() => g.state.visionReady || g.state.visionError, 60000);
    check("face model loads under the CSP", modelOk && g.state.visionReady, `${g.state.vision.delegate || g.state.visionError} in ${Math.round(performance.now() - t0)} ms`);

    // The fake mic beeps; the meter should move.
    g.state.meterHistory.length = 0;
    await sleep(3000);
    const h = g.state.meterHistory.slice();
    const max = Math.max(...h), min = Math.min(...h);
    check("the mic meter moves", h.length > 20 && max - min > 6 && max > -60, `${h.length} readings, ${min.toFixed(0)}…${max.toFixed(0)} dB`);
    const level = parseFloat(/** @type {HTMLElement} */ ($("#meter")).style.getPropertyValue("--level"));
    check("meter is a labeled role=meter that drives the VU needle", $("#meter")?.getAttribute("role") === "meter" && !!$("#meter")?.getAttribute("aria-label") && Number.isFinite(level) && !!$("#meter-needle"), String(level));

    // The fake camera shows no face.
    const live = $("#instruction");
    check("instruction line is an aria-live region", live?.getAttribute("aria-live") === "polite");
    check("with no face in view, the instruction asks you into view", await until(() => /Move into view/.test(g.instruction), 5000), g.instruction);
    check("the check row shows every area", document.querySelectorAll("#check-row li").length === 5);
    check("the video is mirrored like a call app", getComputedStyle(/** @type {HTMLElement} */ ($("#video"))).transform !== "none");

    // Every control has a name and a 44 px target.
    const small = [...document.querySelectorAll("#check button, #check select, #check a.btn")]
      .filter((el) => (/** @type {HTMLElement} */ (el)).offsetParent !== null)
      .filter((el) => el.getBoundingClientRect().height < 44)
      .map((el) => el.id || el.textContent);
    check("visible controls are at least 44 px tall", small.length === 0, small.join(", "));
    const unlabeled = [...document.querySelectorAll("select")].filter((s) => !document.querySelector(`label[for="${s.id}"]`));
    check("every picker has a label", unlabeled.length === 0);

    // A short preview recording, kept in memory and discarded.
    await g.record(1200);
    const src = /** @type {HTMLVideoElement} */ ($("#preview-video")).src;
    check("preview recording plays from memory (blob:)", src.startsWith("blob:") && !(/** @type {HTMLElement} */ ($("#preview"))).hidden, src.slice(0, 20));
    g.discardPreview();
    check("discard throws the preview away", !g.state.previewUrl && (/** @type {HTMLElement} */ ($("#preview"))).hidden);

    // Only the device choice is stored.
    check("localStorage holds only the device setting", Object.keys(localStorage).every((k) => k === "greenroom.devices"), Object.keys(localStorage).join(","));
    // No resources from anywhere but this origin.
    const foreign = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => !u.startsWith(location.origin) && !u.startsWith("blob:") && !u.startsWith("data:"));
    check("every resource came from this origin", foreign.length === 0, foreign.join(", "));
  } catch (err) {
    check("smoke test ran to the end", false, err instanceof Error ? err.message : String(err));
  }
  return results;
})();
