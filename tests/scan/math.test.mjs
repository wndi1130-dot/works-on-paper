import assert from "node:assert/strict";
import { test } from "node:test";
import { apply, doubt, fit, homography, invert, multiply, solve } from "../../site/scan/math.js";
import { random } from "../../bench/scan/world.mjs";

const close = (a, b, slack = 1e-6) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < slack, `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
const square = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
const bent = [{ x: 310, y: 205 }, { x: 890, y: 260 }, { x: 1010, y: 940 }, { x: 250, y: 780 }];

test("four points map exactly, there and back", () => {
  const h = homography(square, bent), back = invert(h);
  square.forEach((p, i) => { close(apply(h, p), bent[i]); close(apply(back, bent[i]), p); });
  const one = multiply(h, back).map((v, _, all) => v / all[8]);
  [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => assert.ok(Math.abs(one[i] - v) < 1e-9));
});

test("three points on one line are refused, not turned into nonsense", () => {
  assert.throws(() => homography([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }], bent), { name: "ScanError", code: "bad-points" });
  assert.equal(fit(square.slice(0, 3), bent.slice(0, 3)), null);
});

test("points a camera cannot have seen are refused", () => {
  assert.equal(fit(square, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }]), null, "a square seen as a line and a point");
  assert.equal(fit(square, square.map(() => ({ x: 5, y: 5 }))), null, "all in one place");
  assert.equal(fit(square, [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 1 }]), null, "crossed");
  for (const bad of [null, [], [null, null, null, null], [{ x: NaN, y: 0 }, ...square.slice(1)]]) assert.throws(() => homography(/** @type {any} */ (bad), bent), { code: "bad-points" });
  assert.equal(solve([[1, 0], [NaN, 1]], [1, 2]), null);
});

test("the horizon may run through the corner of the page, and what lies beyond it has a negative third number", () => {
  const seen = [{ x: 200, y: 250 }, { x: 450, y: 250 }, { x: 700, y: 500 }, { x: 200, y: 500 }], h = homography(seen, square); // [1, 0, -200, 0, 2, -500, 0, 1, 0]
  seen.forEach((p, i) => close(apply(h, p), square[i]));
  const third = (/** @type {{ x: number, y: number }} */ { x, y }) => h[6] * x + h[7] * y + h[8];
  assert.ok(seen.every((p) => third(p) > 0));
  assert.ok(third({ x: 200, y: -50 }) < 0);
  assert.ok(doubt(/** @type {any} */ (fit(seen, square)), { x: 5, y: 0 }) > 1e12, "nothing is known about the horizon itself");
});

test("many shaky points: the fit is better than its points, and doubt() foretells how good", () => {
  const h = homography(square, bent), r = random(5), grid = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) grid.push({ x: i / 4, y: j / 4 });
  const far = { x: 2.5, y: 2 }, truth = apply(h, far);
  let square2 = 0, told = 0;
  for (let k = 0; k < 200; k++) {
    const f = fit(grid, grid.map((p) => { const q = apply(h, p); return { x: q.x + r.normal(), y: q.y + r.normal() }; }));
    const q = apply(f.h, far);
    square2 += (q.x - truth.x) ** 2 + (q.y - truth.y) ** 2;
    told += doubt(f, far) ** 2;
  }
  const ratio = Math.sqrt(square2 / told);
  assert.ok(ratio > 0.8 && ratio < 1.25, `real error over foretold error is ${ratio}`);
});
