// Where the phone goes on the door. Pure: numbers in, numbers out, so it is tested without a browser.
// Lengths are in pixels of the page unless a name ends in "In" (printed inches). `unit` is how many pixels one printed inch takes.

/** @typedef {{ x: number, y: number, w: number, h: number }} Box */
/** @typedef {{ x: number, y: number, unit: number }} Laid where a paper's top left corner lies, and its scale */
/** @typedef {{ w: number, h: number, glass: Box }} Slab the phone and the glass in it, from the phone's own top left */

export const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Two short groups may stand side by side: the left one starts at the margin, the right one after SPLIT. Inches. */
const SPLIT = 4.2;
const EDGE = 8; // the phone stays this far inside the picture when it moves by itself

/** Which half of the page a box belongs to. Wide boxes belong to both. @param {{ x: number, w: number }} box in inches @returns {"both" | "left" | "right"} */
export function sideOf(box) {
  if (box.w > 5) return "both";
  return box.x < 2 ? "left" : "right";
}

/** The half of the page that is under the middle of the glass. @param {number} phoneX @param {Slab} slab @param {Laid} paper @returns {"left" | "right"} */
export function sideUnder(phoneX, slab, paper) {
  const middle = (phoneX + slab.glass.x + slab.glass.w / 2 - paper.x) / paper.unit;
  return middle < SPLIT ? "left" : "right";
}

/** Keep the whole phone in the picture. @param {{ x: number, y: number }} at @param {Slab} slab @param {{ w: number, h: number }} room */
function inside(at, slab, room) {
  return { x: Math.round(clamp(at.x, EDGE, room.w - slab.w - EDGE)), y: Math.round(clamp(at.y, EDGE, room.h - slab.h - EDGE)) };
}

/** Over the square, all of it in the glass. @param {Box} codeIn @param {Slab} slab @param {Laid} paper @param {{ w: number, h: number }} room */
export function overCode(codeIn, slab, paper, room) {
  const { glass } = slab;
  const middleX = paper.x + (codeIn.x + codeIn.w / 2) * paper.unit;
  const top = paper.y + codeIn.y * paper.unit;
  // As high in the glass as the picture allows, so that there is room below for what was found.
  return inside({ x: middleX - glass.w / 2 - glass.x, y: top - glass.y - glass.h * 0.16 }, slab, room);
}

/** The upper two thirds of a sheet end here, with the line for an emergency. Inches. */
const UPPER_END = 7.2;

/** The first look through the glass: the printed words on the left stay in sight, their translation lies beside them, down to the emergency line. @param {Slab} slab @param {Laid} paper @param {{ w: number, h: number }} room @param {number} foot height of the bar at the bottom of the glass */
export function overLines(slab, paper, room, foot) {
  const { glass } = slab;
  return inside({ x: paper.x + 4.86 * paper.unit - glass.x, y: paper.y + UPPER_END * paper.unit + foot + 1 - glass.y - glass.h }, slab, room);
}

/**
 * Beside line n, high enough in the glass for the answer under it: part of the printed line stays in sight next to the glass, so the highlighter is seen on the paper and through the glass.
 * @param {Box} lineIn @param {Slab} slab @param {Laid} paper @param {{ w: number, h: number }} room
 */
export function overLine(lineIn, slab, paper, room) {
  const { glass } = slab;
  const side = sideOf(lineIn);
  const glassLeftIn = side === "both" ? 4.86 : side === "left" ? 2.7 : lineIn.x + 1.3 - glass.w / paper.unit;
  const middle = paper.y + (lineIn.y + lineIn.h / 2) * paper.unit;
  return inside({ x: paper.x + glassLeftIn * paper.unit - glass.x, y: middle - glass.y - glass.h * (glass.h < 560 ? 0.18 : 0.28) }, slab, room);
}

/**
 * Where the answer rises: below the line when there is more room below it, above it otherwise.
 * @param {Box} lineIn @param {{ x: number, y: number }} at the phone @param {Slab} slab @param {Laid} paper @param {number} foot height of the bar at the bottom of the glass
 * @returns {{ from: "top" | "bottom", height: number }}
 */
export function roomBeside(lineIn, at, slab, paper, foot) {
  const glassTop = at.y + slab.glass.y;
  const top = paper.y + lineIn.y * paper.unit - glassTop;
  const bottom = top + lineIn.h * paper.unit;
  const below = slab.glass.h - foot - bottom, above = top;
  const from = below >= above ? "bottom" : "top";
  return { from, height: Math.round(clamp(Math.max(below, above) - 8, 120, slab.glass.h - foot)) };
}

const AIR = 12; // pixels

/**
 * How high an answer stands, measured from the edge of the glass it grows from. It never ends in the middle of a row.
 * When the room beside its line is too small it goes over the line, up to the end of a row: the line stands in the answer and on the paper as well, and who to call must be seen.
 * @param {number} room what roomBeside gave @param {number} needs the height of the whole answer
 * @param {[number, number][]} rows where each row begins and ends, from the same edge @param {number} most the height of the glass
 */
export function riseTo(room, needs, rows, most) {
  const high = Math.min(needs, most - 40), cut = rows.find(([near, far]) => near + 1 < high && high < far - 1);
  // A row that begins where the line ends may be covered whole, although a little air was meant to stay under the line.
  return cut && cut[1] <= (needs <= room ? room + AIR : most) ? Math.round(cut[1]) : high;
}

/** A place on the page as a place on the paper, in inches. @param {Box} box @param {Laid} paper @returns {Box} */
export function onPaper(box, paper) {
  return { x: (box.x - paper.x) / paper.unit, y: (box.y - paper.y) / paper.unit, w: box.w / paper.unit, h: box.h / paper.unit };
}

/** Is all of b inside a, give or take? @param {Box} a @param {Box} b @param {number} [slack] */
export function holds(a, b, slack = 0) {
  return b.x >= a.x - slack && b.y >= a.y - slack && b.x + b.w <= a.x + a.w + slack && b.y + b.h <= a.y + a.h + slack;
}

/** Do two boxes touch? @param {Box} a @param {Box} b */
export function meet(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** @param {Box} box @param {{ x: number, y: number }} point */
export const has = (box, point) => point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;

/**
 * The line that a strip across the page stands on. Where two stand side by side, the upper half of the way over them belongs to the left one
 * and the lower half to the right one, so that a strip which only moves up and down comes to both.
 * @param {Map<number, Box>} lines @param {number} yIn the middle of the strip on the paper @param {number} [goal] the line it was sent to: that one, when it is under the strip
 * @returns {number} 0 when there are no lines
 */
export function nearestLine(lines, yIn, goal = 0) {
  let best = 0, least = Infinity;
  for (const [n, box] of lines) {
    const middle = box.y + box.h / 2, beside = [...lines.values()].find((other) => sideOf(other) !== sideOf(box) && other.y < middle && middle < other.y + other.h);
    const off = n === goal && Math.abs(middle - yIn) < box.h / 2 ? -1 : Math.abs(middle + (beside ? (box.x < beside.x ? -box.h : box.h) / 4 : 0) - yIn);
    if (off < least) { least = off; best = n; }
  }
  return best;
}

/** Ease in and out: how a hand moves a thing from one place to another. @param {number} t 0 to 1 */
export const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** How long a hand needs for a way. @param {number} distance */
export const pace = (distance) => clamp(220 + distance * 0.45, 240, 620);
