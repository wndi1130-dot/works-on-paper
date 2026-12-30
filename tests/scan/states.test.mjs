// What happens when answers come late: from a camera that was stopped, from a worker that was dropped. No browser needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Camera } from "../../site/scan/camera.js";
import { toPixels } from "../../site/scan/raster.js";

/** Wait until something is so. @param {() => unknown} so */
const until = async (so) => { for (let i = 0; !so(); i++) { assert.ok(i < 400, "it never came"); await new Promise((done) => setTimeout(done, 5)); } };

test("a lamp that answers after stop() or a restart does not count as on", async () => {
  const answers = [];
  const stream = () => {
    const track = { stop() {}, addEventListener() {}, getSettings: () => ({}), getCapabilities: () => ({ torch: true }), applyConstraints: () => new Promise((yes, no) => answers.push({ yes, no })) };
    return { getTracks: () => [track], getVideoTracks: () => [track] };
  };
  Object.defineProperty(globalThis.navigator, "mediaDevices", { configurable: true, value: { getUserMedia: async () => stream() } });
  const video = /** @type {any} */ ({ setAttribute() {}, async play() {}, pause() {}, requestVideoFrameCallback() {} }), camera = new Camera();
  await camera.start(video);
  const on = camera.setTorch(true);
  answers.shift().yes();
  assert.equal(await on, true);
  assert.equal(camera.torch, true);

  const late = camera.setTorch(true);
  camera.stop();
  answers.shift().yes();
  assert.equal(await late, false);
  assert.equal(camera.torch, false);

  await camera.start(video);
  const older = camera.setTorch(true);
  await camera.start(video);
  answers.shift().yes();
  assert.equal(await older, false);
  assert.equal(camera.torch, false);
  camera.stop();
});

test("a refusal that comes after stop() is not told as one, and a camera without a picture is given back", async () => {
  let refuse = (/** @type {any} */ _) => {}, ended = 0;
  const video = /** @type {any} */ ({ setAttribute() {}, async play() {}, pause() {}, requestVideoFrameCallback() {} }), camera = new Camera();
  const give = (/** @type {any} */ getUserMedia) => Object.defineProperty(globalThis.navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  give(() => new Promise((_, no) => { refuse = no; }));
  const asked = camera.start(video);
  camera.stop();
  refuse(Object.assign(new Error("gone"), { name: "NotAllowedError" }));
  await assert.rejects(asked, { code: "camera-stopped" });
  give(async () => { throw null; });
  await assert.rejects(camera.start(video), { code: "camera-busy" });
  give(async () => ({ getTracks: () => [{ stop() { ended++; } }], getVideoTracks: () => [] }));
  await assert.rejects(camera.start(video), { code: "no-camera" });
  assert.equal(ended, 1);
  assert.equal(camera.running, false);
  await assert.rejects(camera.start(/** @type {any} */ (null)), { code: "no-camera" });
  assert.equal(ended, 1, "the camera was not even asked for");
});

test("the worker answers whatever is thrown in it, with a word for a code", async () => {
  const said = /** @type {any[]} */ ([]);
  let hear = (/** @type {any} */ _) => {};
  /** @type {any} */ (globalThis).self = { addEventListener: (/** @type {string} */ _, /** @type {any} */ on) => { hear = on; }, postMessage: (/** @type {any} */ what) => said.push(what) };
  try {
    const { jobs } = await import("../../site/scan/jobs.js"), real = jobs.read;
    await import("../../site/scan/worker.js");
    for (const thrown of [null, undefined, "words", new DOMException("odd", "EncodingError"), new TypeError("odd")]) {
      jobs.read = async () => { throw thrown; };
      await hear({ data: { id: 7, name: "read", job: {} } });
      assert.deepEqual(said.pop(), { id: 7, error: { code: "failed", message: "The picture could not be read." } });
    }
    jobs.read = real;
    await hear({ data: { id: 8, name: "read", job: { source: {}, options: {} } } });
    assert.equal(said.pop().error.code, "not-a-picture");
  } finally { delete /** @type {any} */ (globalThis).self; }
});

test("a late error of a dropped worker leaves the new worker alone", async () => {
  const made = [];
  globalThis.Worker = /** @type {any} */ (class {
    constructor() { made.push(this); this.jobs = []; this.ended = false; setTimeout(() => this.onmessage?.({ data: { ready: true } })); }
    postMessage(job) { this.jobs.push(job); }
    terminate() { this.ended = true; }
    fail() { this.onerror?.({ preventDefault() {} }); }
    answer() { this.onmessage?.({ data: { id: this.jobs.shift().id, value: [] } }); }
  });
  try {
    const { readCodes } = await import("../../site/scan/scan.js?late-error"), picture = { width: 1, height: 1, data: new Uint8ClampedArray(4) };
    const first = readCodes(picture);
    await until(() => made[0]?.jobs.length);
    made[0].fail();
    await assert.rejects(first, { code: "failed" });
    const second = readCodes(picture);
    await until(() => made[1]?.jobs.length);
    made[0].fail(); // was still in the queue
    made[1].answer();
    assert.deepEqual(await second, []);
    const third = readCodes(picture);
    await until(() => made[1].jobs.length || made.length > 2);
    assert.equal(made.length, 2, "a third worker was started and the second one forgotten");
    assert.equal(made[1].ended, false);
    made[1].answer();
    assert.deepEqual(await third, []);
  } finally { delete globalThis.Worker; }
});

test("only whole, positive sizes and bytes are pixels", async () => {
  for (const [name, source] of Object.entries({
    "no size": { width: 0, height: 0, data: new Uint8ClampedArray(0) },
    "negative size": { width: -2, height: -2, data: new Uint8ClampedArray(16) },
    "half a pixel": { width: 0.5, height: 2, data: new Uint8ClampedArray(4) },
    "32 bit numbers": { width: 2, height: 2, data: new Uint32Array(4) },
    "a bare view": { width: 2, height: 2, data: new DataView(new ArrayBuffer(16)) },
    "too few bytes": { width: 2, height: 2, data: new Uint8Array(12) },
  })) await assert.rejects(toPixels(/** @type {any} */ (source)), { code: "not-a-picture" }, name);
  for (const data of [new Uint8Array(16), new Uint8ClampedArray(16)]) assert.equal((await toPixels(/** @type {any} */ ({ width: 2, height: 2, data }))).width, 2);
});
