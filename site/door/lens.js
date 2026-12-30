// The sheet as the phone shows it: the paper's own rows at the paper's own heights, the words in the chosen language,
// set to the width of the phone, so that every line under the glass can be read whole.
import { say, sayHead } from "../sheet/lines.js";
import { ui } from "../sheet/words.js";
import { word } from "../paper/words.js";
import { el, htmlLang } from "../ui/dom.js";
import { sideOf } from "./place.js";

/** @typedef {import("./place.js").Box} Box */

// Pixels, on a phone 300 wide; a wider phone holds larger type.
const LARGEST = 15, SMALL = 12, STEP = 0.5;
const EASY = 11.5, SMALLEST = 10; // no line goes below the first unless its lines have no room left to make way; none goes below the second

/** The box the paper gave a piece, in inches. @param {Element | null} node @returns {Box | null} */
export function boxOf(node) {
  if (!node) return null;
  const { style } = /** @type {HTMLElement} */ (node);
  const [x, y, w, h] = ["--x", "--y", "--w", "--h"].map((name) => Number(style.getPropertyValue(name)));
  return w && h ? { x, y, w, h } : null;
}

/** Every numbered line of a paper and its box. @param {Element} paper what renderSheet made @returns {Map<number, Box>} */
export function lineBoxes(paper) {
  const out = new Map();
  for (const item of paper.querySelectorAll("li[data-n]")) {
    const box = boxOf(item);
    if (box) out.set(Number(/** @type {HTMLElement} */ (item).dataset.n), box);
  }
  return out;
}

/** @param {HTMLElement} node @param {Box} box */
function lay(node, box) {
  node.style.setProperty("--y", String(box.y));
  node.style.setProperty("--h", String(box.h));
  node.dataset.side = sideOf(box);
  return node;
}

/** The name and strength of a medicine stand out, as they do on the paper. @param {any} line @param {string} text */
function phrase(line, text) {
  const strong = line.type === "med" ? `${line.name} ${line.strength}` : "";
  const at = strong ? text.indexOf(strong) : -1;
  if (at < 0) return [text];
  return [text.slice(0, at), el("b", {}, strong), text.slice(at + strong.length)];
}

/**
 * @param {any} sheet @param {HTMLElement} paper the same sheet as renderSheet laid it out @param {string} lang
 * @param {{ person?: string | null, onLine: (n: number) => void, onFocus: (n: number) => void }} options
 * @returns {HTMLElement}
 */
export function buildLens(sheet, paper, lang, { person = null, onLine, onFocus }) {
  const lens = el("div", { class: "lens", lang: htmlLang(lang) });
  const head = sayHead(sheet, lang);
  const put = (/** @type {string} */ selector, /** @type {HTMLElement} */ node) => {
    const box = boxOf(paper.querySelector(selector));
    if (box) lens.append(lay(node, { ...box, w: 8 })); // the head belongs to the whole width
  };
  put(".from", el("p", { class: "lens-from" }, person ? `${sheet.from} · ${person}` : sheet.unit ? `${sheet.from}, ${sheet.unit}` : sheet.from));
  put(".title", el("p", { class: "lens-title" }, head.title));
  // The paper says the sheet's number and sender above the title; under it only the dates are left.
  const dates = head.meta.slice(head.meta.indexOf(sheet.id) + sheet.id.length).replace(/^[^.。]*[.。]\s*/u, "");
  put(".dates", el("p", { class: "lens-dates" }, dates));

  const list = el("ol", { class: "lens-lines", role: "list" });
  const groups = new Set();
  for (const line of sheet.lines) {
    const item = paper.querySelector(`li[data-n="${line.n}"]`);
    const box = boxOf(item);
    if (!item || !box) continue;
    const section = item.closest(".group");
    const heading = section?.querySelector("h2") ?? null;
    if (heading && !groups.has(line.group)) {
      const place = boxOf(heading);
      if (place) lens.append(lay(el("p", { class: "lens-group" }, heading.classList.contains("quiet") ? "" : ui(line.group, lang)), place));
    }
    groups.add(line.group);
    const said = say(line, lang)?.text ?? line.text;
    const button = el("button", { type: "button", class: "lens-row", "data-n": line.n, on: { click: () => onLine(line.n), focus: () => onFocus(line.n) } },
      el("span", { class: "n" }, String(line.n)), " ", el("span", { class: "said" }, ...phrase(line, said)));
    list.append(lay(el("li", { class: line.type === "urgent" ? "urgent" : line.type === "stop" ? "stop" : line.type }, button), box));
  }
  lens.append(list);
  put(".promise", el("p", { class: "lens-promise" }, word("whole", lang)));
  const promise = lens.querySelector(".lens-promise");
  if (promise) /** @type {HTMLElement} */ (promise).dataset.side = "left";
  return lens;
}

/**
 * @typedef {{ node: HTMLElement, words: HTMLElement, side: string, top: number, height: number, loose: boolean, bar: boolean, most: number, floor: number, size: number, tall: number }} Row
 *   loose: it may make way for the row above it. Headings, the head of the sheet and the black bar begin where the paper has them.
 *   bar: the black bar. In a long language it grows into the empty paper under it before its words turn small.
 */

/**
 * Give every row the largest type that holds in its height. Where a language needs more than the paper left for a line,
 * the lines after it make way by a few pixels, inside their own section.
 * Reads first, writes after, in a few rounds, so the page is laid out a few times and not once per step.
 * @param {HTMLElement} lens @param {number} [k] how much wider the phone is than 300 pixels
 */
export function fitLens(lens, k = 1) {
  const nodes = /** @type {HTMLElement[]} */ ([...lens.querySelectorAll(":scope > p, li")]);
  for (const node of nodes) { node.style.removeProperty("--push"); node.style.removeProperty("--tall"); }
  /** @type {Row[]} */
  const rows = nodes.map((node) => {
    const words = /** @type {HTMLElement} */ (node.querySelector(".said") ?? node), bar = node.matches(".urgent"), loose = node.matches("li") && !bar;
    const largest = node.matches(".lens-title") ? 27 : node.matches("p") ? SMALL : LARGEST;
    return { node, words, side: node.dataset.side ?? "both", top: node.offsetTop, height: node.offsetHeight, loose, bar, most: 0, floor: loose || bar ? EASY : SMALLEST, size: Math.round(largest * k * 2) / 2, tall: 0 };
  });
  for (const row of rows) row.most = spare(row, rows);
  const fitted = rows.filter((row) => !row.node.matches(".lens-group")); // a heading has one size
  const groups = ["left", "right"].flatMap((side) => sections(rows.filter((row) => row.side === side || row.side === "both")));
  shrink(fitted);
  for (;;) {
    const crowded = groups.filter((group) => flow(group.rows).end > group.end + 1).flatMap((group) => group.rows).filter((row) => row.floor > SMALLEST);
    if (!crowded.length) break;
    for (const row of new Set(crowded)) row.floor -= STEP;
    shrink([...new Set(crowded)]);
  }
  const places = new Map();
  for (const group of groups) for (const [row, top] of flow(group.rows).tops) places.set(row, Math.max(top, places.get(row) ?? 0));
  for (const [row, top] of places) {
    if (top > row.top) row.node.style.setProperty("--push", `${(top - row.top).toFixed(1)}px`);
    if (row.tall > row.height) row.node.style.setProperty("--tall", `${row.tall}px`);
  }
}

/**
 * The largest type, from the row's size down to its floor, in which the words hold in their row; the floor when none does.
 * Halves the range each time, for all rows together: four or five layouts where a step at a time took fifteen.
 * @param {Row[]} rows
 */
function shrink(rows) {
  /** @type {{ row: Row, size: number, top: number, best: { size: number, high: number } | null }[]} */
  let open = rows.map((row) => ({ row, size: row.size, top: row.size, best: null }));
  while (open.length) {
    for (const { row, size } of open) row.words.style.fontSize = `${size}px`;
    const read = open.map(({ row: { words } }) => ({ high: words.scrollHeight, wide: words.scrollWidth > words.clientWidth + 1 }));
    const done = /** @type {typeof open} */ ([]);
    open = open.filter((search, i) => {
      const { row, size } = search, { high, wide } = read[i];
      if ((high <= row.most + 1 && !wide) || size <= row.floor) search.best = { size, high };
      else search.top = Math.max(row.floor, size - STEP);
      const next = between(search.best && search.best.size + STEP, row.floor, search.top);
      if (next === null) { done.push(search); return false; }
      search.size = next;
      return true;
    });
    for (const { row, size, best } of done) {
      if (!best) continue;
      row.size = best.size;
      row.tall = row.loose ? best.high : row.bar ? best.high + 6 : 0;
      if (best.size !== size) row.words.style.fontSize = `${best.size}px`;
    }
  }
}

/** The size to try next, or null when the search is over. Pure. @param {number | null} above the smallest size that may still beat the best one @param {number} floor @param {number} top the largest size not yet ruled out */
export function between(above, floor, top) {
  const low = above ?? floor;
  return low > top ? null : low + Math.ceil((top - low) / STEP / 2) * STEP;
}

/** Rows that follow each other with nothing fixed between them, and where the next fixed thing begins. @param {Row[]} rows one side of the page @returns {{ rows: Row[], end: number }[]} */
export function sections(rows) {
  const out = /** @type {{ rows: Row[], end: number }[]} */ ([]);
  let open = /** @type {Row[]} */ ([]);
  for (const row of [...rows].sort((a, b) => a.top - b.top)) {
    if (row.loose) { open.push(row); continue; }
    if (open.length) out.push({ rows: open, end: row.top });
    open = row.bar ? [row] : [];
  }
  if (open.length) out.push({ rows: open, end: Infinity });
  return out;
}

/** Each row where the paper has it, or right under the row above when that needs more. Pure. @param {Pick<Row, "top" | "height" | "tall">[]} rows */
export function flow(rows) {
  let end = 0;
  const tops = rows.map((row) => { const top = Math.max(row.top, end); end = top + Math.max(row.height, row.tall); return /** @type {[any, number]} */ ([row, top]); });
  // The words of the last row may be lower than its box, and then the box may reach a little too far.
  const last = rows.at(-1);
  return { tops, end: last && last.tall ? end - Math.max(0, last.height - last.tall) / 2 : end };
}

/** How high the words of a row may be before they turn smaller: its own height and a little of the empty paper under it. @param {Row} row @param {Row[]} rows */
function spare(row, rows) {
  if (row.bar) return row.height - 6; // white words end where their black bar ends
  const next = rows.filter((o) => o.top > row.top && (o.side === row.side || o.side === "both" || row.side === "both")).map((o) => o.top);
  const gap = next.length ? Math.min(...next) - (row.top + row.height) : 0;
  // Under the dates the paper is empty down to the first section, so they may take two rows.
  return row.height + (row.node.matches(".lens-dates") ? Math.max(0, gap - 3) : Math.min(Math.max(0, gap), 0.12 * row.height));
}
