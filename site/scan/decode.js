// From grey pixels to the text in the codes. Runs in the worker, or in the page when there is no worker.
import { prepareZXingModule } from "./vendor/reader/index.js";
import { apply } from "./math.js";
import { crop, double, evenLight, shrink } from "./pixels.js";
import { alignmentSquares, decide, findGrids, followGrid, pinGrid, readModules, redraw } from "./regrid.js";
import { ScanError } from "./errors.js";

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ text: string, corners: Point[], version: number, level: string }} Code */
/** @typedef {{ codes: Code[], failed: Point[][] }} Look codes that were read, and corners of codes that were seen but not read */

/** @type {Promise<import("./vendor/reader/index.js").ReaderModule> | null} */
let engine = null;

/** @param {{ wasmBinary?: ArrayBuffer | Uint8Array }} [options] the file's bytes, for places without fetch of local files (tests) */
export function load({ wasmBinary } = {}) {
  engine ??= prepareZXingModule({ overrides: wasmBinary ? { wasmBinary } : undefined, fireImmediately: true }).catch(() => {
    engine = null;
    throw new ScanError("no-reader", "The code reader could not be loaded.");
  });
  return engine;
}

// The order and the numbers are those of zxing-wasm 3.1.9; the glue code refuses an object with a field missing.
const LOCAL = 0, GLOBAL = 1;
const OPTIONS = {
  formats: "QRCodeModel2", tryHarder: true, tryRotate: false, tryInvert: false, tryDownscale: false, tryDenoise: false,
  isPure: false, downscaleFactor: 3, downscaleThreshold: 500, minLineCount: 2, maxNumberOfSymbols: 12,
  validateOptionalChecksum: false, returnErrors: true, eanAddOnSymbol: 0, textMode: 0, characterSet: 0, tryCode39ExtendedMode: false,
};

const LARGE = 7; // codes from this version on tell their size; a sheet has 15 or so, a name on its corner 2 to 5

/** One look at one picture. @param {import("./pixels.js").Gray} gray @param {number} binarizer @returns {Promise<Look>} */
export async function look(gray, binarizer) {
  const reader = await load();
  const size = gray.width * gray.height;
  const pointer = reader._malloc(size);
  if (!pointer) throw new ScanError("too-big", "The picture is too big for this device.");
  /** @type {ReturnType<typeof reader.readBarcodesFromPixmap> | undefined} */
  let found;
  try {
    reader.HEAPU8.set(gray.data, pointer);
    found = reader.readBarcodesFromPixmap(pointer, gray.width, gray.height, { ...OPTIONS, binarizer });
    /** @type {Look} */
    const out = { codes: [], failed: [] };
    for (let i = 0; i < found.size(); i++) {
      const r = found.get(i), p = r.position;
      const corners = [p.topLeft, p.topRight, p.bottomRight, p.bottomLeft].map(({ x, y }) => ({ x, y }));
      if (r.isValid) out.codes.push({ text: r.text, corners, version: Number(r.version), level: r.ecLevel });
      else out.failed.push(Object.assign(corners, { version: Number(r.version), why: r.error }));
    }
    return out;
  } finally {
    found?.delete();
    reader._free(pointer);
  }
}

/** @param {Point[]} corners */
function box(corners) {
  const xs = corners.map((p) => p.x), ys = corners.map((p) => p.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** @param {Point[]} corners */
const middle = (corners) => ({ x: corners.reduce((s, p) => s + p.x, 0) / 4, y: corners.reduce((s, p) => s + p.y, 0) / 4 });

/** Is the middle of one code inside the other's box? @param {Point[]} a @param {Point[]} b */
function same(a, b) {
  const m = middle(a), r = box(b);
  return m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h;
}

/**
 * All the looks, cheapest first, until there is something and nothing seen is left unread.
 * @param {import("./pixels.js").Gray} gray
 * @param {{ max?: number, budget?: number }} [options] budget: milliseconds after which no new look is started. Without one, a picture gets 2.5 seconds once something was found, and 12 until then: a slow phone needs them, and a photograph does not come again
 * @returns {Promise<Code[]>}
 */
export async function decode(gray, { max = 4, budget } = {}) {
  await load();
  const start = performance.now();
  /** @type {Code[]} */ const codes = [];
  /** @type {Point[][]} */ let failed = [];
  const late = () => performance.now() - start > (budget ?? (codes.length ? 2500 : 12_000));

  /** @param {import("./pixels.js").Gray} picture @param {number} binarizer @param {(p: Point) => Point} back into source pixels */
  const attempt = async (picture, binarizer, back) => {
    if (picture.width < 21 || picture.height < 21) return;
    const seen = await look(picture, binarizer);
    for (const code of seen.codes) {
      const corners = code.corners.map(back);
      if (!codes.some((c) => same(corners, c.corners))) codes.push({ ...code, corners });
    }
    for (const corners of seen.failed) {
      const placed = corners.map(back);
      if (!failed.some((f) => same(placed, f))) failed.push(placed);
    }
    failed = failed.filter((f) => !codes.some((c) => same(f, c.corners)));
  };
  // A small code by itself may be the name on the corner of a sheet whose large square was missed. So it is not yet all there is.
  const done = () => codes.length >= max || (failed.length === 0 && codes.some((c) => c.version >= LARGE)) || late();

  await attempt(gray, LOCAL, (p) => p);
  const short = Math.min(gray.width, gray.height);
  // Seen from close by, a module is wider than the reader's window. A smaller copy costs next to nothing.
  for (const k of [2, 3]) {
    if (done() || short / k < 200) break;
    await attempt(shrink(gray, k), LOCAL, (p) => ({ x: p.x * k, y: p.y * k }));
  }
  /** Grids tried in vain; the closer search finds most of them again. @type {{ flat: Point[], version: number }[]} */ const tried = [];
  // Small, slanted or creased: find the grid ourselves, read it square by square and hand over a clean drawing.
  for (const closer of [false, true]) if (!done()) for (const grid of findGrids(gray, closer)) {
    if (late() || codes.length >= max) break;
    await regrid(grid, codes);
  }
  failed = failed.filter((f) => !codes.some((c) => same(f, c.corners)));

  /** @param {ReturnType<typeof findGrids>[0]} grid @param {Code[]} into */
  async function regrid({ h, version, score }, into) {
    const size = 17 + 4 * version, edge = [{ x: 0, y: 0 }, { x: size, y: 0 }, { x: size, y: size }, { x: 0, y: size }];
    const flat = edge.map((p) => apply(h, p));
    if (into.some((c) => same(flat, c.corners))) return;
    if (tried.some((t) => t.version === version && t.flat.every((p, i) => Math.hypot(p.x - flat[i].x, p.y - flat[i].y) < 1.5))) return;
    tried.push({ flat, version });
    const pinned = pinGrid(gray, h, version);
    // A chance likeness has three squares at most, a real code has its small ones too. Only a crease can hide many of those.
    const share = pinned ? pinned.pins.length / (3 + alignmentSquares(version).length) : 0;
    if (!pinned || (share < 0.3 && score < 0.9)) return;
    for (const place of [() => pinned.place, () => (pinned.lies || score < 0.7 ? null : followGrid(gray, h, version))]) {
      const at = place();
      if (!at) return; // on a sheet that lies flat there is nothing to follow
      const seen = readModules(gray, at, size);
      for (const reach of [12, 4]) {
        const [code] = (await look(redraw(decide(seen, size, reach), version), GLOBAL)).codes;
        if (code) { into.push({ ...code, corners: edge.map(at) }); return; }
      }
    }
  }
  // A code that was seen but not read: look at it alone, larger, in even light.
  for (const corners of [...failed]) {
    if (done()) break;
    const r = box(corners), pad = Math.max(r.w, r.h) * 0.25;
    const cut = crop(gray, { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad });
    if (cut.gray.width * cut.gray.height > 4e6) continue;
    const big = evenLight(double(cut.gray), 48);
    for (const binarizer of [LOCAL, GLOBAL]) {
      if (codes.some((c) => same(corners, c.corners))) break;
      await attempt(big, binarizer, (p) => ({ x: p.x / 2 + cut.x, y: p.y / 2 + cut.y }));
    }
  }
  if (!done()) await attempt(evenLight(gray, Math.max(24, Math.round(short / 30))), LOCAL, (p) => p);

  /** @param {Code} c */
  const area = (c) => { const r = box(c.corners); return r.w * r.h; };
  return codes.sort((a, b) => area(b) - area(a)).slice(0, max);
}
