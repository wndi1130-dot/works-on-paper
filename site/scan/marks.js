// The page seen square-on. Starts from the code, looks for the four corner marks where they should be, and lets every mark
// that fits pull the page straighter.
import { apply, doubt, fit, homography, invert } from "./math.js";
import { pinGrid, sample } from "./regrid.js";
import { shrink } from "./pixels.js";
import { ScanError } from "./errors.js";

/** @typedef {import("./math.js").Point} Point */
/** @typedef {import("./pixels.js").Gray} Gray */
/** @typedef {{ PAGE: { w: number, h: number }, CODE: { x: number, y: number, size: number }, MARKS: readonly { id: string, x: number, y: number }[], MARK?: number }} Geometry inches */
/** @typedef {{ page: Point, image: Point, weight: number, mark?: string }} Tie a printed spot and where it is in the picture */

const MM = 25.4;
const NEAREST = 0.35; // pixels: no spot is believed to be placed better than this

/** @type {Record<string, (u: number, v: number) => boolean>} is there ink at (u, v) of the mark's own square, 0 to 1 */
const SHAPES = {
  tl: () => true,
  tr: (u, v) => Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.25,
  br: (u, v) => Math.hypot(u - 0.5, v - 0.5) <= 0.5,
  bl: (u, v) => Math.abs(u - 0.5) <= v / 2, // a triangle standing on its base
};

const FINE = 14;      // spots along one mark
const RIM = 7;        // spots of white asked for around it
/** Every mark as a small picture with its rim, average taken off. */
const PRINTS = Object.fromEntries(Object.entries(SHAPES).map(([id, ink]) => {
  const side = FINE + 2 * RIM, spots = new Float32Array(side * side);
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    const u = (i - RIM + 0.5) / FINE, v = (j - RIM + 0.5) / FINE;
    spots[j * side + i] = u >= 0 && v >= 0 && u <= 1 && v <= 1 && ink(u, v) ? -1 : 0;
  }
  const mean = spots.reduce((s, v) => s + v, 0) / spots.length;
  const flat = spots.map((v) => v - mean), power = Math.sqrt(flat.reduce((s, v) => s + v * v, 0));
  return [id, flat.map((v) => v / power)];
}));

/**
 * Look for one mark around the place where it should be.
 * The surroundings are first laid flat with what is known so far, so the mark is upright and of known size.
 * @param {Gray} gray @param {number[]} toImage page inches to picture @param {{ id: string, x: number, y: number }} mark @param {number} size of the mark in inches
 * @param {number} reach how far off it may be, in inches
 * @returns {{ image: Point, sure: number } | null}
 */
export function findMark(gray, toImage, mark, size, reach) {
  const wanted = PRINTS[mark.id];
  if (!wanted) return null;
  const side = FINE + 2 * RIM, dot = size / FINE, turns = Math.ceil(reach / dot), W = side + 2 * turns;
  const left = mark.x - (RIM + turns) * dot, top = mark.y - (RIM + turns) * dot;
  const flat = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = left + (i + 0.5) * dot, y = top + (j + 0.5) * dot, p = apply(toImage, { x, y });
    if (!(toImage[6] * x + toImage[7] * y + toImage[8] > 0 && p.x >= 0 && p.y >= 0 && p.x < gray.width && p.y < gray.height)) { flat[j * W + i] = NaN; continue; }
    flat[j * W + i] = sample(gray, p.x, p.y);
  }
  /** Likeness of the mark at a shift, -1 to 1. @param {number} dx @param {number} dy @param {string} [id] */
  const like = (dx, dy, id = mark.id) => {
    const print = PRINTS[id];
    let s = 0, ss = 0, sw = 0;
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const v = flat[(j + dy) * W + i + dx]; s += v; ss += v * v; sw += v * print[j * side + i]; }
    const n = side * side, spread = Math.sqrt(ss - (s * s) / n);
    return spread > 10 * side ? sw / spread : 0; // NaN, a mark cut off by the edge of the picture, also ends here
  };
  let best = { x: 0, y: 0, s: 0 };
  for (let y = 0; y <= 2 * turns; y += 2) for (let x = 0; x <= 2 * turns; x += 2) { const s = like(x, y); if (s > best.s) best = { x, y, s }; }
  const near = best;
  for (let y = Math.max(0, near.y - 1); y <= Math.min(2 * turns, near.y + 1); y++) for (let x = Math.max(0, near.x - 1); x <= Math.min(2 * turns, near.x + 1); x++) { const s = like(x, y); if (s > best.s) best = { x, y, s }; }
  if (best.s < 0.75) return null;
  for (const other of Object.keys(PRINTS)) if (other !== mark.id && like(best.x, best.y, other) > best.s) return null; // some other shape
  // Between the spots: the top of a parabola through the best and its neighbours.
  /** @param {number} a @param {number} b @param {number} c */
  const top3 = (a, b, c) => { const d = a - 2 * b + c; return d < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0; };
  const inside = best.x > 0 && best.y > 0 && best.x < 2 * turns && best.y < 2 * turns;
  if (!inside) return null; // at the very edge of the search: the true place may lie beyond
  const fx = top3(like(best.x - 1, best.y), best.s, like(best.x + 1, best.y)), fy = top3(like(best.x, best.y - 1), best.s, like(best.x, best.y + 1));
  const at = { x: mark.x + size / 2 + (best.x + fx - turns) * dot, y: mark.y + size / 2 + (best.y + fy - turns) * dot };
  return { image: apply(toImage, at), sure: best.s };
}

/** Page inches to picture, for the ties given. @param {Tie[]} ties */
const settle = (ties) => fit(ties.map((t) => t.page), ties.map((t) => t.image), ties.map((t) => t.weight));

/** Distance between two printed spots of the page after laying a picture point back on it. @param {number[]} toImage @param {Tie} tie */
function miss(toImage, tie) {
  const p = apply(invert(toImage), tie.image);
  return Math.hypot(p.x - tie.page.x, p.y - tie.page.y);
}

/**
 * Where every inch of the page is in the picture.
 * @param {Gray} gray @param {{ corners: Point[], version: number }} code @param {Geometry} geometry
 * @returns {{ toImage: number[], marks: string[], error: number }} error: how far off the worst corner of the page is likely to be, in printed millimetres
 */
export function locatePage(gray, code, geometry) {
  const { PAGE, CODE, MARKS, MARK = 0.2 } = geometry, modules = 17 + 4 * code?.version, module = CODE.size / (modules + 8);
  if (!(code?.corners?.length === 4 && modules >= 21 && modules <= 177)) throw new ScanError("no-code", "The page can only be laid flat around a code that was read.");
  /** @param {Point} p in modules of the code */
  const onPage = (p) => ({ x: CODE.x + (p.x + 4) * module, y: CODE.y + (p.y + 4) * module });
  const corner = [{ x: 0, y: 0 }, { x: modules, y: 0 }, { x: modules, y: modules }, { x: 0, y: modules }];
  /** @type {number[]} */ let rough;
  try { rough = homography(corner, code.corners); } catch { throw new ScanError("no-code", "The corners of the code do not make a square."); }
  // The code holds many printed squares. All of them together place it far better than its four corners.
  const grid = pinGrid(gray, rough, code.version), pins = (grid?.pins ?? []).filter((p) => p.sure > 0.7);
  /** @type {Tie[]} */
  let ties = pins.length >= 4 ? pins.map((p) => ({ page: onPage(p.module), image: p.image, weight: 1 })) : corner.map((c, i) => ({ page: onPage(c), image: code.corners[i], weight: 0.5 }));
  let now = settle(ties);
  if (!now) { ties = corner.map((c, i) => ({ page: onPage(c), image: code.corners[i], weight: 0.5 })); now = settle(ties); }
  if (!now) throw new ScanError("no-code", "The corners of the code do not make a square.");

  const inch = (/** @type {number[]} */ h, /** @type {Point} */ p) => { const a = apply(h, p), b = apply(h, { x: p.x + 0.1, y: p.y }), c = apply(h, { x: p.x, y: p.y + 0.1 }); return 10 * Math.sqrt(Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))); };
  /** Pixels by which the ties miss the fit; never less than what a pixel picture can tell. @param {NonNullable<typeof now>} fitted @param {Tie[]} all */
  const grain = (fitted, all) => {
    let s = 0, w = 0;
    for (const t of all) { const p = apply(fitted.h, t.page); s += t.weight ** 2 * ((p.x - t.image.x) ** 2 + (p.y - t.image.y) ** 2); w += t.weight ** 2; }
    return Math.max(NEAREST, Math.sqrt(s / w / 2) * Math.sqrt((2 * all.length) / Math.max(1, 2 * all.length - 8)));
  };
  /** Likely error at a page point, in inches. @param {Point} p @param {NonNullable<typeof now>} fitted @param {Tie[]} all */
  const unsure = (p, fitted, all) => (doubt(fitted, p) * grain(fitted, all)) / inch(fitted.h, p);

  /** @type {Set<string>} */ const found = new Set();
  /** @type {Tie[]} */ const doubted = []; // right shape, but not where a flat page would have it
  const left = MARKS.map((m) => ({ ...m, middle: { x: m.x + MARK / 2, y: m.y + MARK / 2 } }));
  while (left.length) { // the best known place first; each mark found makes the next one easier
    const at = now;
    left.sort((a, b) => unsure(b.middle, at, ties) - unsure(a.middle, at, ties));
    const mark = /** @type {typeof left[0]} */ (left.pop());
    // Paper is never quite flat, so look further than the arithmetic alone would ask for.
    const away = Math.hypot(mark.x - CODE.x - CODE.size / 2, mark.y - CODE.y - CODE.size / 2);
    const reach = Math.min(1.1, 0.12 + 0.05 * away + 3 * unsure(mark.middle, at, ties));
    const seen = findMark(gray, at.h, mark, MARK, reach);
    if (!seen) continue;
    /** @type {Tie} */ const tie = { page: mark.middle, image: seen.image, weight: 4, mark: mark.id };
    const next = settle([...ties, tie]);
    if (!next) continue;
    // It must agree with what is already there: the code may not be torn from its place for the sake of one mark.
    const before = Math.max(...ties.map((t) => miss(at.h, t))), after = Math.max(...ties.map((t) => miss(next.h, t)));
    if (after > Math.max(0.03, 1.5 * before) || miss(next.h, tie) > 0.12) { doubted.push(tie); continue; }
    ties = [...ties, tie];
    now = next;
    found.add(mark.id);
  }
  // With enough marks each can be judged by the others: one that pulls the rest apart goes.
  for (let turn = 0; turn < 2 && found.size === 4; turn++) {
    const worst = ties.filter((t) => t.mark).map((t) => { const rest = ties.filter((q) => q !== t), f = settle(rest); return { t, f, rest, off: f ? miss(f.h, t) : 0, gain: f ? grain(now ?? f, ties) / grain(f, rest) : 0 }; }).sort((a, b) => b.gain - a.gain)[0];
    if (!worst.f || worst.gain < 3 || worst.off < 0.1) break;
    ties = worst.rest; now = worst.f; found.delete(/** @type {string} */ (worst.t.mark));
  }
  // Two marks that disagree with a flat page and agree with each other mean the page is folded. Then no flat map is right
  // everywhere, and the one that hits the corners is the best there is.
  if (doubted.length === 2) {
    const all = [...ties, ...doubted], bent = settle(all);
    if (bent && Math.max(...all.map((t) => miss(bent.h, t))) < 0.2) { ties = all; now = bent; for (const t of doubted.splice(0)) found.add(/** @type {string} */ (t.mark)); }
  }
  const end = now, rims = [{ x: 0, y: 0 }, { x: PAGE.w, y: 0 }, { x: PAGE.w, y: PAGE.h }, { x: 0, y: PAGE.h }];
  // Never claim more than what was seen: a mark that lies elsewhere is an error of that size, whoever is wrong.
  const error = Math.max(...rims.map((p) => unsure(p, end, ties)), ...[...ties, ...doubted].map((t) => miss(end.h, t))) * MM;
  return { toImage: end.h, marks: MARKS.map((m) => m.id).filter((id) => found.has(id)), error };
}

/**
 * Draw the page square-on from the picture. Outside the picture, and where the page passes behind the camera, it is white.
 * @param {import("./pixels.js").Pixels} pixels @param {number[]} toImage flat picture pixels to source pixels @param {number} width @param {number} height
 */
export function unwarp({ width: sw, height: sh, data }, toImage, width, height) {
  const out = new Uint8ClampedArray(width * height * 4).fill(255), [a, b, c, d, e, f, g, h, i] = toImage;
  // Seen from close by, several source pixels make one of ours: average them, or thin lines would flicker.
  const m = apply(toImage, { x: width / 2, y: height / 2 }), r = apply(toImage, { x: width / 2 + 1, y: height / 2 }), l = apply(toImage, { x: width / 2, y: height / 2 + 1 });
  const many = Math.max(1, Math.min(4, Math.round(Math.max(Math.hypot(r.x - m.x, r.y - m.y), Math.hypot(l.x - m.x, l.y - m.y)))));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let R = 0, G = 0, B = 0;
    for (let q = 0; q < many * many; q++) {
      const px = x + ((q % many) + 0.5) / many, py = y + (Math.floor(q / many) + 0.5) / many, w = g * px + h * py + i;
      const u = (a * px + b * py + c) / w - 0.5, v = (d * px + e * py + f) / w - 0.5;
      if (!(w > 0 && u >= -0.5 && v >= -0.5 && u <= sw - 0.5 && v <= sh - 0.5)) { R += 255; G += 255; B += 255; continue; }
      const U = Math.min(sw - 1.001, Math.max(0, u)), V = Math.min(sh - 1.001, Math.max(0, v)), s = Math.floor(U), t = Math.floor(V), fx = U - s, fy = V - t;
      const o = (t * sw + s) * 4, n = o + sw * 4, k0 = (1 - fx) * (1 - fy), k1 = fx * (1 - fy), k2 = (1 - fx) * fy, k3 = fx * fy;
      R += data[o] * k0 + data[o + 4] * k1 + data[n] * k2 + data[n + 4] * k3;
      G += data[o + 1] * k0 + data[o + 5] * k1 + data[n + 1] * k2 + data[n + 5] * k3;
      B += data[o + 2] * k0 + data[o + 6] * k1 + data[n + 2] * k2 + data[n + 6] * k3;
    }
    const o = (y * width + x) * 4, n = many * many;
    out[o] = R / n; out[o + 1] = G / n; out[o + 2] = B / n;
  }
  return { width, height, data: out };
}

/**
 * All of it, on plain pixels.
 * @param {import("./pixels.js").Pixels} pixels @param {Gray} gray the same picture in grey @param {{ corners: Point[], version: number }} code @param {Geometry} geometry @param {number} width of the flat page in pixels
 */
export function flattenPixels(pixels, gray, code, geometry, width) {
  // A mark does not need more than a few pixels across; very large pictures are searched at half size.
  const k = Math.min(gray.width, gray.height) > 2600 ? 2 : 1, small = k === 1 ? gray : shrink(gray, k);
  const placed = locatePage(small, { version: code.version, corners: code.corners.map((p) => ({ x: p.x / k, y: p.y / k })) }, geometry);
  const { w, h } = geometry.PAGE, height = Math.round((width * h) / w), dot = w / width, [a, b, c, d, e, f, g, i, j] = placed.toImage;
  const map = [a * dot * k, b * dot * k, c * k, d * dot * k, e * dot * k, f * k, g * dot, i * dot, j];
  return { flat: unwarp(pixels, map, width, height), map, quality: { marks: placed.marks.length, found: placed.marks, error: placed.error } };
}
