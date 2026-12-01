/* Greenroom · © 2026 Silverlight DevTech. All rights reserved. */
import test from "node:test";
import assert from "node:assert/strict";
import { chooseInstruction, Hysteresis, PRIORITY, GROUPS, groupLevels, textFor, READY_TEXT } from "../../src/guidance/instructions.js";

/** @typedef {import("../../src/analysis/framing.js").Check} Check */
/** @type {(id: string, level: "pass" | "warn" | "fail", data?: any) => Check} */
const ck = (id, level, data) => ({ id, level, data });

test("every check in a group has a priority and text", () => {
  for (const g of GROUPS) {
    for (const id of g.checks) {
      assert.ok(PRIORITY.includes(/** @type {any} */ (id)), id);
      assert.ok(textFor({ id, level: "fail" }), id);
    }
  }
});

test("fails beat warnings, and higher priority wins within a level", () => {
  const i = chooseInstruction([ck("mic-test", "warn"), ck("light-dark", "fail"), ck("framing-size", "fail", { direction: "closer" })]);
  assert.equal(i.level, "fail");
  assert.match(i.text, /closer/);
  const j = chooseInstruction([ck("mic-test", "warn"), ck("camera-height", "warn", { camera: "low" })]);
  assert.match(j.text, /Raise your laptop/);
});

test("the voice test asks for the test sentence", () => {
  assert.match(chooseInstruction([ck("mic-test", "warn")]).text, /testing, one, two, three/i);
});

test("everything passing, or only the advisory background warning, is ready", () => {
  assert.equal(chooseInstruction([ck("face-count", "pass"), ck("mic-level", "pass")]).text, READY_TEXT);
  assert.equal(chooseInstruction([ck("face-count", "pass"), ck("background", "warn")]).key, "ready");
});

test("directions read in the person's terms", () => {
  assert.match(textFor(ck("framing-center", "fail", { move: "left" })) ?? "", /to your left/);
  assert.match(textFor(ck("light-even", "fail", { darkerSide: "right" })) ?? "", /right side/);
  assert.match(textFor(ck("camera-height", "fail", { camera: "high" })) ?? "", /Lower the camera/);
});

test("group levels are the worst check in each group; empty groups are null", () => {
  const g = Object.fromEntries(groupLevels([ck("face-count", "pass"), ck("framing-eyes", "warn"), ck("light-dark", "fail")]).map((x) => [x.id, x.level]));
  assert.equal(g.framing, "warn");
  assert.equal(g.lighting, "fail");
  assert.equal(g.mic, null);
});

test("hysteresis: a new instruction must hold before it shows", () => {
  const h = new Hysteresis(900);
  const a = { key: "a" }, b = { key: "b" };
  assert.equal(h.update(a, 0).key, "a");
  assert.equal(h.update(b, 100).key, "a"); // candidate b starts
  assert.equal(h.update(b, 900).key, "a"); // 800 ms: not yet
  assert.equal(h.update(b, 1000).key, "b"); // 900 ms: switch
});

test("hysteresis: flicker never switches, and returning to the current one cancels the candidate", () => {
  const h = new Hysteresis(900);
  const a = { key: "a" }, b = { key: "b" }, c = { key: "c" };
  h.update(a, 0);
  for (let t = 100; t < 5000; t += 200) assert.equal(h.update(t % 400 === 100 ? b : c, t).key, "a");
  assert.equal(h.update(a, 5500).key, "a");
  h.update(b, 6000);
  h.update(a, 6500);
  assert.equal(h.update(b, 7000).key, "a"); // b starts over at 7000
  assert.equal(h.update(b, 7950).key, "b");
  h.reset();
  assert.equal(h.update(c, 8000).key, "c");
});
