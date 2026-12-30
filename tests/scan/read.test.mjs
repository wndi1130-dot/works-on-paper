import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCodes, ScanError, warm } from "../../site/scan/scan.js";
import { drawPage, geometry, makeCode, codeFor, rgba, shoot, stain } from "../../bench/scan/world.mjs";

await warm({ wasmBinary: readFileSync(new URL("../../site/scan/vendor/zxing_reader.wasm", import.meta.url)) });
const geo = await geometry(), code = makeCode(20), page = drawPage(geo, code), forever = { budget: Infinity };
const usual = { blur: 1, noise: 8, axis: 30, roll: 7 };

/** Largest distance between the corners found and the real ones, in pixels. */
function offBy(found, truth, of = code) {
  const m = geo.CODE.size / (of.size + 8), n = of.size;
  return Math.max(...[[0, 0], [n, 0], [n, n], [0, n]].map(([x, y], i) => { const p = truth({ x: geo.CODE.x + (x + 4) * m, y: geo.CODE.y + (y + 4) * m }); return Math.hypot(p.x - found.corners[i].x, p.y - found.corners[i].y); }));
}

test("a flat page: text, version, level and corners", async () => {
  const { gray, truth } = shoot(geo, page, { ...usual, tilt: 0 }, 1);
  const [one, ...more] = await readCodes(rgba(gray));
  assert.equal(more.length, 0);
  assert.equal(one.text, code.text);
  assert.equal(one.version, 20);
  assert.equal(one.level, "M");
  assert.ok(offBy(one, truth) < 1.5);
});

for (const [name, view] of Object.entries({
  "45 degrees, whole page in a 1440 px frame, under 2 px a module": { tilt: 45, axis: 95, roll: 15 },
  "far away: the page fills half of the frame": { tilt: 10, fill: 0.55 },
  "out of focus": { tilt: 10, blur: 1.8 },
  "a crease of 20 degrees through the code": { tilt: 15, folds: [{ at: 8.7, angle: 20 }] },
  "a dark, uneven kitchen": { tilt: 20, light: 0.85 },
  "a bad photocopy": { tilt: 20, photocopy: 1 },
  "a thumb over a tenth of it": { tilt: 20, thumb: { share: 0.1, free: true } },
})) test(name, async () => {
  const { gray, truth } = shoot(geo, view.photocopy ? drawPage(geo, code, { photocopy: 1 }) : page, { ...usual, ...view }, 3);
  const [one] = await readCodes(rgba(gray), forever);
  assert.equal(one?.text, code.text);
  assert.ok(offBy(one, truth) < 4, `corners off by ${offBy(one, truth)}`);
});

test("a slow phone looks at a photograph until it finds something, and at a frame of the camera no longer than it was told", async (t) => {
  const { gray } = shoot(geo, page, { ...usual, tilt: 20, light: 0.85 }, 3), clock = performance.now.bind(performance);
  assert.equal((await readCodes(rgba(gray), forever))[0]?.text, code.text);
  let late = 0; t.mock.method(performance, "now", () => clock() + (late += 700)); // every look at the clock comes 0.7 seconds later
  assert.equal((await readCodes(rgba(gray)))[0]?.text, code.text);
  assert.equal((await readCodes(rgba(gray), { budget: 600 })).length, 0);
});

test("a coffee ring over the code", async () => {
  const { gray } = shoot(geo, stain(page, geo, 0.1, 4), { ...usual, tilt: 10 }, 4);
  assert.equal((await readCodes(rgba(gray), forever))[0]?.text, code.text);
});

test("two codes on one page, the largest first, and max is kept", async () => {
  const slip = codeFor("https://works-on-paper.vercel.app/r/#L255MFIYP0ET/MGJ1SZNYYMV3INQEHECHR7QGL0", "M");
  const { gray } = shoot(geo, drawPage(geo, code, { slip }), { ...usual, tilt: 15 }, 5), picture = rgba(gray);
  assert.deepEqual((await readCodes(picture, forever)).map((c) => c.text), [code.text, slip.text]);
  assert.equal((await readCodes(picture, { max: 1 })).length, 1);
});

test("a sheet and the name on its corner in a dark kitchen: the small code alone is not all there is", async () => {
  const slip = codeFor("https://works-on-paper.vercel.app/r/#L255MFIYP0ET/MGJ1SZNYYMV3INQEHECHR7QGL0", "M"), both = drawPage(geo, code, { slip });
  for (const seed of [2, 4, 5]) {
    const { gray } = shoot(geo, both, { ...usual, tilt: 20, light: 0.85 }, seed);
    assert.equal((await readCodes(rgba(gray), forever))[0]?.text, code.text, `picture ${seed}`);
  }
});

test("no code: an empty list, for a page, a blank wall and a very small picture", async () => {
  const { gray } = shoot(geo, drawPage(geo, null), { ...usual, tilt: 20 }, 6);
  assert.deepEqual(await readCodes(rgba(gray)), []);
  assert.deepEqual(await readCodes({ width: 640, height: 480, data: new Uint8ClampedArray(640 * 480 * 4).fill(255) }), []);
  assert.deepEqual(await readCodes({ width: 1, height: 1, data: new Uint8ClampedArray(4) }), []);
});

test("a see-through picture counts as black on white", async () => {
  const k = 4, side = (code.size + 8) * k, data = new Uint8ClampedArray(side * side * 4); // clear everywhere, black ink
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const i = Math.floor(x / k) - 4, j = Math.floor(y / k) - 4; if (i >= 0 && j >= 0 && i < code.size && j < code.size && code.dark[j * code.size + i]) data[(y * side + x) * 4 + 3] = 255; }
  assert.equal((await readCodes({ width: side, height: side, data }))[0]?.text, code.text);
});

test("the caller's pixels are not touched", async () => {
  const picture = rgba(shoot(geo, page, { ...usual, tilt: 5 }, 7).gray), before = picture.data.slice();
  await readCodes(picture);
  assert.deepEqual(picture.data, before);
});

test("something that is no picture gives a ScanError", async () => {
  for (const none of [{}, { width: 100, height: 100 }]) await assert.rejects(readCodes(/** @type {any} */ (none)), (error) => error instanceof ScanError && error.code === "not-a-picture" && error.message.length > 10);
});
