// Flat to photographed and back. A homography is nine numbers, row by row. Points are { x, y }.
import { ScanError } from "./errors.js";

/** @typedef {{ x: number, y: number }} Point */

/** Solve A x = b for a small square system, or null when it has no single answer. @param {number[][]} A @param {number[]} b @returns {number[] | null} */
export function solve(A, b) {
  const n = b.length, m = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let best = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    if (!(Math.abs(m[best][c]) > 1e-12)) return null;
    [m[c], m[best]] = [m[best], m[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      if (f !== 0) for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
    }
  }
  const answer = m.map((row, i) => row[n] / row[i]);
  return answer.every(Number.isFinite) ? answer : null;
}

/** @param {readonly number[]} a @param {readonly number[]} b */
export function multiply(a, b) {
  const out = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
  return out;
}

/** @param {readonly number[]} h */
export function invert([a, b, c, d, e, f, g, h, i]) {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D);
}

/** @param {readonly number[]} h @param {Point} p @returns {Point} */
export function apply(h, { x, y }) {
  const w = h[6] * x + h[7] * y + h[8];
  return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
}

/** Move the points around zero and to about size one, so that the equations below are well behaved. @param {readonly Point[]} points */
function tidy(points) {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length, cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  const far = points.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / points.length || 1, k = Math.SQRT2 / far;
  return { to: [k, 0, -k * cx, 0, k, -k * cy, 0, 0, 1], k };
}

/** The two rows of derivatives of a mapped point with h[8] = 1. @param {readonly number[]} h @param {Point} p */
function slopes(h, { x, y }) {
  const w = h[6] * x + h[7] * y + h[8], q = apply(h, { x, y });
  return { q, rows: [[x / w, y / w, 1 / w, 0, 0, 0, (-q.x * x) / w, (-q.x * y) / w], [0, 0, 0, x / w, y / w, 1 / w, (-q.y * x) / w, (-q.y * y) / w]] };
}

/**
 * The homography that carries `from` onto `to`: exact for four points, least squares in the picture for more.
 * Its third row gives a positive number for what lies before the camera, as the given points do, and a negative one for what lies behind.
 * @param {readonly Point[]} from @param {readonly Point[]} to @param {readonly number[]} [weights] how much to trust each point, 1 when left out
 * @returns {{ h: number[], cov: number[][] | null, tidyTo: number[], tidyFrom: number[], k: number } | null}
 */
export function fit(from, to, weights) {
  if (!(from?.length >= 4) || from.length !== to?.length || ![...from, ...to].every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))) return null;
  const a = tidy(from), b = tidy(to), P = from.map((p) => apply(a.to, p)), Q = to.map((p) => apply(b.to, p));
  /** @param {(i: number) => { rows: number[][], right: number[] }} rowsOf */
  const squares = (rowsOf) => {
    const N = Array.from({ length: 8 }, () => new Array(8).fill(0)), r = new Array(8).fill(0);
    for (let i = 0; i < P.length; i++) {
      const w = (weights?.[i] ?? 1) ** 2, { rows, right } = rowsOf(i);
      for (let e = 0; e < 2; e++) for (let j = 0; j < 8; j++) {
        r[j] += w * rows[e][j] * right[e];
        for (let k = 0; k < 8; k++) N[j][k] += w * rows[e][j] * rows[e][k];
      }
    }
    return { N, r };
  };
  const first = squares((i) => {
    const { x, y } = P[i], { x: u, y: v } = Q[i];
    return { rows: [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]], right: [u, v] };
  });
  let h = solve(first.N, first.r);
  if (!h) return null;
  h.push(1);
  /** @type {number[][] | null} */ let normal = null;
  for (let turn = 0; turn < 6; turn++) { // from least algebra to least distance in the picture
    const now = /** @type {number[]} */ (h);
    const { N, r } = squares((i) => { const { q, rows } = slopes(now, P[i]); return { rows, right: [Q[i].x - q.x, Q[i].y - q.y] }; });
    normal = N;
    const step = solve(N, r);
    if (!step) break;
    for (let j = 0; j < 8; j++) now[j] += step[j];
    if (Math.max(...step.map(Math.abs)) < 1e-10) break;
  }
  const full = multiply(invert(b.to), multiply(h, a.to)), length = Math.hypot(...full), flat = h[0] * (h[4] - h[5] * h[7]) - h[1] * (h[3] - h[5] * h[6]) + h[2] * (h[3] * h[7] - h[4] * h[6]);
  // Points on one line, or one of them on the horizon: no camera sees a page like that.
  if (!Number.isFinite(length) || !(Math.abs(flat) > 1e-9) || !P.every((p) => /** @type {number[]} */ (h)[6] * p.x + /** @type {number[]} */ (h)[7] * p.y + 1 > 1e-6)) return null;
  const unit = Math.abs(full[8]) > 1e-9 * length ? Math.abs(full[8]) : length; // the horizon may well run through the corner of the page
  return { h: full.map((v) => v / unit), cov: normal, tidyTo: b.to, tidyFrom: a.to, k: b.k };
}

/**
 * How far, in picture pixels, the fitted place of a point is likely to be off, when each fitted point was off by about one pixel.
 * @param {NonNullable<ReturnType<typeof fit>>} fitted @param {Point} point
 */
export function doubt(fitted, point) {
  if (!fitted.cov) return Infinity;
  const inner = multiply(fitted.tidyTo, multiply(fitted.h, invert(fitted.tidyFrom))).map((v, _, all) => v / all[8]);
  const { rows } = slopes(inner, apply(fitted.tidyFrom, point));
  let sum = 0;
  for (const row of rows) {
    const s = solve(fitted.cov, row);
    if (!s) return Infinity;
    sum += row.reduce((t, v, i) => t + v * s[i], 0);
  }
  return Number.isFinite(sum) ? Math.sqrt(Math.max(0, sum)) : Infinity; // both sides are in tidy units, so the scale cancels
}

/** @param {readonly Point[]} from @param {readonly Point[]} to four points each @returns {number[]} */
export function homography(from, to) {
  const found = fit(from, to);
  if (!found) throw new ScanError("bad-points", "Four points are needed, no three of them on one line.");
  return found.h;
}
