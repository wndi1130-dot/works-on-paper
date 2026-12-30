import assert from "node:assert/strict";
import { test } from "node:test";
import { alignmentSquares, decide, findGrids, followGrid, pinGrid, readModules, restoreFixed, sample } from "../../site/scan/regrid.js";
import { drawPage, geometry, makeCode, random, shoot } from "../../bench/scan/world.mjs";

const geo = await geometry();
const wrong = (bits, code) => bits.reduce((n, b, i) => n + (b !== code.dark[i] ? 1 : 0), 0);

test("the fixed parts of versions 4 to 40 are where the standard has them", () => {
  for (let version = 4; version <= 40; version++) {
    const code = makeCode(version);
    assert.equal(wrong(restoreFixed(code.dark, version), code), 0, `version ${version}`); // changes nothing in a sound code
    const blank = restoreFixed(new Uint8Array(code.size ** 2), version);
    for (const { x, y } of alignmentSquares(version)) assert.equal(blank[Math.floor(y) * code.size + Math.floor(x)], 1);
  }
});

test("blurred and noisy modules come back: what 1 px of blur does at 2 px a module, with strong grain", () => {
  const code = makeCode(12), n = code.size, r = random(3), at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : code.dark[y * n + x]);
  const leak = [[0.03, 0.11, 0.03], [0.11, 0.44, 0.11], [0.03, 0.11, 0.03]];
  const looks = Array.from({ length: 5 }, () => Float32Array.from({ length: n * n }, (_, i) => { let ink = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) ink += leak[j + 1][k + 1] * at((i % n) + k, Math.floor(i / n) + j); return 230 - 200 * ink + 30 * r.normal(); }));
  const plain = Uint8Array.from(looks[0], (_, i) => (looks.reduce((s, l) => s + l[i], 0) / 5 < 140 ? 1 : 0));
  assert.ok(wrong(plain, code) > 0.05 * n * n, "the test itself is too easy");
  assert.ok(wrong(decide(looks, n), code) < 0.005 * n * n, `${wrong(decide(looks, n), code)} of ${n * n} wrong`);
});

test("the grid is found and pinned to a third of a pixel, and followed over a crease", () => {
  const code = makeCode(20), print = drawPage(geo, code), m = geo.CODE.size / (code.size + 8);
  for (const [view, find, limit] of [[{ tilt: 30, axis: 40 }, (g, h) => pinGrid(g, h, 20).place, 0.6], [{ tilt: 5, axis: 10, folds: [{ at: 8.7, angle: 20 }] }, (g, h) => followGrid(g, h, 20), 2.5]]) {
    const { gray, truth } = shoot(geo, print, { blur: 1, noise: 8, ...view }, 9), grid = [...findGrids(gray), ...findGrids(gray, true)].find((g) => g.version === 20);
    const place = find(gray, grid.h);
    for (const [x, y] of [[3.5, 3.5], [48, 48], [90, 48], [48, 90]]) { const p = place({ x, y }), q = truth({ x: geo.CODE.x + (x + 4) * m, y: geo.CODE.y + (y + 4) * m }); assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < limit, `${x},${y} off by ${Math.hypot(p.x - q.x, p.y - q.y)}`); }
    assert.ok(wrong(decide(readModules(gray, place, code.size), code.size), code) < 0.03 * code.size ** 2);
  }
});

/** What a camera sees of a code when every module leaks into its neighbours, without any noise. @param {number[][]} leak 3 by 3, adds up to 1 */
function leaky(code, leak) {
  const n = code.size, at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : code.dark[y * n + x]);
  const look = Float32Array.from({ length: n * n }, (_, i) => { let ink = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) ink += leak[j + 1][k + 1] * at((i % n) + k, Math.floor(i / n) + j); return 230 - 200 * ink; });
  return [look, look, look, look, look];
}

test("without noise no module at the edge stays wrong: the margin is not observed and has no say", () => {
  const leak = [[0.03, 0.15, 0.03], [0.15, 0.28, 0.15], [0.03, 0.15, 0.03]], bad = [];
  for (let seed = 1; seed <= 60; seed++) {
    const code = makeCode(4, seed), n = code.size, bits = decide(leaky(code, leak), n);
    bits.forEach((b, i) => { const x = i % n, y = Math.floor(i / n); if (b !== code.dark[i] && (x === 0 || y === 0 || x === n - 1 || y === n - 1)) bad.push(`${seed}:${x},${y}`); });
  }
  assert.deepEqual(bad, []);
});

test("a small code whose data looks like version bits is still tried as what it is", () => {
  const word = (code, turned) => { const out = []; for (let i = 0; i < 18; i++) { const far = code.size - 11 + (i % 3), along = Math.floor(i / 3); out.push(turned ? code.dark[far * code.size + along] : code.dark[along * code.size + far]); } return out; };
  const real = [7, 8, 9].map((v) => word(makeCode(v), false));
  let tried = 0;
  for (const version of [4, 5, 6]) for (let seed = 1, met = 0; seed <= 400 && met < 2; seed++) {
    const code = makeCode(version, seed);
    if (![false, true].some((turned) => real.some((bits, i) => i + 7 - version < 3 + 0.1 * version && bits.filter((b, k) => b !== word(code, turned)[k]).length <= 2))) continue;
    met++; tried++;
    const { gray } = shoot(geo, drawPage(geo, code), { width: 900, height: 1200, aim: "code", fill: 0.7, tilt: 15, axis: 40, roll: 5, blur: 1, noise: 6 }, seed);
    assert.ok(findGrids(gray).some((g) => g.version === version), `version ${version}, seed ${seed}: only ${findGrids(gray).map((g) => g.version)}`);
  }
  assert.ok(tried >= 3, `only ${tried} such codes met`);
});

test("sample() answers for a picture one pixel wide or high", () => {
  assert.equal(sample({ width: 1, height: 1, data: new Uint8Array([128]) }, 0.5, 0.5), 128);
  assert.equal(sample({ width: 1, height: 2, data: new Uint8Array([100, 200]) }, 0.5, 1), 150);
  assert.equal(Math.round(sample({ width: 1, height: 2, data: new Uint8Array([100, 200]) }, 3, 9)), 200);
  assert.equal(sample({ width: 2, height: 1, data: new Uint8Array([100, 200]) }, 1, 0.5), 150);
});
