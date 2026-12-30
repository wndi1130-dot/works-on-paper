// The printed sheet and the magnet card, as one HTML element each: a thumbnail, a screen page and a print are the same element.
// It needs ui/tokens.css, ui/fonts.css and paper/paper.css on the page. Every length hangs on --in, one printed inch:
// set it on the element or on anything around it. Nothing here is ever parsed as HTML.
import { drawCode } from "../ink/code.js";
import { HOME, READER } from "../config.js";
import { say, sayDate, sayHead } from "../sheet/lines.js";
import { LANGS, ui } from "../sheet/words.js";
import { CARD, CARD_CODE, CODE, MARK, MARKS, SLIP } from "./geometry.js";
import { KEPT, layout, SLOT, SMALLEST } from "./layout.js";
import { around, medicineParts, partsOf } from "./parts.js";
import { TONGUES, word } from "./words.js";

const SVG = "http://www.w3.org/2000/svg";
const STEP = 0.25; // points, while fitting
/** Noto Sans is drawn larger than Atkinson and is set at 94% to match (ui/fonts.css), so its smallest size is higher. */
const smallest = (/** @type {string} */ lang) => (lang === "ru" || lang === "vi" ? SMALLEST / 0.94 : SMALLEST);

/** @type {WeakMap<Element, Promise<void>>} */
const settling = new WeakMap();

/** Resolves when the fonts of a paper are in and its text has its final size. Wait for it before a picture or a print. @param {Element} paper */
export const settled = (paper) => settling.get(paper) ?? Promise.resolve();

/** The box of line n: put the class "marked" on it and the highlighter strokes it. @param {Element} paper @param {number} n */
export function lineBox(paper, n) {
  return paper.querySelector(`[data-n="${Number(n)}"]`);
}

/**
 * @param {any} sheet
 * @param {{ lang?: string, code?: any, slip?: any, sizes?: any, keyId?: string | null, doc?: Document }} [options]
 *   slip: { person, code } for the name corner
 */
export function renderSheet(sheet, { lang = "en", code = null, slip = null, sizes = null, keyId = null, doc = document } = {}) {
  const make = maker(doc);
  const words = (/** @type {any} */ line, /** @type {string} */ l) => say(line, l)?.text ?? line.text;
  const plan = layout(sheet, (line) => ["en", ...LANGS.map((l) => l.id).filter((l) => l !== "en")].map((l) => words(line, l)));
  const head = sayHead(sheet, lang);

  const paper = make("article", "paper sheet");
  paper.lang = lang === "zh" ? "zh-Hant" : lang;
  paper.dataset.kind = sheet.kind;
  paper.setAttribute("aria-label", head.title);
  paper.append(...MARKS.map((m) => mark(make, m)));

  const [origin, dates] = splitMeta(head.meta, sheet);
  const from = make("p", "from fit");
  from.append(...inked(make, around(origin, sheet.unit ? `${sheet.from}, ${sheet.unit}` : sheet.from)));
  const top = make("header", "");
  top.append(place(from, plan.from), place(make("h1", "title fit", head.title), plan.title), place(make("p", "dates fit", dates), plan.dates));
  paper.append(top);
  if (slip) paper.append(corner(make, plan, slip, lang));

  for (const group of plan.groups) {
    const section = make("section", `group ${group.id}`);
    if (group.head) {
      const h = make("h2", group.head.quiet ? "quiet" : "fit");
      h.append(make("span", group.head.quiet ? "hidden" : "", ui(group.id, lang)));
      section.append(place(h, { ...group.head, pt: group.pt * 1.12 }));
      if (group.id === "medicines") section.append(slots(make, group.head, group.pt, lang));
    } else section.setAttribute("aria-label", ui(group.id, lang));
    const list = make("ol", "");
    list.setAttribute("role", "list");
    for (const box of group.lines) list.append(lineOf(make, box, words(box.line, lang), group.pt));
    section.append(list);
    paper.append(section);
  }

  const aside = make("aside", "promise fit");
  aside.append(make("p", "what", word("ask", lang)));
  if (lang === "en") aside.append(tongues(make));
  aside.append(make("p", "", `${word("whole", lang)}${lang === "zh" ? "" : " "}${sizes ? word("size", lang, { n: sizes.ink }) : word("how", lang)}`));
  paper.append(place(aside, plan.promise));
  if (code) paper.append(square(make, code, CODE, word("whole", lang)), place(make("p", "address fit", ADDRESS), plan.address));

  const foot = make("footer", "foot fit");
  const facts = [sheet.from, sheet.id];
  if (keyId) facts.push(word("key", lang, { id: keyId }));
  foot.append(make("span", "", facts.join(" · ")), make("span", "", word(sheet.kind === "storm" ? "madeUpStorm" : "madeUp", lang)));
  paper.append(place(foot, plan.foot));

  settle(paper, lang, doc);
  return paper;
}

/**
 * A magnet card for any agent: what it is, what to ask, and the square.
 * @param {{ title: string, description: string, site?: string, agents: string[], asks: string[], copies: { action: string, as_of: string }[] }} card
 * @param {{ code?: any, sizes?: any, keyId?: string | null, doc?: Document }} [options]
 */
export function renderCard(card, { code = null, sizes = null, keyId = null, doc = document } = {}) {
  const make = maker(doc);
  const paper = make("article", "paper card");
  paper.lang = "en";
  paper.dataset.w = String(CARD.w);
  paper.setAttribute("aria-label", card.title);
  const head = make("header", "band");
  const site = (card.site ?? "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  head.append(place(make("h1", "fit", brief(card.title, 48)), { x: M, y: site ? 0.18 : 0.2, w: CARD.w - 2 * M, h: site ? 0.38 : 0.48, pt: 27 }));
  if (site) head.append(place(make("p", "site fit", site), { x: M, y: 0.59, w: CARD.w - 2 * M, h: 0.2, pt: 11 }));
  paper.append(place(head, { x: 0, y: 0, w: CARD.w, h: 0.86 }));
  if (card.description) paper.append(place(make("p", "about fit", brief(card.description, 125)), { x: M, y: 0.98, w: CARD.w - 2 * M, h: 0.5, pt: 10.5 }));

  if (card.asks.length) {
    const asks = make("ul", "asks fit");
    asks.setAttribute("role", "list");
    asks.setAttribute("aria-label", "Things to ask");
    asks.append(...card.asks.map((ask) => make("li", "", `“${brief(ask, 78)}”`)));
    paper.append(place(asks, { x: M, y: 1.62, w: CARD.w - 2 * M, h: 1.12, pt: 12 }));
  }

  // Short sentences, not a form: what the square is, who answers, how old the facts are.
  const facts = make("div", "facts fit");
  facts.append(make("p", "what", "The agent itself is printed in this square."));
  if (card.agents[0]) facts.append(make("p", "", `${brief(card.agents[0], 40)} answers.`));
  const date = card.copies.map((c) => c.as_of).sort()[0];
  if (date) facts.append(make("p", "", `Facts as of ${sayDate(date, "en")}.`));
  if (sizes) facts.append(make("p", "", `${sizes.ink} bytes${keyId ? `, key ${keyId}` : ""}.`));
  paper.append(place(facts, { x: M, y: CARD_CODE.y + 0.07, w: CARD_CODE.x - M - 0.02, h: CARD_CODE.size - 0.14, pt: 9.5 }));
  if (code) paper.append(square(make, code, CARD_CODE, "The agent itself is printed in this square."));
  settle(paper, "en", doc);
  return paper;
}
const M = 0.24; // the card's margin

/** A stranger's text may be of any length and the card is small: whole sentences if one fits, else whole words. @param {string} text @param {number} most */
function brief(text, most) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= most) return clean;
  const start = clean.slice(0, most), end = start.search(/[.!?] [^.!?]*$/);
  return end > most / 3 ? start.slice(0, end + 1) : `${start.slice(0, start.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

/** @param {Maker} make @param {LineBox} box @param {string} text @param {number} pt */
function lineOf(make, box, text, pt) {
  const { line } = box;
  const item = make("li", `line ${line.type}${box.urgent ? " urgent" : ""} fit`);
  item.dataset.n = String(line.n);
  place(item, { ...box, pt: box.urgent ? pt * 1.25 : pt });
  item.style.setProperty("--text", String(box.text));
  item.style.setProperty("--pad", String(box.pad));
  item.dataset.pad = String(box.pad); // what a second fitting starts from again
  item.append(make("span", "n", String(line.n)), " ");
  item.append(saidOf(make, line, text));
  if (line.type === "med") item.append(pills(make, line, box));
  return item;
}

/** @typedef {import("./layout.js").LineBox} LineBox */
/** @typedef {import("./layout.js").Box} Box */
/** @typedef {((tag: string, name?: string, text?: string) => HTMLElement) & { svg: (tag: string) => SVGElement }} Maker */

/** What a phone opens when it reads the square, for those who want to know first and for those whose camera does nothing. */
const ADDRESS = `${HOME.replace(/^https?:\/\//, "")}${READER.replace(/\/$/, "")}`;

/** The same invitation in the other five languages, each marked as what it is. @param {Maker} make */
function tongues(make) {
  const row = make("p", "tongues");
  row.append(...TONGUES.flatMap(([lang, text], i) => { const said = make("span", "", text); said.lang = lang; return i ? [" ", said] : [said]; }));
  return row;
}

/** The first sentence of the head says who the sheet is from, the rest says until when. Both are printed as they are. @param {string} meta @param {any} sheet */
function splitMeta(meta, sheet) {
  const after = Math.max(...[sheet.id, sheet.from, sheet.unit ?? ""].map((s) => meta.indexOf(s) + s.length));
  const end = after + meta.slice(after).search(/[.。]/) + 1;
  return [meta.slice(0, end), meta.slice(end).trim()];
}

/** @param {Maker} make @param {import("./parts.js").Part[]} parts */
const inked = (make, parts) => parts.map((p) => (p.bold ? make("b", p.act ? "act" : p.whole ? "whole" : "", p.text) : p.text));

/** What stays on one row is wrapped in place, so the text itself is untouched. @param {Maker} make @param {Element} root */
function keepTogether(make, root) {
  for (const node of [...root.childNodes]) {
    if (node.nodeType === 1) { keepTogether(make, /** @type {Element} */ (node)); continue; }
    const parts = (node.nodeValue ?? "").split(KEPT);
    if (parts.length > 1) /** @type {ChildNode} */ (node).replaceWith(...parts.filter(Boolean).map((p) => (/\d/.test(p) ? make("span", "whole", p) : p)));
  }
}

/** The element of one sentence. @param {Maker} make @param {any} line @param {string} text */
export function saidOf(make, line, text) {
  const said = make("span", "said");
  said.append(...phrase(make, line, text));
  keepTogether(make, said);
  return said;
}

/** The sentence, letter for letter, with the part the eye looks for in bold. @param {Maker} make @param {any} line @param {string} text */
function phrase(make, line, text) {
  if (line.type !== "med") return inked(make, partsOf(line, text));
  const { name, joint, take } = medicineParts(line, text), first = make("span", "name"), second = make("span", "take");
  first.append(...inked(make, name));
  second.append(...inked(make, take));
  return take.length ? [first, joint, second] : [first];
}

/** Four places in a day. One filled circle is one pill; a dash is none. The sentence says the same, so nobody hears it twice. @param {Maker} make @param {any} line @param {LineBox} box */
function pills(make, line, box) {
  const row = make("span", "pills");
  row.setAttribute("aria-hidden", "true");
  row.style.setProperty("--from", String(SLOT.x - box.x));
  for (const slot of SLOT.names) {
    const cell = make("span", "slot");
    const count = line.doses[slot] || 0;
    cell.append(...Array.from({ length: count || 1 }, () => make("i", count ? "pill" : "none")));
    row.append(cell);
  }
  return row;
}

/** @param {Maker} make @param {Box} head @param {number} pt @param {string} lang */
function slots(make, head, pt, lang) {
  const row = make("div", "slots fit");
  row.setAttribute("aria-hidden", "true");
  row.append(...SLOT.names.map((slot) => make("span", "slot", ui(slot, lang))));
  return place(row, { x: SLOT.x, y: head.y, w: SLOT.w * 4, h: head.h, pt: Math.max(SMALLEST, pt * 0.84) });
}

/** The name corner. Folded back, it is gone from the page and from every picture of it. @param {Maker} make @param {any} plan @param {any} slip @param {string} lang */
function corner(make, plan, slip, lang) {
  const box = make("div", "corner");
  const line = svg(make, "fold", `0 0 ${plan.fold} ${plan.fold}`);
  const path = make.svg("path");
  path.setAttribute("d", `M0 0L${plan.fold} ${plan.fold}`);
  line.append(path);
  place(line, { x: plan.page.w - plan.fold, y: 0, w: plan.fold, h: plan.fold });
  const name = make("p", "name fit");
  name.append(make("span", "hidden", `${word("name", lang)}: `), make("b", "", slip.person));
  const hint = make("p", "hint", word("fold", lang));
  hint.style.setProperty("--fold", String(plan.fold));
  box.append(place(name, plan.name), line, hint);
  if (slip.code) box.append(square(make, slip.code, SLIP, word("name", lang)));
  return box;
}

/** @type {Record<string, string>} */
const SHAPES = { tl: "M0 0H20V20H0Z", tr: "M0 0H20V20H0ZM5 5V15H15V5Z", br: "M10 0A10 10 0 1 1 10 20A10 10 0 1 1 10 0Z", bl: "M10 1L20 19H0Z" };
/** @param {Maker} make @param {{ id: string, x: number, y: number }} at */
function mark(make, { id, x, y }) {
  const s = svg(make, "mark", "0 0 20 20");
  const path = make.svg("path");
  path.setAttribute("d", SHAPES[id]);
  path.setAttribute("fill-rule", "evenodd");
  s.append(path);
  return place(s, { x, y, w: MARK, h: MARK });
}

/** @param {Maker} make @param {any} code @param {{ x: number, y: number, size: number }} at @param {string} label */
function square(make, code, at, label) {
  const { size, path: d } = drawCode(code);
  const s = svg(make, "code", `0 0 ${size} ${size}`);
  s.removeAttribute("aria-hidden");
  s.setAttribute("role", "img");
  s.setAttribute("aria-label", label);
  const path = make.svg("path");
  path.setAttribute("d", d);
  s.append(path);
  return place(s, { x: at.x, y: at.y, w: at.size, h: at.size });
}

// ---- making and placing ----

/** @param {Document} doc @returns {Maker} */
export function maker(doc) {
  const make = (/** @type {string} */ tag, name = "", /** @type {string | undefined} */ text = undefined) => {
    const el = doc.createElement(tag);
    if (name) el.className = name;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  make.svg = (/** @type {string} */ tag) => /** @type {SVGElement} */ (doc.createElementNS(SVG, tag));
  return make;
}

/** @param {Maker} make @param {string} name @param {string} view */
function svg(make, name, view) {
  const s = make.svg("svg");
  s.setAttribute("class", name);
  s.setAttribute("viewBox", view);
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  return s;
}

/** @template {HTMLElement | SVGElement} T @param {T} el @param {Box} box */
function place(el, { x, y, w, h, pt }) {
  el.classList.add("box");
  for (const [k, v] of Object.entries({ x, y, w, h })) el.style.setProperty(`--${k}`, String(Math.round(v * 1e4) / 1e4));
  if (pt) {
    el.style.setProperty("--pt", String(Math.round(pt * 100) / 100));
    el.dataset.pt = String(pt);
  }
  return el;
}

// ---- fitting ----

/** Fit now with what is loaded, and once more when the fonts are in. @param {HTMLElement} paper @param {string} lang @param {Document} doc */
function settle(paper, lang, doc) {
  if (!doc.body || !doc.fonts) return;
  fit(paper, lang, doc);
  const style = ["400", "700"].map((w) => `${w} 16px ${lang === "vi" ? '"Noto Sans Paper"' : '"Hyperlegible Paper", "Noto Sans Paper"'}`);
  const text = paper.textContent ?? "";
  if (style.every((s) => doc.fonts.check(s, text))) return;
  settling.set(paper, Promise.all(style.map((s) => doc.fonts.load(s, text))).then(() => fit(paper, lang, doc), () => {}));
}

/**
 * Text that is too long for its box gets smaller in quarter points. It is measured on a hidden bench at 96 pixels to the inch,
 * so the result does not depend on how large the paper is shown.
 * @param {HTMLElement} paper @param {string} lang @param {Document} doc
 */
function fit(paper, lang, doc) {
  const bench = doc.createElement("div");
  bench.className = "paper-bench";
  const copy = paper.parentNode ? /** @type {HTMLElement} */ (paper.cloneNode(true)) : paper; // never taken out of where somebody put it
  bench.append(copy);
  doc.body.append(bench);
  try {
    if (Math.abs(copy.getBoundingClientRect().width / 96 - Number(copy.dataset.w ?? 8.5)) > 0.01) return; // the style sheet is not there yet
    const real = [...paper.querySelectorAll(".fit")];
    const boxes = /** @type {HTMLElement[]} */ ([...copy.querySelectorAll(".fit")]);
    const size = boxes.map((box) => shrink(box, smallest(lang)));
    level(boxes, size);
    boxes.forEach((box, i) => {
      for (const name of ["--pt", "--pad"]) /** @type {HTMLElement} */ (real[i]).style.setProperty(name, box.style.getPropertyValue(name));
      real[i].classList.toggle("cut", box.classList.contains("cut"));
    });
    boxes.forEach((box, i) => {
      if (box.matches("li")) strokes(box, /** @type {HTMLElement} */ (real[i]), doc);
    });
  } finally {
    if (copy === paper) paper.remove();
    bench.remove();
  }
}

/** Lines of one group keep one size, and groups that are nearly the same size become the same. @param {HTMLElement[]} boxes @param {number[]} size */
function level(boxes, size) {
  /** @type {Map<Element | null, number>} */
  const least = new Map();
  boxes.forEach((box, i) => { if (box.matches("li:not(.urgent)")) least.set(box.parentElement, Math.min(size[i], least.get(box.parentElement) ?? Infinity)); });
  const smallest = Math.min(...least.values());
  boxes.forEach((box) => {
    const own = least.get(box.parentElement);
    if (own && box.matches("li")) box.style.setProperty("--pt", String(own - smallest <= 1.25 ? smallest : own));
  });
}

/** @param {HTMLElement} box @param {number} least */
function shrink(box, least) {
  let pt = Number(box.dataset.pt);
  box.classList.remove("cut");
  const air = box.dataset.pad;
  const fits = () => {
    box.style.setProperty("--pt", String(pt));
    if (air) box.style.setProperty("--pad", air);
    if (!spills(box)) return true;
    if (!air) return false;
    box.style.setProperty("--pad", String(Number(air) * 0.35)); // closer lines before smaller words
    return !spills(box);
  };
  while (!fits() && pt > least) pt = Math.max(least, pt - STEP);
  if (box.matches(".name, .from, .foot")) box.classList.toggle("cut", !fits()); // a name can be longer than any size helps
  return pt;
}

/** Does any word stick out of its box? Lists of cells are checked cell by cell. @param {HTMLElement} box */
function spills(box) {
  const cells = box.querySelectorAll(".slot:not(.pills .slot)");
  const room = cells.length ? [...cells] : [box.querySelector(".said") ?? box];
  return room.some((el) => {
    const frame = el.getBoundingClientRect();
    const edge = box.getBoundingClientRect();
    const hair = box.matches(".med") ? 3 : box.matches("li") ? 2 : 0; // lines keep a little clear of the rules around them
    const top = edge.top + hair, bottom = edge.bottom - hair;
    // A rectangle of text is as high as the font's metrics, about 1.3 em. The letters stay an eighth inside it.
    // The number is taller than the words beside it and must not reach the rule above either.
    const number = box.querySelector(".n")?.getBoundingClientRect();
    if (number && box.matches(".med") && number.top + (number.height - parseFloat(getComputedStyle(/** @type {Element} */ (box.querySelector(".n"))).fontSize) * 0.7) / 2 < edge.top + 3) return true;
    return textRects(el).some((r) => r.right > frame.right + 0.3 || r.bottom - r.height * 0.13 > bottom || r.top + r.height * 0.13 < top);
  });
}

/** The rectangles of the words themselves, without the boxes around them. @param {Element} root */
function textRects(root) {
  const doc = root.ownerDocument, range = doc.createRange(), rects = /** @type {DOMRect[]} */ ([]);
  const walk = doc.createTreeWalker(root, 4); // text nodes
  while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); rects.push(...range.getClientRects()); }
  return rects;
}

/** One stroke of highlighter for each row of the text, in inches from the box. The ends are uneven the way a felt tip leaves them. @param {HTMLElement} measured @param {HTMLElement} target @param {Document} doc */
function strokes(measured, target, doc) {
  target.querySelectorAll(".stroke").forEach((s) => s.remove());
  const said = measured.querySelector(".said");
  if (!said) return;
  const origin = measured.getBoundingClientRect();
  /** @type {{ left: number, right: number, top: number, bottom: number }[]} */
  const rows = [];
  for (const r of textRects(said)) {
    if (r.width < 1) continue;
    const row = rows.find((o) => Math.abs((o.top + o.bottom) / 2 - (r.top + r.bottom) / 2) < r.height / 2);
    if (row) Object.assign(row, { left: Math.min(row.left, r.left), right: Math.max(row.right, r.right), top: Math.min(row.top, r.top), bottom: Math.max(row.bottom, r.bottom) });
    else rows.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  const make = maker(doc);
  let before = 0;
  const total = rows.reduce((s, r) => s + r.right - r.left, 0);
  const n = Number(measured.dataset.n);
  rows.forEach((r, i) => {
    const em = (Number(measured.style.getPropertyValue("--pt")) * 96) / 72;
    const middle = (r.top + r.bottom) / 2;
    const w = (r.right - r.left) / 96 + 0.14;
    const h = (em * 1.22) / 96;
    const s = svg(make, "stroke", `0 0 ${w.toFixed(3)} ${h.toFixed(3)}`);
    const path = make.svg("path");
    path.setAttribute("d", felt(w, h, n * 7 + i * 3));
    s.append(path);
    place(s, { x: (r.left - origin.left) / 96 - 0.07, y: (middle - origin.top) / 96 - h / 2, w, h });
    s.style.setProperty("--after", (before / total).toFixed(3));
    s.style.setProperty("--share", ((r.right - r.left) / total).toFixed(3));
    before += r.right - r.left;
    target.prepend(s);
  });
}

/** The outline of one stroke: slanted ends, edges that wander by a hair. The same line always gets the same stroke. @param {number} w @param {number} h @param {number} seed */
function felt(w, h, seed) {
  const wave = (/** @type {number} */ k) => (Math.sin(seed * 12.9898 + k * 78.233) + 1) / 2;
  const f = (/** @type {number} */ v) => v.toFixed(3);
  const top = (/** @type {number} */ k) => f(h * 0.07 * wave(k));
  const low = (/** @type {number} */ k) => f(h - h * 0.07 * wave(k + 9));
  const a = 0.05 * wave(1), b = 0.05 * wave(2);
  return `M${f(0.045 + a)} ${top(3)}Q${f(w * 0.3)} ${top(4)} ${f(w * 0.55)} ${top(5)}T${f(w - 0.012)} ${top(6)}`
    + `L${f(w - 0.03 - b * 0.4)} ${f(h * 0.4)}L${f(w - 0.022)} ${f(h * 0.62)}L${f(w - 0.05 - b)} ${low(1)}`
    + `Q${f(w * 0.7)} ${low(2)} ${f(w * 0.45)} ${low(3)}T${f(0.008)} ${low(4)}L${f(0.022 + a * 0.4)} ${f(h * 0.55)}L${f(0.012)} ${f(h * 0.4)}Z`;
}
