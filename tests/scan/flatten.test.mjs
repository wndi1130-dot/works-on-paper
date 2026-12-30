import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { decode, load } from "../../site/scan/decode.js";
import { flattenPixels, locatePage } from "../../site/scan/marks.js";
import { apply, invert } from "../../site/scan/math.js";
import { flatten } from "../../site/scan/scan.js";
import { drawPage, geometry, makeCode, rgba, shoot } from "../../bench/scan/world.mjs";

await load({ wasmBinary: readFileSync(new URL("../../site/scan/vendor/zxing_reader.wasm", import.meta.url)) });
const geo = await geometry(), code = makeCode(17), usual = { blur: 1, noise: 8, tilt: 25, axis: 40, roll: 6 };
const page = drawPage(geo, code);

async function place(print, view, seed) {
  const { gray, truth } = shoot(geo, print, { ...usual, ...view }, seed), found = (await decode(gray, { budget: Infinity }))[0];
  assert.equal(found?.text, code.text);
  const placed = locatePage(gray, found, geo), back = invert(placed.toImage);
  const rims = [[0, 0], [geo.PAGE.w, 0], [geo.PAGE.w, geo.PAGE.h], [0, geo.PAGE.h]].map(([x, y]) => ({ x, y }));
  const off = Math.max(...rims.map((p) => { const q = apply(back, truth(p)); return 25.4 * Math.hypot(q.x - p.x, q.y - p.y); }));
  return { gray, found, placed, off };
}

test("four marks: the far corners of the page within 1.5 mm", async () => {
  for (let seed = 1; seed <= 4; seed++) {
    const { placed, off } = await place(page, { axis: seed * 85 }, seed);
    assert.deepEqual(placed.marks, ["tl", "tr", "br", "bl"]);
    assert.ok(off <= 1.5, `${off} mm`);
    assert.ok(placed.error < 1.5, `says ${placed.error} mm`);
  }
});

test("only the marks that are printed are found, and fewer marks mean a larger stated error", async () => {
  const some = await place(drawPage(geo, code, { marks: ["br", "bl"] }), {}, 2), none = await place(drawPage(geo, code, { marks: [] }), {}, 2), all = await place(page, {}, 2);
  assert.deepEqual(some.placed.marks, ["br", "bl"]);
  assert.deepEqual(none.placed.marks, []);
  assert.ok(all.placed.error < some.placed.error && some.placed.error < none.placed.error);
});

test("a mark of the wrong shape, or in the wrong place, is not believed", async () => {
  const swapped = { ...geo, MARKS: geo.MARKS.map((m) => ({ ...m, id: { tl: "br", br: "tl", tr: "bl", bl: "tr" }[m.id] })) };
  assert.deepEqual((await place(drawPage(swapped, code), {}, 3)).placed.marks, []);
  const moved = { ...geo, MARKS: geo.MARKS.map((m) => (m.id === "tl" ? { ...m, x: m.x + 0.55, y: m.y + 0.4 } : m)) };
  const { placed, off } = await place(drawPage(moved, code), {}, 3);
  assert.ok(!placed.marks.includes("tl"), `took ${placed.marks}`);
  assert.ok(off < 4, `${off} mm`);
});

test("the flat page looks like the print, and its map leads back to the picture", async () => {
  const { gray, found } = await place(page, {}, 4), width = 850;
  const { flat, map, quality } = flattenPixels(rgba(gray), gray, found, geo, width);
  assert.equal(flat.width, 850);
  assert.equal(flat.height, 1100);
  assert.equal(quality.marks, 4);
  const read = (await decode({ width: flat.width, height: flat.height, data: flat.data.filter((_, i) => i % 4 === 0) }, { budget: Infinity }))[0];
  assert.equal(read?.text, code.text);
  const dot = width / geo.PAGE.w, m = geo.CODE.size / (code.size + 8);
  assert.ok(Math.hypot(read.corners[0].x - (geo.CODE.x + 4 * m) * dot, read.corners[0].y - (geo.CODE.y + 4 * m) * dot) < 1.5);
  const p = apply(map, read.corners[0]);
  assert.ok(Math.hypot(p.x - found.corners[0].x, p.y - found.corners[0].y) < 2.5);
});

test("a close look with the phone leaned over: what lies behind the camera is white, the square is not", async () => {
  for (const [tilt, axis] of [[40, 0], [55, 0], [55, 180], [50, 90], [50, 270]]) {
    const { gray } = shoot(geo, page, { width: 1440, height: 1440, aim: "code", fill: 0.9, tilt, axis, blur: 1, noise: 6 }, 2), found = (await decode(gray, { budget: Infinity }))[0];
    assert.equal(found?.text, code.text, `${tilt} degrees about ${axis}`);
    const { flat } = flattenPixels(rgba(gray), gray, found, geo, 850);
    assert.equal((await decode({ width: flat.width, height: flat.height, data: flat.data.filter((_, i) => i % 4 === 0) }, { budget: Infinity }))[0]?.text, code.text, `flat again from ${tilt} degrees about ${axis}`);
  }
});

test("what cannot be laid flat is refused in words, before any work", async () => {
  const picture = { width: 100, height: 100, data: new Uint8ClampedArray(40000) }, corners = [{ x: 1, y: 1 }, { x: 9, y: 1 }, { x: 9, y: 9 }, { x: 1, y: 9 }];
  for (const [bad, ...args] of /** @type {any[]} */ ([["no-code", null, geo], ["no-code", { version: 17 }, geo], ["no-code", { version: 17, corners: [null, null, null, null] }, geo], ["no-page", { version: 17, corners }, null], ["bad-size", { version: 17, corners }, geo, { width: 32 }], ["bad-size", { version: 17, corners }, geo, { width: NaN }]]))
    await assert.rejects(flatten(picture, ...args), { name: "ScanError", code: bad });
});

test("a code without corners is refused in words", () => {
  const { gray } = shoot(geo, page, usual, 5);
  for (const none of [null, { corners: [], version: 17 }]) assert.throws(() => locatePage(gray, /** @type {any} */ (none), geo), { code: "no-code" });
  assert.throws(() => locatePage(gray, { corners: [1, 1, 1, 1].map(() => ({ x: 5, y: 5 })), version: 17 }, geo), { code: "no-code" });
});
