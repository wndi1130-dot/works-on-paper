// A made-up kitchen: draws a page, bends it, lights it, takes a picture of it. Every picture comes with the truth
// about where each printed inch ended up, so both reading and flattening can be scored. Same seed, same picture.
import { encodeSegments, fits, makeAlphanumeric, makeBytes } from "../../site/ink/vendor/qrcode.js";

/** The page numbers of docs/CONTRACTS.md §4, or the Paper maker's file once it is there. */
export async function geometry() {
  try { return await import("../../site/paper/geometry.js"); } catch (error) {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    return {
      PAGE: { w: 8.5, h: 11 }, CODE: { x: 5.38, y: 7.56, size: 2.52 }, SLIP: { x: 7.1, y: 0.42, size: 0.95 },
      MARKS: [{ id: "tl", x: 0.3, y: 0.3 }, { id: "tr", x: 8, y: 1.62 }, { id: "br", x: 8, y: 10.5 }, { id: "bl", x: 0.3, y: 10.5 }],
    };
  }
}
export const MARK = 0.2;
export const DPI = 200;

/** mulberry32: small, seeded, good enough for pictures. */
export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, between: (lo, hi) => lo + (hi - lo) * next(), normal: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()) };
}

const INK_SET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:";

/** The code for an address, at this level and the smallest version that holds it, or at a given version. */
export function codeFor(url, level, version = 0) {
  const at = url.indexOf("#") + 1, parts = [makeBytes(new TextEncoder().encode(url.slice(0, at))), makeAlphanumeric(url.slice(at))];
  let v = version || 1;
  while (v <= 40 && !fits(parts, level, v)) v++;
  if (v > 40 || (version && v !== version)) throw new Error(`${url.length} characters do not fit version ${version || 40}-${level}`);
  const { size, modules } = encodeSegments(parts, level, v);
  return { text: url, version: v, level, size, dark: modules };
}

/** A full code of exactly this version, holding text shaped like ours. */
export function makeCode(version, seed = 1, level = "M") {
  const r = random(seed), head = "https://works-on-paper.vercel.app/r/#";
  let body = "";
  for (let i = 0; i < 4000; i++) body += INK_SET[Math.floor(r.next() * INK_SET.length)];
  let lo = 1, hi = 4000;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (fits([makeBytes(new TextEncoder().encode(head)), makeAlphanumeric(body.slice(0, mid))], level, version)) lo = mid; else hi = mid - 1;
  }
  return codeFor(head + body.slice(0, lo), level, version);
}

/** Is this printed inch inside the mark? Shapes agreed with the Paper maker. */
function inMark(id, u, v) {
  if (u < 0 || v < 0 || u > 1 || v > 1) return false;
  if (id === "tl") return true;
  if (id === "tr") return Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.25;
  if (id === "br") return Math.hypot(u - 0.5, v - 0.5) <= 0.5;
  return Math.abs(u - 0.5) <= v / 2;
}

/**
 * The print, white 235 and black 28, 200 dots an inch.
 * @param marks the ids to print. @param slip a second, small code. @param photocopy 0 none, 1 bad.
 */
export function drawPage(geo, code, { marks = ["tl", "tr", "br", "bl"], slip = null, photocopy = 0, seed = 7 } = {}) {
  const W = Math.round(geo.PAGE.w * DPI), H = Math.round(geo.PAGE.h * DPI), page = new Float32Array(W * H).fill(235);
  const r = random(seed);
  /** Fill a box by how much of each dot the test covers. */
  const ink = (x, y, w, h, dark, test) => {
    for (let py = Math.floor(y * DPI); py < Math.ceil((y + h) * DPI); py++) for (let px = Math.floor(x * DPI); px < Math.ceil((x + w) * DPI); px++) {
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      let hit = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (test((px + (i + 0.5) / 4) / DPI, (py + (j + 0.5) / 4) / DPI)) hit++;
      page[py * W + px] += (dark - page[py * W + px]) * (hit / 16);
    }
  };
  const words = (x0, x1, y, h) => { // rows of grey text: ragged little strokes with the weight of 11 point type
    for (let x = x0; x < x1; ) {
      const end = x + r.between(0.15, 0.6);
      for (; x < end && x < x1; x += 0.075) {
        const a = r.between(0, 0.03), tall = r.next() < 0.3 ? h : h * 0.68;
        ink(x, y + h - tall, 0.055, tall, 60, (X, Y) => Math.abs(X - x - a) < 0.011 || Math.abs(Y - (y + h - tall * r.next())) < 0.006);
      }
      x += 0.09;
    }
  };
  for (let y = 0.9; y < 10.3; y += 0.24) {
    const besideCode = y > geo.CODE.y - 0.15 && y < geo.CODE.y + geo.CODE.size + 0.1;
    words(0.75, besideCode ? geo.CODE.x - 0.2 : y < 1.6 ? 6.8 : 7.75, y, 0.12);
  }
  const square = (one, box) => {
    const module = box.size / (one.size + 8);
    ink(box.x, box.y, box.size, box.size, 28, (X, Y) => {
      const i = Math.floor((X - box.x) / module) - 4, j = Math.floor((Y - box.y) / module) - 4;
      return i >= 0 && j >= 0 && i < one.size && j < one.size && one.dark[j * one.size + i] === 1;
    });
  };
  if (code) square(code, geo.CODE);
  if (slip) square(slip, geo.SLIP);
  for (const m of geo.MARKS) if (marks.includes(m.id)) ink(m.x, m.y, MARK, MARK, 28, (X, Y) => inMark(m.id, (X - m.x) / MARK, (Y - m.y) / MARK));
  if (photocopy > 0) copyBadly(page, W, H, photocopy, r);
  return { W, H, page };
}

/** Second-generation photocopy: soft, washed out, blotted, with dust and a streak down the glass. */
function copyBadly(page, W, H, amount, r) {
  soften(page, W, H, 1.1 * amount);
  for (let i = 0; i < page.length; i++) {
    const v = (page[i] - 28) / 207, hard = Math.min(1, Math.max(0, (v - 0.5) * (1 + 1.5 * amount) + 0.5 - 0.06 * amount));
    page[i] = 28 + 62 * amount + hard * (207 - 85 * amount);
  }
  const blot = (cx, cy, rad, value) => {
    for (let y = Math.max(0, cy - rad | 0); y <= Math.min(H - 1, cy + rad); y++) for (let x = Math.max(0, cx - rad | 0); x <= Math.min(W - 1, cx + rad); x++) if (Math.hypot(x - cx, y - cy) <= rad) page[y * W + x] = value;
  };
  for (let i = 0; i < 2600 * amount; i++) blot(r.next() * W, r.next() * H, r.between(0.5, 2.2), r.next() < 0.6 ? 95 : 205);
  for (let s = 0; s < 3; s++) {
    const x0 = Math.floor(r.next() * W), wide = 1 + Math.floor(r.next() * 3);
    for (let y = 0; y < H; y++) for (let x = x0; x < Math.min(W, x0 + wide); x++) page[y * W + x] = page[y * W + x] * 0.6 + 50;
  }
}

/**
 * The same print after someone put a wet cup on the code: a brown ring over this share of it, see-through like real coffee.
 * The same seed puts the ring in the same place on any print.
 */
export function stain(print, geo, share, seed) {
  const r = random(seed), { x, y, size } = geo.CODE, quiet = size * 0.045, side = size - 2 * quiet;
  const R = r.between(0.45, 0.65) * side, cx = x + quiet + r.between(0.3, 0.7) * side, cy = y + quiet + r.between(0.3, 0.7) * side;
  const covered = (inner) => { let n = 0; for (let j = 0; j < 80; j++) for (let i = 0; i < 80; i++) { const d = Math.hypot(x + quiet + ((i + 0.5) / 80) * side - cx, y + quiet + ((j + 0.5) / 80) * side - cy); if (d < R && d > inner) n++; } return n / 6400; };
  let lo = 0, hi = R;
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (covered(mid) > share) lo = mid; else hi = mid; }
  const page = Float32Array.from(print.page), { W, H } = print;
  for (let py = Math.max(0, Math.floor((cy - R) * DPI)); py < Math.min(H, (cy + R) * DPI); py++) for (let px = Math.max(0, Math.floor((cx - R) * DPI)); px < Math.min(W, (cx + R) * DPI); px++) {
    const d = Math.hypot((px + 0.5) / DPI - cx, (py + 0.5) / DPI - cy);
    if (d < R && d > lo) page[py * W + px] *= 0.5 + 0.25 * ((R - d) / (R - lo + 1e-9)); // darkest at the outer edge, where coffee dries last
  }
  return { W, H, page };
}

/** Gaussian blur, sigma in dots, in place. */
export function soften(data, W, H, sigma) {
  if (sigma <= 0) return;
  const n = Math.ceil(sigma * 3), k = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * sigma * sigma)));
  const sum = k.reduce((a, b) => a + b, 0), kernel = Float32Array.from(k, (v) => v / sum), line = new Float32Array(W + 2 * n), half = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let i = -n; i < W + n; i++) line[i + n] = data[y * W + Math.min(W - 1, Math.max(0, i))];
    for (let i = 0; i < W; i++) { let v = 0; for (let j = 0; j <= 2 * n; j++) v += line[i + j] * kernel[j]; half[y * W + i] = v; }
  }
  data.fill(0);
  for (let y = 0; y < H; y++) for (let j = 0; j <= 2 * n; j++) { // whole rows at a time: far kinder to the memory than going down columns
    const from = Math.min(H - 1, Math.max(0, y + j - n)) * W, g = kernel[j];
    for (let i = 0, o = y * W; i < W; i++) data[o + i] += g * half[from + i];
  }
}

const times = (a, b) => { const o = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j]; return o; };
const inverse = ([a, b, c, d, e, f, g, h, i]) => { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / D); };
const put = (h, x, y) => { const w = h[6] * x + h[7] * y + h[8]; return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w, w }; };
const DEG = Math.PI / 180;

/**
 * A picture. Angles in degrees, blur and noise in pixels and grey levels, lengths on paper in inches.
 * @param view { width, height, fill, tilt, axis, roll, folds: [{ at, angle }], foldAlong: "x" | "y", blur, noise, light, aim, thumb: { share, free } }
 *   fill: how much of the frame the page takes up, sides included, however it is turned. aim: "page", or "code" for a close look at the square.
 */
export function shoot(geo, print, view, seed) {
  const { width = 1440, height = 2560, fill = 0.94, aim = "page", tilt = 0, axis = 0, roll = 0, folds = [], foldAlong = "y", blur = 0, noise = 0, light = 0, thumb = null } = view;
  const r = random(seed), focal = Math.max(width, height) * 0.8;
  const target = aim === "code" ? { x: geo.CODE.x, y: geo.CODE.y, w: geo.CODE.size, h: geo.CODE.size } : { x: 0, y: 0, w: geo.PAGE.w, h: geo.PAGE.h };
  const middle = { x: target.x + target.w / 2, y: target.y + target.h / 2 };

  // The sheet as flat strips joined at the folds. Each strip is a plane, so each has its own exact homography.
  const across = foldAlong === "y" ? "y" : "x", end = across === "y" ? geo.PAGE.h : geo.PAGE.w;
  const stops = [0, ...folds.map((f) => f.at), end], strips = [];
  let angle = -folds.reduce((s, f) => s + f.angle, 0) / 2, pos = 0, z = 0;
  for (let i = 0; i + 1 < stops.length; i++) {
    if (i > 0) angle += folds[i - 1].angle;
    const c = Math.cos(angle * DEG), s = Math.sin(angle * DEG), t0 = stops[i];
    strips.push({ from: t0, to: stops[i + 1], c, s, pos, z });
    pos += (stops[i + 1] - t0) * c; z += (stops[i + 1] - t0) * s;
  }
  const centre = strips.find((s) => middle[across] <= s.to) ?? strips[strips.length - 1];
  const cPos = centre.pos + (middle[across] - centre.from) * centre.c, cZ = centre.z + (middle[across] - centre.from) * centre.s;
  const ca = Math.cos(axis * DEG), sa = Math.sin(axis * DEG), ct = Math.cos(tilt * DEG), st = Math.sin(tilt * DEG), cr = Math.cos(roll * DEG), sr = Math.sin(roll * DEG);
  const turn = times([cr, -sr, 0, sr, cr, 0, 0, 0, 1], times([ca, -sa, 0, sa, ca, 0, 0, 0, 1], times([1, 0, 0, 0, ct, -st, 0, st, ct], [ca, sa, 0, -sa, ca, 0, 0, 0, 1])));
  const lens = [focal, 0, width / 2, 0, focal, height / 2, 0, 0, 1];
  const stripAt = (v) => strips.find((s) => v <= s.to) ?? strips[strips.length - 1];
  for (const s of strips) {
    const along = [s.c, s.pos - s.from * s.c - cPos], up = [s.s, s.z - s.from * s.s - cZ];
    const lay = across === "y" ? [1, 0, -middle.x, 0, along[0], along[1], 0, up[0], up[1]] : [along[0], 0, along[1], 0, 1, -middle.y, up[0], 0, up[1]];
    s.turned = times(turn, lay);
  }
  // Move the camera until what the person wants to show fills the frame and nothing of it is cut off, as people do.
  const rim = [];
  for (let i = 0; i <= 12; i++) for (const [u, v] of [[i / 12, 0], [i / 12, 1], [0, i / 12], [1, i / 12]]) rim.push({ x: target.x + u * target.w, y: target.y + v * target.h });
  let away = (focal * Math.hypot(target.w, target.h)) / (fill * Math.min(width, height)), dx = 0, dy = 0;
  for (let turnNo = 0; turnNo < 40; turnNo++) {
    for (const s of strips) {
      const placed = [...s.turned];
      placed[2] += dx; placed[5] += dy; placed[8] += away;
      s.h = times(lens, placed);
    }
    const seen = rim.map((p) => put(stripAt(p[across]).h, p.x, p.y)), xs = seen.map((p) => p.x), ys = seen.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    dx -= (((x0 + x1) / 2 - width / 2) * away) / focal; dy -= (((y0 + y1) / 2 - height / 2) * away) / focal;
    away *= 1 + 0.7 * (Math.max((x1 - x0) / width, (y1 - y0) / height) / fill - 1);
  }
  for (const s of strips) s.back = inverse(s.h);
  /** Where a printed inch is in the picture. */
  const truth = (p) => { const { x, y } = put(stripAt(p[across]).h, p.x, p.y); return { x, y }; };

  const out = new Float32Array(width * height), desk = r.between(60, 215), deskTilt = r.between(-30, 30);
  const { W, H, page } = print;
  const sample = (X, Y) => {
    const x = Math.min(W - 1.001, Math.max(0, X * DPI - 0.5)), y = Math.min(H - 1.001, Math.max(0, Y * DPI - 0.5)), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, o = j * W + i;
    return (page[o] * (1 - fx) + page[o + 1] * fx) * (1 - fy) + (page[o + W] * (1 - fx) + page[o + W + 1] * fx) * fy;
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) out[y * width + x] = desk + (deskTilt * x) / width;
  for (const s of strips) { // strip by strip, only where it can be; four samples a pixel
    const a = s.from, z = s.to, box = across === "y" ? [[0, a], [geo.PAGE.w, a], [0, z], [geo.PAGE.w, z]] : [[a, 0], [z, 0], [a, geo.PAGE.h], [z, geo.PAGE.h]];
    const seen = box.map(([X, Y]) => put(s.h, X, Y)), behind = seen.some((p) => p.w <= 0), b = s.back, dim = 1 - 0.35 * Math.abs(s.s); // a strip turned away from the lamp is darker
    const lo = (key) => (behind ? 0 : Math.max(0, Math.floor(Math.min(...seen.map((p) => p[key]))))), hi = (key, most) => (behind ? most : Math.min(most, Math.ceil(Math.max(...seen.map((p) => p[key])))));
    const x0 = lo("x"), x1 = hi("x", width), y0 = lo("y"), y1 = hi("y", height);
    const [Xa, Xz, Ya, Yz] = across === "y" ? [0, geo.PAGE.w, a, z] : [a, z, 0, geo.PAGE.h];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const bare = desk + (deskTilt * x) / width;
      let add = 0;
      for (let k = 0; k < 4; k++) {
        const px = x + (k & 1 ? 0.75 : 0.25), py = y + (k & 2 ? 0.75 : 0.25), w = b[6] * px + b[7] * py + b[8];
        const X = (b[0] * px + b[1] * py + b[2]) / w, Y = (b[3] * px + b[4] * py + b[5]) / w;
        if (w > 0 && X >= Xa && X < Xz && Y >= Ya && Y < Yz) add += sample(X, Y) * dim - bare;
      }
      out[y * width + x] += add / 4;
    }
  }

  if (thumb) coverCode(out, width, height, geo, truth, thumb, r);
  if (light > 0) { // a lamp to one side, and the soft edge of someone's shadow
    const a = r.between(0, 2 * Math.PI), dx = Math.cos(a), dy = Math.sin(a), code = truth({ x: geo.CODE.x + geo.CODE.size * r.between(0.2, 0.8), y: geo.CODE.y + geo.CODE.size * r.between(0.2, 0.8) }), b = r.between(0, 2 * Math.PI);
    const step = 8, gw = Math.ceil(width / step) + 1, gh = Math.ceil(height / step) + 1, grid = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step, y = j * step, lamp = 1 - light * (0.5 + 0.5 * ((x / width - 0.5) * dx + (y / height - 0.5) * dy) * 1.6);
      const edge = ((x - code.x) * Math.cos(b) + (y - code.y) * Math.sin(b)) / 25;
      grid[j * gw + i] = lamp * (1 - (0.5 * light) / (1 + Math.exp(-edge)));
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = Math.floor(x / step), j = Math.floor(y / step), tx = x / step - i, ty = y / step - j, o = j * gw + i;
      out[y * width + x] *= (grid[o] * (1 - tx) + grid[o + 1] * tx) * (1 - ty) + (grid[o + gw] * (1 - tx) + grid[o + gw + 1] * tx) * ty;
    }
  }
  soften(out, width, height, blur);
  const data = new Uint8Array(width * height);
  const GRAINS = 1 << 17, grain = noise ? Float32Array.from({ length: GRAINS }, () => r.normal() * noise) : new Float32Array(GRAINS);
  let g = 0;
  for (let i = 0; i < data.length; i++) { // the grain is dealt from a random place every row, so rows do not repeat
    if (i % width === 0) g = Math.floor(r.next() * GRAINS);
    const v = out[i] + grain[g++ & (GRAINS - 1)] + 0.5; data[i] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  return { gray: { width, height, data }, truth };
}

/** A thumb whose rounded end hides this share of the code. free: it comes from the corner without a finder square. */
function coverCode(out, width, height, geo, truth, { share, free = false }, r) {
  const { x, y, size } = geo.CODE, quiet = size * 0.04, side = size - 2 * quiet;
  const at = free ? { u: 1, v: r.between(0.6, 1) } : { u: r.next(), v: r.next() < 0.5 ? 0 : 1 };
  const hidden = (rad) => { let n = 0; for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) if (Math.hypot((i + 0.5) / 60 - at.u, (j + 0.5) / 60 - at.v) < rad) n++; return n / 3600; };
  let lo = 0, hi = 1.5;
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (hidden(mid) < share) lo = mid; else hi = mid; }
  const c = truth({ x: x + quiet + at.u * side, y: y + quiet + at.v * side }), edge = [];
  for (let i = 0; i < 48; i++) edge.push(truth({ x: x + quiet + (at.u + lo * Math.cos((i * Math.PI) / 24)) * side, y: y + quiet + (at.v + lo * Math.sin((i * Math.PI) / 24)) * side }));
  const xs = edge.map((p) => p.x), ys = edge.map((p) => p.y);
  for (let py = Math.max(0, Math.floor(Math.min(...ys))); py < Math.min(height, Math.max(...ys)); py++) for (let px = Math.max(0, Math.floor(Math.min(...xs))); px < Math.min(width, Math.max(...xs)); px++) {
    let inside = false;
    for (let i = 0, j = 47; i < 48; j = i++) if (edge[i].y > py !== edge[j].y > py && px < ((edge[j].x - edge[i].x) * (py - edge[i].y)) / (edge[j].y - edge[i].y) + edge[i].x) inside = !inside;
    if (inside) out[py * width + px] = 150 + 25 * Math.cos(Math.hypot(px - c.x, py - c.y) / 40);
  }
}

/** Grey as a picture a browser would give. */
export function rgba({ width, height, data }) {
  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let i = 0; i < data.length; i++) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = data[i];
  return { width, height, data: out };
}
