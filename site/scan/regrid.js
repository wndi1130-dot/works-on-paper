// Reads a code square by square and draws it again, clean.
// A general reader samples each module once. When a module is only two pixels wide its neighbours leak into it, and
// when the paper is creased one flat grid does not fit. Here the grid is pinned to every alignment square, and the
// leak is measured on the code itself and taken back out. The clean drawing goes to the usual decoder.
import { apply, fit, invert, solve } from "./math.js";
import { darkness, findFinders, threes } from "./finders.js";
import { crispen, crop, double, shrink } from "./pixels.js";

/** @typedef {import("./math.js").Point} Point */
/** @typedef {import("./pixels.js").Gray} Gray */
/** @typedef {{ module: Point, image: Point, sure: number }} Pin a printed spot, where it is in the picture, and how well it matched, 0 to 1 */

/** Middles of the alignment squares along one side. @param {number} version @returns {number[]} */
export function alignmentRows(version) {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2, last = version * 4 + 10;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const rows = [6];
  for (let i = count - 2; i >= 0; i--) rows.push(last - i * step);
  return rows;
}

/** @param {number} version */
export function alignmentSquares(version) {
  const rows = alignmentRows(version), end = rows.length - 1, out = [];
  for (let j = 0; j <= end; j++) for (let i = 0; i <= end; i++) if (!((i === 0 && j === 0) || (i === end && j === 0) || (i === 0 && j === end))) out.push({ x: rows[i] + 0.5, y: rows[j] + 0.5 });
  return out;
}

/** @param {Gray} gray @param {number} x @param {number} y in pixels, the first pixel's middle at 0.5 */
export function sample({ width, height, data }, x, y) {
  const u = Math.max(0, Math.min(width - 1.001, x - 0.5)), v = Math.max(0, Math.min(height - 1.001, y - 0.5));
  const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = j * width + i;
  const right = width > 1 ? 1 : 0, down = height > 1 ? width : 0; // a picture one pixel wide has no neighbour to mix in
  return (data[o] * (1 - fx) + data[o + right] * fx) * (1 - fy) + (data[o + down] * (1 - fx) + data[o + down + right] * fx) * fy;
}

/** Rings around a middle: how dark module (dx, dy) is. @type {(d: number) => number} */
const alignmentInk = (d) => (d === 0 || d === 2 ? 1 : 0);
/** @type {(d: number) => number} */
const finderInk = (d) => (d <= 1 || d === 3 ? 1 : 0);

/**
 * Slide a printed square pattern around its expected place until it fits best.
 * @param {Gray} gray @param {(p: Point) => Point} place module to picture @param {Point} at middle of the pattern, in modules
 * @param {number} arms modules on each side of the middle @param {(d: number) => number} ink @param {number} reach how far to look, in modules
 * @returns {Pin}
 */
function pin(gray, place, at, arms, ink, reach) {
  const o = place(at), r = place({ x: at.x + 1, y: at.y }), d = place({ x: at.x, y: at.y + 1 });
  const ax = r.x - o.x, ay = r.y - o.y, bx = d.x - o.x, by = d.y - o.y;
  /** @type {number[][]} */ const [xs, ys, want] = [[], [], []];
  // Four spots in every module.
  for (let j = -arms; j <= arms; j++) for (let i = -arms; i <= arms; i++) for (let q = 0; q < 4; q++) {
    const u = i + (q & 1 ? 0.22 : -0.22), v = j + (q & 2 ? 0.22 : -0.22);
    xs.push(u * ax + v * bx); ys.push(u * ay + v * by); want.push(-ink(Math.max(Math.abs(i), Math.abs(j))));
  }
  const n = want.length, mean = want.reduce((s, v) => s + v, 0) / n, power = Math.sqrt(want.reduce((s, v) => s + (v - mean) ** 2, 0));
  /** @param {number} x @param {number} y */
  const score = (x, y) => {
    let s = 0, ss = 0, sw = 0;
    for (let k = 0; k < n; k++) { const v = sample(gray, x + xs[k], y + ys[k]); s += v; ss += v * v; sw += v * (want[k] - mean); }
    const spread = Math.sqrt(Math.max(0, ss - (s * s) / n));
    return spread < 4 * Math.sqrt(n) ? 0 : sw / (spread * power);
  };
  let best = { x: o.x, y: o.y, s: score(o.x, o.y) };
  for (let step = 0.5, span = reach; step > 0.05; span = step, step /= 2.5) {
    const c = best, turns = Math.ceil(span / step);
    for (let j = -turns; j <= turns; j++) for (let i = -turns; i <= turns; i++) {
      const u = i * step, v = j * step, x = c.x + u * ax + v * bx, y = c.y + u * ay + v * by, s = score(x, y);
      if (s > best.s) best = { x, y, s };
    }
  }
  return { module: at, image: { x: best.x, y: best.y }, sure: best.s };
}

/** @param {number} size @returns {{ at: Point, arms: number, ink: (d: number) => number }[]} */
const finderSpots = (size) => [[3.5, 3.5], [size - 3.5, 3.5], [3.5, size - 3.5]].map(([x, y]) => ({ at: { x, y }, arms: 4, ink: finderInk }));

/**
 * Pin the grid: start from a rough one and work outwards, always from what is already pinned nearby.
 * @param {Gray} gray @param {number[]} rough modules to picture @param {number} version
 * @returns {{ place: (p: Point) => Point, h: number[], lies: boolean, pins: Pin[] } | null} lies: flat, every square where one flat grid has it
 */
export function pinGrid(gray, rough, version) {
  const size = 17 + 4 * version;
  let h = rough;
  /** @type {Pin[]} */ let pins = finderSpots(size).map((f) => pin(gray, (p) => apply(h, p), f.at, f.arms, f.ink, 1.2));
  if (pins.filter((p) => p.sure > 0.5).length < 3) return null;
  const left = alignmentSquares(version).map((at) => ({ at, arms: 2, ink: alignmentInk }));
  while (left.length) { // nearest to the pinned ones first: the guess is best there
    const known = pins.filter((p) => p.sure > 0.55);
    left.sort((a, b) => nearest(known, b.at) - nearest(known, a.at));
    const next = /** @type {typeof left[0]} */ (left.pop());
    pins.push(pin(gray, bend(h, known), next.at, next.arms, next.ink, 1.5));
    const good = pins.filter((p) => p.sure > 0.6);
    if (good.length >= 5) {
      const better = fit(good.map((p) => p.module), good.map((p) => p.image));
      if (better) h = better.h;
    }
  }
  pins = pins.filter((p) => p.sure > 0.55);
  // A pin that disagrees with all of its neighbours sits on data that happens to look like a square.
  const unit = Math.sqrt(Math.abs(areaOf(h, size)));
  const kept = pins.filter((p) => {
    const others = pins.filter((q) => q !== p), guess = bend(h, others)(p.module);
    return p.sure > 0.8 || Math.hypot(guess.x - p.image.x, guess.y - p.image.y) < 0.9 * unit;
  });
  const flat = kept.every((p) => { const q = apply(h, p.module); return Math.hypot(q.x - p.image.x, q.y - p.image.y) < 0.35 * unit; });
  return { place: bend(h, kept), h, lies: flat && kept.length >= 0.85 * (3 + alignmentSquares(version).length), pins: kept };
}

/** @param {Pin[]} pins @param {Point} at */
const nearest = (pins, at) => Math.min(...pins.map((p) => Math.hypot(p.module.x - at.x, p.module.y - at.y)));

/** Picture area of the middle module. @param {number[]} h @param {number} size */
function areaOf(h, size) {
  const m = size / 2, o = apply(h, { x: m, y: m }), r = apply(h, { x: m + 1, y: m }), d = apply(h, { x: m, y: m + 1 });
  return (r.x - o.x) * (d.y - o.y) - (r.y - o.y) * (d.x - o.x);
}

/**
 * The flat grid plus what the pins say about how the paper bends: each pin pulls its surroundings along.
 * @param {number[]} h @param {Pin[]} pins @returns {(p: Point) => Point}
 */
function bend(h, pins) {
  const pulls = pins.map((p) => { const q = apply(h, p.module); return { x: p.module.x, y: p.module.y, dx: p.image.x - q.x, dy: p.image.y - q.y }; });
  return (p) => {
    const q = apply(h, p);
    let w = 0, dx = 0, dy = 0;
    for (const s of pulls) { const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2, k = 1 / (d * d + 20); w += k; dx += k * s.dx; dy += k * s.dy; }
    return w ? { x: q.x + dx / w, y: q.y + dy / w } : q;
  };
}

/**
 * For creased paper. Between two alignment squares a fold can move the grid by several modules, and nothing printed there says so.
 * But the data itself has a beat: samples taken in the middles of modules differ most from each other. So start at the three finder
 * squares, where the grid is certain, and follow the beat outwards, never jumping more than a part of a module at a time.
 * @param {Gray} gray @param {number[]} h @param {number} version @returns {((p: Point) => Point) | null}
 */
export function followGrid(gray, h, version) {
  const size = 17 + 4 * version, gap = 3, arms = 3, count = Math.ceil((size - 7) / gap) + 1;
  const at = (/** @type {number} */ i) => 3.5 + ((size - 7) * i) / (count - 1);
  const shiftX = new Float32Array(count * count), shiftY = new Float32Array(count * count), sure = new Float32Array(count * count), set = new Uint8Array(count * count);
  /** Differences between the middles of modules around a node when the grid is moved by (dx, dy) modules. @param {number} n @param {number} dx @param {number} dy */
  const beat = (n, dx, dy) => {
    const cx = Math.floor(at(n % count)) + 0.5, cy = Math.floor(at(Math.floor(n / count))) + 0.5;
    let s = 0, ss = 0, m = 0;
    for (let j = -arms; j <= arms; j++) for (let i = -arms; i <= arms; i++) {
      const p = apply(h, { x: cx + i + dx, y: cy + j + dy }), v = sample(gray, p.x, p.y);
      s += v; ss += v * v; m++;
    }
    return ss / m - (s / m) ** 2;
  };
  /** @param {number} n @param {number} x @param {number} y @param {number} reach */
  const settle = (n, x, y, reach) => {
    let bx = x, by = y, best = beat(n, x, y), worst = best;
    for (let step = 0.2, span = reach; step > 0.04; span = step, step /= 2) {
      const ox = bx, oy = by, turns = Math.round(span / step);
      for (let j = -turns; j <= turns; j++) for (let i = -turns; i <= turns; i++) {
        if (!i && !j) continue;
        const e = beat(n, ox + i * step, oy + j * step);
        if (e > best) { best = e; bx = ox + i * step; by = oy + j * step; }
        if (e < worst) worst = e;
      }
    }
    const clear = best > 20 ? 1 - worst / best : 0; // no beat under a thumb: go straight on instead
    shiftX[n] = clear > 0.15 ? bx : x; shiftY[n] = clear > 0.15 ? by : y; sure[n] = clear; set[n] = 1;
  };
  const back = invert(h), far = size - 7;
  for (const [X, Y] of [[0, 0], [far, 0], [0, far]]) {
    // Each square tells where it is and how the paper lies right there, whatever a crease does further on.
    /** @param {number} x @param {number} y */
    const put = (x, y) => apply(h, { x: X + x, y: Y + y });
    const o = put(3.5, 3.5), r = put(4.5, 3.5), d = put(3.5, 4.5), u = { x: r.x - o.x, y: r.y - o.y }, v = { x: d.x - o.x, y: d.y - o.y };
    const box = fitSquare(gray, { ...o, unit: (Math.hypot(u.x, u.y) + Math.hypot(v.x, v.y)) / 2 }, u, v);
    if (!box) return null;
    const nx = Math.round((X / far) * (count - 1)), ny = Math.round((Y / far) * (count - 1));
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const x = nx + i, y = ny + j, n = y * count + x;
      if (x < 0 || y < 0 || x >= count || y >= count) continue;
      const p = (at(x) - X) / 7, q = (at(y) - Y) / 7;
      const seen = apply(back, { x: box[0].x + p * (box[1].x - box[0].x) + q * (box[3].x - box[0].x), y: box[0].y + p * (box[1].y - box[0].y) + q * (box[3].y - box[0].y) });
      shiftX[n] = seen.x - at(x); shiftY[n] = seen.y - at(y); sure[n] = i || j ? 0.8 : 1; set[n] = 1;
    }
  }
  /**
   * What the settled nodes nearby lead to expect here: a plane through them, the nearest counting most.
   * @param {number} n @param {boolean} self may the node's own value speak too
   */
  const expect = (n, self) => {
    const x = n % count, y = Math.floor(n / count), A = [[1e-6, 0, 0], [0, 0.02, 0], [0, 0, 0.02]], rx = [0, 0, 0], ry = [0, 0, 0];
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const a = x + i, b = y + j, o = b * count + a;
      if (a < 0 || b < 0 || a >= count || b >= count || !set[o] || (o === n && !self)) continue;
      const k = (sure[o] ** 2 + 0.002) / (0.5 + i * i + j * j) ** 1.5, row = [1, i, j];
      for (let p = 0; p < 3; p++) { rx[p] += k * row[p] * shiftX[o]; ry[p] += k * row[p] * shiftY[o]; for (let q = 0; q < 3; q++) A[p][q] += k * row[p] * row[q]; }
    }
    const px = solve(A, rx), py = solve(A, ry);
    return px && py ? { x: px[0], y: py[0] } : { x: shiftX[n], y: shiftY[n] };
  };
  const support = new Float32Array(count * count);
  /** @param {number} n */
  const spreadWord = (n) => { const x = n % count, y = Math.floor(n / count); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < count && b < count) support[b * count + a] += (sure[n] + 0.02) * (i && j ? 0.5 : 1); } };
  for (let n = 0; n < set.length; n++) if (set[n]) spreadWord(n);
  for (let left = set.reduce((n, one) => n - one, set.length); left > 0; left--) { // the best supported node next
    let next = -1;
    for (let n = 0; n < set.length; n++) if (!set[n] && (next < 0 || support[n] > support[next])) next = n;
    const e = expect(next, false);
    settle(next, e.x, e.y, 0.4);
    spreadWord(next);
  }
  for (let n = 0; n < set.length; n++) { const e = expect(n, true); settle(n, e.x, e.y, 0.3); } // once more, now that every side has spoken
  return (p) => {
    const u = Math.min(count - 1.001, Math.max(0, ((p.x - 3.5) / (size - 7)) * (count - 1))), v = Math.min(count - 1.001, Math.max(0, ((p.y - 3.5) / (size - 7)) * (count - 1)));
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, o = j * count + i;
    /** @param {Float32Array} g */
    const mix = (g) => (g[o] * (1 - fx) + g[o + 1] * fx) * (1 - fy) + (g[o + count] * (1 - fx) + g[o + count + 1] * fx) * fy;
    return apply(h, { x: p.x + mix(shiftX), y: p.y + mix(shiftY) });
  };
}

// Where inside a module it is looked at. With modules two pixels wide each spot sees other neighbours, and that is information.
const SPOTS = [[0, 0], [-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]];

/**
 * The brightness of every module at each of the spots.
 * @param {Gray} gray @param {(p: Point) => Point} place @param {number} size @returns {Float32Array[]}
 */
export function readModules(gray, place, size) {
  const out = SPOTS.map(() => new Float32Array(size * size));
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const o = place({ x: i + 0.5, y: j + 0.5 }), r = place({ x: i + 1, y: j + 0.5 }), d = place({ x: i + 0.5, y: j + 1 });
    for (let q = 0; q < SPOTS.length; q++) {
      const u = SPOTS[q][0] * 2, v = SPOTS[q][1] * 2;
      out[q][j * size + i] = sample(gray, o.x + u * (r.x - o.x) + v * (d.x - o.x), o.y + u * (r.y - o.y) + v * (d.y - o.y));
    }
  }
  return out;
}

/**
 * Dark or light, with the leak from the neighbours taken out.
 * The leak is the same for the whole code, so it can be learned from a first rough answer that is mostly right.
 * @param {Float32Array[]} looks @param {number} size
 * @param {number} [reach] modules on each side that share one light: wide is steadier, narrow follows the edge of a stain or a shadow
 * @returns {Uint8Array} 1 is dark
 */
export function decide(looks, size, reach = 12) {
  const n = size * size, mean = new Float32Array(n);
  for (const look of looks) for (let i = 0; i < n; i++) mean[i] += look[i] / looks.length;
  const { middle, half } = localMiddle(mean, size, reach);
  // One row of white margin all around, so that the edge needs no special case.
  const W = size + 2, around = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1], bit = new Int8Array(W * W).fill(-1);
  /** @param {(i: number, k: number) => void} visit with margin, without */
  const inside = (visit) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) visit((y + 1) * W + x + 1, y * size + x); };
  const seen = looks.map((look) => { const v = new Float32Array(W * W); inside((i, k) => { v[i] = (middle[k] - look[k]) / half[k]; }); return v; }); // dark is about +1, light about -1
  const sum = new Float32Array(W * W);
  inside((i) => { for (const v of seen) sum[i] += v[i]; });
  inside((i) => { bit[i] = sum[i] * 1.6 > 0.3 * (sum[i - 1] + sum[i + 1] + sum[i - W] + sum[i + W]) ? 1 : -1; });
  const rest = seen.map(() => new Float32Array(W * W)), row = new Float64Array(10);
  /**
   * Deciding one module at a time can get stuck where several would have to change together. So first let every module be
   * anything between light and dark: that problem has one best answer, and rounding it is a good place to start from.
   * @param {number[][]} weights
   */
  const relax = (weights) => {
    const reach = weights.reduce((t, g) => t + g.slice(0, 9).reduce((a, v) => a + Math.abs(v), 0) ** 2, 0); // no step longer than this allows
    let now = Float32Array.from(bit), ahead = Float32Array.from(bit), pace = 1;
    for (let step = 0; step < 40; step++) {
      const pull = new Float32Array(W * W);
      weights.forEach((g, l) => {
        // Written out in full: this is where nearly all the time goes.
        const e = rest[l], v = seen[l], x = ahead, [o, a, b, c, d, f, p, q, r, base] = g;
        for (let y = 1; y <= size; y++) for (let i = y * W + 1, end = i + size; i < end; i++)
          e[i] = v[i] - base - o * x[i] - a * x[i - W - 1] - b * x[i - W] - c * x[i - W + 1] - d * x[i - 1] - f * x[i + 1] - p * x[i + W - 1] - q * x[i + W] - r * x[i + W + 1];
        for (let y = 1; y <= size; y++) for (let i = y * W + 1, end = i + size; i < end; i++)
          pull[i] += o * e[i] + r * e[i - W - 1] + q * e[i - W] + p * e[i - W + 1] + f * e[i - 1] + d * e[i + 1] + c * e[i + W - 1] + b * e[i + W] + a * e[i + W + 1];
      });
      const next = Float32Array.from(now), quicker = (1 + Math.sqrt(1 + 4 * pace * pace)) / 2, glide = (pace - 1) / quicker;
      inside((i) => { next[i] = Math.max(-1, Math.min(1, ahead[i] + pull[i] / reach)); ahead[i] = next[i] + glide * (next[i] - now[i]); });
      now = next; pace = quicker;
    }
    inside((i) => { bit[i] = now[i] > 0 ? 1 : -1; });
  };
  // Nobody looks at the margin, so it can neither be explained better nor worse: it stays out of every sum.
  const observed = new Uint8Array(W * W);
  inside((i) => { observed[i] = 1; });
  let last = "";
  for (let turn = 0; turn < 4; turn++) {
    // seen = own * bit + sum of leak * neighbour + offset, by least squares over the whole code, for each spot
    const A = Array.from({ length: 10 }, () => new Array(10).fill(0)), right = seen.map(() => new Array(10).fill(0));
    row[9] = 1;
    inside((i) => {
      row[0] = bit[i];
      for (let k = 0; k < 8; k++) row[k + 1] = bit[i + around[k]];
      for (let p = 0; p < 10; p++) { for (let q = p; q < 10; q++) A[p][q] += row[p] * row[q]; for (let l = 0; l < seen.length; l++) right[l][p] += row[p] * seen[l][i]; }
    });
    for (let p = 0; p < 10; p++) for (let q = 0; q < p; q++) A[p][q] = A[q][p];
    const w = right.map((r) => solve(A, r));
    if (w.some((one) => !one || one[0] <= 0.03)) break;
    const weights = /** @type {number[][]} */ (w);
    relax(weights);
    const power = new Float64Array(9); // of a module's own look, and of what it leaves in each neighbour, over all spots
    weights.forEach((g, l) => { // what the present answer does not explain
      inside((i) => { let e = seen[l][i] - g[9] - g[0] * bit[i]; for (let k = 0; k < 8; k++) e -= g[k + 1] * bit[i + around[k]]; rest[l][i] = e; });
      power[8] += g[0] * g[0];
      for (let k = 0; k < 8; k++) power[k] += g[8 - k] * g[8 - k];
    });
    let changed = 0;
    for (let pass = 0; pass < 4; pass++) {
      const before = changed;
      inside((i) => { // everything this module left in itself and its neighbours, added up; a change counts for the next one at once
        let own = power[8];
        for (let k = 0; k < 8; k++) if (observed[i + around[k]]) own += power[k];
        let said = own * bit[i];
        for (let l = 0; l < weights.length; l++) { const g = weights[l], e = rest[l]; said += g[0] * e[i]; for (let k = 0; k < 8; k++) said += g[8 - k] * e[i + around[k]]; } // the leak from here to there is the weight of the opposite neighbour
        const now = said > 0 ? 1 : -1;
        if (now === bit[i]) return;
        for (let l = 0; l < weights.length; l++) { const g = weights[l], e = rest[l], d = 2 * now; e[i] -= g[0] * d; for (let k = 0; k < 8; k++) if (observed[i + around[k]]) e[i + around[k]] -= g[8 - k] * d; }
        bit[i] = now;
        changed++;
      });
      if (changed === before) break;
    }
    const same = bit.join("");
    if (same === last) break;
    last = same;
  }
  const out = new Uint8Array(n);
  inside((i, k) => { if (bit[i] > 0) out[k] = 1; });
  return out;
}

/** Halfway between dark and light, and half the distance, around each module. @param {Float32Array} value @param {number} size @param {number} reach */
function localMiddle(value, size, reach) {
  const middle = new Float32Array(size * size), half = new Float32Array(size * size);
  const W = size + 1, sum = new Float64Array(W * W), squares = new Float64Array(W * W);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = value[y * size + x], o = (y + 1) * W + x + 1;
    sum[o] = v + sum[o - 1] + sum[o - W] - sum[o - W - 1];
    squares[o] = v * v + squares[o - 1] + squares[o - W] - squares[o - W - 1];
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const x0 = Math.max(0, x - reach), x1 = Math.min(size, x + reach + 1), y0 = Math.max(0, y - reach), y1 = Math.min(size, y + reach + 1), n = (x1 - x0) * (y1 - y0);
    /** @param {Float64Array} s */
    const total = (s) => s[y1 * W + x1] - s[y0 * W + x1] - s[y1 * W + x0] + s[y0 * W + x0];
    const mean = total(sum) / n;
    middle[y * size + x] = mean; // the mask of a code keeps dark and light near one half each
    half[y * size + x] = Math.max(3, Math.sqrt(Math.max(0, total(squares) / n - mean * mean)));
  }
  return { middle, half };
}

/**
 * The parts that are the same in every code of a version: squares, dotted lines, version bits. They are drawn as they must be,
 * so that a stain on one of them does not hide a code whose data is readable. The data and its error correction are not touched.
 * @param {Uint8Array} dark @param {number} version
 */
export function restoreFixed(dark, version) {
  const size = 17 + 4 * version, out = Uint8Array.from(dark);
  /** @param {number} x @param {number} y @param {number} ink */
  const set = (x, y, ink) => { if (x >= 0 && y >= 0 && x < size && y < size) out[y * size + x] = ink; };
  for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 ? 0 : 1); set(6, i, i % 2 ? 0 : 1); }
  for (const [spots, arms, ink] of /** @type {const} */ ([[alignmentSquares(version), 2, alignmentInk], [[{ x: 3, y: 3 }, { x: size - 4, y: 3 }, { x: 3, y: size - 4 }], 4, finderInk]]))
    for (const { x, y } of spots) for (let j = -arms; j <= arms; j++) for (let i = -arms; i <= arms; i++) set(Math.floor(x) + i, Math.floor(y) + j, ink(Math.max(Math.abs(i), Math.abs(j))));
  if (version >= 7) for (let bits = versionBits(version), i = 0; i < 18; i++) {
    const far = size - 11 + (i % 3), along = Math.floor(i / 3), ink = (bits >>> i) & 1;
    set(far, along, ink); set(along, far, ink);
  }
  return out;
}

/** A clean drawing for the decoder: four pixels a module, white margin. @param {Uint8Array} bits @param {number} version @returns {Gray} */
export function redraw(bits, version) {
  const size = 17 + 4 * version, dark = restoreFixed(bits, version);
  const k = 4, side = (size + 8) * k, data = new Uint8Array(side * side).fill(255);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) if (dark[j * size + i]) for (let y = 0; y < k; y++) data.fill(0, ((j + 4) * k + y) * side + (i + 4) * k, ((j + 4) * k + y) * side + (i + 5) * k);
  return { width: side, height: side, data };
}

/**
 * The four corners of a finder square, to a fraction of a pixel: the printed pattern itself is stretched and slid until it matches.
 * @param {Gray} gray @param {Point & { unit: number }} f @param {Point} u towards the next square across @param {Point} v towards the next one down
 * @returns {Point[] | null} top left, top right, bottom right, bottom left
 */
function fitSquare(gray, f, u, v) {
  const lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y), n = SQUARE.length;
  /** @param {number[]} p middle, module across, module down */
  const score = ([cx, cy, ax, ay, bx, by]) => {
    let s = 0, ss = 0, sw = 0;
    for (const [i, j, ink] of SQUARE) { const x = sample(gray, cx + i * ax + j * bx, cy + i * ay + j * by); s += x; ss += x * x; sw += x * ink; }
    const spread = Math.sqrt(Math.max(0, ss - (s * s) / n));
    return spread < 4 * Math.sqrt(n) ? 0 : sw / (spread * SQUARE_POWER);
  };
  /** @type {number[]} */ let best = [];
  let most = 0;
  for (const a of [0.55, 0.7, 0.85, 1, 1.2]) for (const b of [0.55, 0.7, 0.85, 1, 1.2]) {
    const p = [f.x, f.y, (u.x / lu) * f.unit * a, (u.y / lu) * f.unit * a, (v.x / lv) * f.unit * b, (v.y / lv) * f.unit * b], s = score(p);
    if (s > most) { most = s; best = p; }
  }
  if (most < 0.25) return null;
  for (let step = 0.16 * f.unit; step > 0.004 * f.unit; step /= 2) for (let turn = 0, moved = true; moved && turn < 8; turn++) {
    moved = false;
    for (let k = 0; k < 6; k++) for (const way of [k < 2 ? 2 * step : step, k < 2 ? -2 * step : -step]) {
      const p = [...best];
      p[k] += way;
      const s = score(p);
      if (s > most) { most = s; best = p; moved = true; break; }
    }
  }
  const [cx, cy, ax, ay, bx, by] = best;
  return most < 0.6 ? null : [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5]].map(([i, j]) => ({ x: cx + i * ax + j * bx, y: cy + i * ay + j * by }));
}

/** The printed finder with its white rim: place in modules from the middle, and ink with the average taken off. */
const SQUARE = (() => {
  const out = [];
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) for (const [p, q] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) out.push([i + p, j + q, -finderInk(Math.max(Math.abs(i), Math.abs(j)))]);
  const mean = out.reduce((s, r) => s + r[2], 0) / out.length;
  return out.map(([i, j, ink]) => [i, j, ink - mean]);
})();
const SQUARE_POWER = Math.sqrt(SQUARE.reduce((s, r) => s + r[2] ** 2, 0));

/** The 18 printed bits of a version, from version 7 up. @param {number} version */
function versionBits(version) {
  let rest = version;
  for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
  return (version << 12) | rest;
}

/**
 * The version as printed next to the two outer squares. Read from the square itself, so a crease elsewhere does no harm.
 * @param {Gray} gray @param {Point[]} right corners of the top right square @param {Point[]} low corners of the bottom left square
 * @returns {{ version: number, wrong: number }}
 */
function printedVersion(gray, right, low) {
  let best = { version: 0, wrong: 18 };
  for (const [box, turned] of /** @type {const} */ ([[right, false], [low, true]])) {
    const ax = (box[1].x - box[0].x) / 7, ay = (box[1].y - box[0].y) / 7, bx = (box[3].x - box[0].x) / 7, by = (box[3].y - box[0].y) / 7, seen = [];
    for (let i = 0; i < 18; i++) {
      const far = (i % 3) - 4 + 0.5, along = Math.floor(i / 3) + 0.5, p = turned ? along : far, q = turned ? far : along;
      seen.push(sample(gray, box[0].x + p * ax + q * bx, box[0].y + p * ay + q * by));
    }
    const middle = (Math.min(...seen) + Math.max(...seen)) / 2;
    for (let version = 7; version <= 40; version++) {
      const bits = versionBits(version);
      let wrong = 0;
      for (let i = 0; i < 18; i++) if (((bits >>> i) & 1) !== (seen[i] < middle ? 1 : 0)) wrong++;
      if (wrong < best.wrong) best = { version, wrong };
    }
  }
  return best;
}

/** How well the dotted lines between the three squares alternate, -1 to 1. @param {Gray} gray @param {number[]} h @param {number} size */
function dotted(gray, h, size) {
  let s = 0, total = 0;
  for (let i = 8; i < size - 8; i++) for (const p of [{ x: i + 0.5, y: 6.5 }, { x: 6.5, y: i + 0.5 }]) {
    const here = apply(h, p), across = p.y === 6.5, a = apply(h, across ? { x: p.x - 1, y: p.y } : { x: p.x, y: p.y - 1 }), b = apply(h, across ? { x: p.x + 1, y: p.y } : { x: p.x, y: p.y + 1 });
    const d = (sample(gray, a.x, a.y) + sample(gray, b.x, b.y)) / 2 - sample(gray, here.x, here.y);
    s += i % 2 === 0 ? d : -d; total += Math.abs(d);
  }
  return total ? s / total : 0;
}

/**
 * First guesses of the grid of every code that seems to be there.
 * @param {Gray} gray @param {boolean} [closer] look for smaller and more blurred squares; slower, and more false alarms
 * @returns {{ h: number[], version: number, score: number }[]} the likeliest first
 */
export function findGrids(gray, closer = false) {
  // Very large pictures are searched at half size; the grid is then pinned on the full one.
  const k = Math.min(gray.width, gray.height) > 2000 ? 2 : 1, small = k === 1 ? gray : shrink(gray, k);
  // Near surroundings show small and blurred squares, wide ones show large squares. Both answers are kept.
  /** @type {import("./finders.js").Finder[]} */ const finders = [];
  /** @param {Gray} view @param {number} reach @param {number} scale @param {number} [left] @param {number} [top] where the view lies in the picture */
  const search = (view, reach, scale, left = 0, top = 0) => {
    for (const f of findFinders(view, darkness(view, reach))) {
      const one = { x: left + f.x * scale, y: top + f.y * scale, unit: f.unit * scale, hits: f.hits, worth: f.worth }, old = finders.find((q) => Math.hypot(q.x - one.x, q.y - one.y) < 2 * one.unit);
      if (!old) finders.push(one); else if (old.worth < one.worth) Object.assign(old, one);
    }
    finders.sort((p, q) => q.worth - p.worth).splice(24);
  };
  if (!closer) {
    search(small, 8, k); search(small, 24, k);
    if (Math.min(small.width, small.height) > 900) search(shrink(small, 2), 24, 2 * k); // a code that fills the picture
  } else {
    search(small, 5, k); search(crispen(small), 5, k);
    if (Math.min(small.width, small.height) > 600) search(crispen(shrink(small, 2)), 5, 2 * k); // half size makes a heavy blur a light one
    // Seen at a slant the third square can be squeezed to a pixel and a half a module. Two certain ones say where to look with a larger glass.
    const [p, q] = finders;
    if (p && q && q.worth > 0.5 * p.worth) {
      const far = Math.hypot(p.x - q.x, p.y - q.y) * 1.25 + 8 * p.unit, part = crop(small, { x: ((p.x + q.x) / 2 - far) / k, y: ((p.y + q.y) / 2 - far) / k, w: (2 * far) / k, h: (2 * far) / k });
      if (part.gray.width * part.gray.height < 2e6) {
        const large = crispen(crispen(double(part.gray)));
        for (const reach of [14, 9]) search(large, reach, k / 2, part.x * k, part.y * k);
      }
    }
  }
  const out = [];
  for (const { tl, tr, bl } of threes(finders)) {
    const u = { x: tr.x - tl.x, y: tr.y - tl.y }, v = { x: bl.x - tl.x, y: bl.y - tl.y };
    const boxes = [tl, tr, bl].map((f) => fitSquare(gray, f, u, v));
    if (boxes.some((b) => b === null)) continue;
    const [a, b, c] = /** @type {Point[][]} */ (boxes);
    /** @param {Point} p @param {Point} q */
    const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    // Along a line seen at an angle, a distance is the number of modules times the geometric mean of the module at both ends.
    const across = (7 * Math.hypot(u.x, u.y)) / Math.sqrt(far(a[3], a[2]) * far(b[3], b[2])), down = (7 * Math.hypot(v.x, v.y)) / Math.sqrt(far(a[1], a[2]) * far(c[1], c[2]));
    const guess = ((across + down) / 2 + 7 - 17) / 4;
    if (!(guess > 0.3 && guess < 43) || Math.abs(across - down) > 0.3 * (across + down)) continue;
    /** @param {number} version */
    const attempt = (version) => {
      const size = 17 + 4 * version, from = [[0, 0], [size - 7, 0], [0, size - 7]].flatMap(([x, y]) => [{ x, y }, { x: x + 7, y }, { x: x + 7, y: y + 7 }, { x, y: y + 7 }]);
      const fitted = fit(from, [...a, ...b, ...c]);
      return fitted && { h: fitted.h, version, score: dotted(gray, fitted.h, size) };
    };
    const printed = printedVersion(gray, b, c), least = Math.max(1, Math.floor(guess - 1.5));
    const told = printed.wrong <= 3 && Math.abs(printed.version - guess) < 3 + 0.1 * guess ? attempt(printed.version) : null;
    if (told) { // on creased paper the dotted lines are not where they should be
      told.score = Math.max(told.score, 1 - printed.wrong * 0.2);
      if (told.score > 0.25) out.push(told);
    }
    // Codes below version 7 carry no version bits, and their data can look like some. So a small code is measured as well.
    if (told && least >= 7) continue;
    let best = null;
    for (let version = least; version <= Math.min(40, Math.ceil(guess + 1.5)); version++) {
      const one = attempt(version);
      if (one && (!best || one.score > best.score)) best = one;
    }
    if (best && best.score > 0.25 && best.version !== told?.version) out.push(best);
  }
  return out.sort((p, q) => q.score - p.score).slice(0, 6);
}
