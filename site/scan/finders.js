// Where are the three big squares of a QR code? Works on small, slanted and unevenly lit codes that a general reader passes over.

/** @typedef {import("./math.js").Point} Point */
/** @typedef {import("./pixels.js").Gray} Gray */
/** @typedef {Point & { unit: number, hits: number, worth: number }} Finder unit: about one module, in pixels; worth: how sure, in levels of grey */

/** Dark or not, against the average of the surroundings. @param {Gray} gray @param {number} reach half the side of the surroundings @returns {Uint8Array} */
export function darkness({ width, height, data }, reach) {
  const out = new Uint8Array(width * height), columns = new Uint32Array(width); // a window that slides down, and one that slides along it
  let rows = 0;
  /** @param {number} y @param {1 | -1} sign */
  const roll = (y, sign) => { if (y < 0 || y >= height) return; const o = y * width; for (let x = 0; x < width; x++) columns[x] += sign * data[o + x]; rows += sign; };
  for (let y = 0; y < reach; y++) roll(y, 1);
  for (let y = 0; y < height; y++) {
    roll(y + reach, 1); roll(y - reach - 1, -1);
    let sum = 0, wide = 0;
    for (let x = 0; x < Math.min(width, reach); x++) { sum += columns[x]; wide++; }
    for (let x = 0, o = y * width; x < width; x++) {
      if (x + reach < width) { sum += columns[x + reach]; wide++; }
      if (x > reach) { sum -= columns[x - reach - 1]; wide--; }
      const mean = sum / (wide * rows);
      // On bare paper only grain differs from the average; a few levels of distance keep it white.
      if (data[o + x] < mean - Math.max(5, mean * 0.04)) out[o + x] = 1;
    }
  }
  return out;
}

/** Do five runs look like 1 : 1 : 3 : 1 : 1? Returns the module, or 0. @param {number} a @param {number} b @param {number} c @param {number} d @param {number} e */
function ratio(a, b, c, d, e) {
  const unit = (a + b + c + d + e) / 7;
  if (unit < 1) return 0;
  const slack = unit * 0.5 + 0.6; // blur moves an edge by up to half a pixel or so, whatever the size
  return Math.abs(a - unit) < slack && Math.abs(b - unit) < slack && Math.abs(d - unit) < slack && Math.abs(e - unit) < slack && Math.abs(c - 3 * unit) < slack * 1.6 ? unit : 0;
}

/**
 * Walk from a dark point both ways along a line and measure the five runs around it.
 * @param {Uint8Array} dark @param {number} width @param {number} height @param {number} x @param {number} y @param {number} dx @param {number} dy @param {number} most
 */
function cross(dark, width, height, x, y, dx, dy, most) {
  /** @param {number} s */
  const walk = (s) => {
    const runs = [0, 0, 0];
    let i = x, j = y;
    for (let r = 0; r < 3; r++) {
      const want = r === 1 ? 0 : 1;
      while (i >= 0 && j >= 0 && i < width && j < height && dark[j * width + i] === want) { if (++runs[r] > most) return null; i += s * dx; j += s * dy; }
    }
    return runs;
  };
  const back = walk(-1), on = walk(1);
  if (!back || !on) return null;
  const middle = back[0] + on[0] - 1, unit = ratio(back[2], back[1], middle, on[1], on[2]);
  return unit ? { unit, shift: (on[0] - back[0]) / 2 } : null;
}

/**
 * @param {Gray} gray @param {Uint8Array} dark what darkness() said about it @param {number} [most]
 * @returns {Finder[]} the most convincing first
 */
export function findFinders(gray, dark, most = 24) {
  const { width, height } = gray, cell = 8, across = Math.ceil(width / cell);
  /** @type {(Finder & { wide: number, tall: number })[]} */ const found = [];
  /** @type {Map<number, number>} */ const places = new Map(); // which one is in this cell of the picture
  for (let y = 0; y < height; y++) {
    let a = 0, b = 0, c = 0, d = 0, e = 0, colour = 0, length = 0;
    for (let x = 0, o = y * width; x <= width; x++) {
      const now = x < width ? dark[o + x] : 2;
      if (now === colour) { length++; continue; }
      a = b; b = c; c = d; d = e; e = length;
      const was = colour;
      colour = now; length = 1;
      if (was !== 1 || c < a || c < e || !ratio(a, b, c, d, e)) continue;
      const cx = Math.round(x - e - d - c / 2 - 0.5), far = (a + b + c + d + e) * 1.5;
      const down = dark[o + cx] === 1 ? cross(dark, width, height, cx, y, 0, 1, far) : null;
      if (!down) continue;
      const cy = Math.round(y + down.shift), over = dark[cy * width + cx] === 1 ? cross(dark, width, height, cx, cy, 1, 0, far) : null;
      if (!over) continue;
      const px = cx + over.shift + 0.5, py = y + down.shift + 0.5, home = Math.floor(py / cell) * across + Math.floor(px / cell);
      let old = -1;
      for (const near of [0, -1, 1, -across, across, -across - 1, -across + 1, across - 1, across + 1]) {
        const at = places.get(home + near);
        if (at !== undefined && Math.hypot(found[at].x - px, found[at].y - py) < 2 * found[at].unit) { old = at; break; }
      }
      if (old < 0) { places.set(home, found.length); found.push({ x: px, y: py, unit: (over.unit + down.unit) / 2, wide: over.unit, tall: down.unit, hits: 1, worth: 0 }); continue; }
      const f = found[old], n = f.hits++;
      f.x = (f.x * n + px) / (n + 1); f.y = (f.y * n + py) / (n + 1);
      f.wide = (f.wide * n + over.unit) / (n + 1); f.tall = (f.tall * n + down.unit) / (n + 1); f.unit = (f.wide + f.tall) / 2;
    }
  }
  const { data } = gray;
  /** @param {number} x @param {number} y */
  const at = (x, y) => data[Math.min(height - 1, Math.max(0, Math.floor(y))) * width + Math.min(width - 1, Math.max(0, Math.floor(x)))];
  for (const f of found) { // solid: crossed by as many rows as three modules have, and really dark on really light
    let ink = 0, paper = 0;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i * f.wide, v = j * f.tall;
      ink += at(f.x + 0.7 * u, f.y + 0.7 * v) + at(f.x + 3 * u, f.y + 3 * v);
      paper += at(f.x + 2 * u, f.y + 2 * v) + at(f.x + 4 * u, f.y + 4 * v);
    }
    f.worth = Math.min(1, f.hits / (3 * f.tall)) * Math.max(0, paper - ink) / 8;
  }
  return found.filter((f) => f.worth > 4).sort((p, q) => q.worth - p.worth).slice(0, most);
}

/**
 * Threes of squares that could be one code, the likeliest first.
 * @param {Finder[]} finders @returns {{ tl: Finder, tr: Finder, bl: Finder }[]}
 */
export function threes(finders) {
  const out = [], best = Math.max(...finders.map((f) => f.worth));
  for (let i = 0; i < finders.length; i++) for (let j = 0; j < finders.length; j++) for (let k = j + 1; k < finders.length; k++) {
    if (i === j || i === k) continue;
    const tl = finders[i];
    let tr = finders[j], bl = finders[k];
    const units = [tl.unit, tr.unit, bl.unit];
    if (Math.max(...units) > 2.2 * Math.min(...units)) continue;
    let turn = (tr.x - tl.x) * (bl.y - tl.y) - (tr.y - tl.y) * (bl.x - tl.x);
    if (turn < 0) { [tr, bl] = [bl, tr]; turn = -turn; } // a printed code is never mirrored
    const across = Math.hypot(tr.x - tl.x, tr.y - tl.y), down = Math.hypot(bl.x - tl.x, bl.y - tl.y);
    const sine = turn / (across * down);
    if (sine < 0.45 || across > 3.2 * down || down > 3.2 * across) continue;
    if (Math.min(across, down) < 9 * Math.min(...units)) continue;
    // Seen flat, the two sides are equal and stand square on each other. All three are the same ink on the same paper.
    const solid = Math.cbrt(tl.worth * tr.worth * bl.worth) / best;
    out.push({ tl, tr, bl, cost: (1 - sine) * 2 + Math.abs(Math.log(across / down)) + 0.5 * Math.log(Math.max(...units) / Math.min(...units)) - 3 * solid });
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, 12);
}
