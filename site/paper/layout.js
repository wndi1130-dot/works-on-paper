// Where every box of a sheet goes, worked out from the sheet alone and never from the language on show.
// So the Korean page and the English page have the same boxes, and one can lie over the other.
// All numbers are inches on a US Letter page, except `pt`.
import { CODE, FOLDS, NAME_FOLD, PAGE, SLIP } from "./geometry.js";
import { medicineParts, partsOf } from "./parts.js";

/** The page's own lines. Text starts at `text`, its number hangs to the left of it. */
export const GRID = { left: 0.7, text: 1.16, right: 7.8, split: 4.06, second: 4.32, secondText: 4.78, aside: 5.12 };
const TOP = 2.12; // below the name corner: at this height the dashed line has left the text area
const UPPER_END = FOLDS[1] - 0.14;
const LOWER_TOP = FOLDS[1] + 0.12;
const LOWER_END = CODE.y + CODE.size - 0.09; // the last dark row of the square
const FOOT = 10.42;
const PROMISE = 1.06;
const BLEED = 0.17; // the words beside the square

const LINE = 1.24; // line height
const CLOSE = 1.17; // in the medicine table, where name and direction belong together
export const SMALLEST = 9.5;
const SIZES = [15, 14.5, 14, 13.5, 13, 12.75, 12.5, 12.25, 12, 11.75, 11.5, 11.25, 11, 10.75, 10.5];
const LOWER = new Set(["next", "questions", "where-to-go", "who-to-call"]);
const SLOTS = ["morning", "noon", "evening", "bedtime"];
export const SLOT = { names: SLOTS, x: 5.18, w: 2.62 / 4 };

/** @typedef {import("./parts.js").Part} Part */
/** @typedef {{ id: string, lines: any[] }} Group */
/** @typedef {{ x: number, y: number, w: number, h: number, pt?: number }} Box */
/** @typedef {Box & { n: number, line: any, urgent: boolean, med: boolean, text: number, pad: number }} LineBox */
/** @typedef {{ id: string, head: (Box & { quiet: boolean }) | null, lines: LineBox[] }} Placed */

export class PaperError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = "PaperError";
    this.code = "too-long";
  }
}

// How wide the paper's letters are, in hundredths of an em: two figures each, from the space to "~" and from "А" to "я".
const HYPERLEGIBLE = "2929326760937317313149602236224065415558625960526259222256635649786462656758567070405264548370726073626057696086645961324034563825535749575432575526255127855555575835483455487049464735243555";
const NOTO = "2425396154796922292952542530253654545454545454545454252554545441856161606952496870332759508672745774595253695788565454313631544128535846585333585925255125885957585839453559497550494436523654";
const CYRILLIC = "61586149695286547272606686707269576053587856706498976581586194615356534257527346595951567358565858474449704958568585597352477655";
const OTHERS = /** @type {Record<string, number>} */ ({ "\u00a0": 0.29, "°": 0.36, "–": 0.5, "—": 0.83, "’": 0.24, "‘": 0.24, "“": 0.42, "”": 0.42 });
const nth = (/** @type {string} */ table, /** @type {number} */ i) => Number(table.slice(2 * i, 2 * i + 2)) / 100;

/** Vietnamese is set in Noto Sans, everything else in Hyperlegible. */
const faceOf = (/** @type {string} */ text) => (/[\u0102\u0103\u0110\u0111\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef9]/.test(text) ? NOTO : HYPERLEGIBLE);

/** Width of a text in ems, good to half a percent, Vietnamese to one and a half: only the kerning is left out. The page itself does the exact fit. @param {string} text @param {string} [face] @param {number} [bold] how much wider the letters are */
export function ems(text, face = faceOf(text), bold = 1) {
  let sum = 0, even = 0; // characters of Korean and Chinese are as wide in bold
  for (const c of text) {
    const u = c.codePointAt(0) ?? 0;
    if (u >= 0x2e80) { even += u >= 0xac00 && u <= 0xd7a3 ? 0.92 : 1; continue; }
    const plain = c.normalize("NFD").codePointAt(0) ?? 0; // "é" is as wide as "e"
    if (plain >= 0x20 && plain <= 0x7e) sum += nth(face, plain - 0x20);
    else if (plain >= 0x410 && plain <= 0x44f) sum += nth(CYRILLIC, plain - 0x410);
    else sum += OTHERS[c] ?? 0.58;
  }
  return sum * bold + even;
}

/** A number and the word after it stay on one row: "3 lb", "(1.4 kg)", "15 января", "2,000 毫克". Chinese has no spaces, so there it is the two characters after it. */
export const KEPT = /((?:[(（]|Room )?\d[\d.,:]*(?: ?(?:[\u3400-\u9fff]{1,2}|[^\s\d，。、；：（(\u3400-\u9fff]{1,12}))?(?: m\.)?)/;
const ALL_KEPT = new RegExp(KEPT.source, "g");
/** Where a row may end inside Chinese: around every character, but not before a closing mark, after an opening one, or inside what stays together. */
const ENDS = /(?<=[\u3400-\u9fff，。、；：）])(?![，。、；：）\u2060])|(?<![（\u00a0\u2060])(?=[\u3400-\u9fff（])/;
const held = (/** @type {string} */ text) => [...text.replaceAll(" ", "\u00a0")].join("\u2060"); // no-break spaces, and a word joiner between all letters

/** How much wider bold letters are. Russian ones gain more than Latin ones. @param {string} text */
const boldOf = (text) => (/[а-яё]/i.test(text) ? 1.07 : 1.06);

/** May a row end between two letters that have no space between them? @param {string} last @param {string} next */
const endsBetween = (last, next) => (last + next).split(ENDS).length > 1;

/**
 * What a browser cannot break, in order: how wide it is and the blank before it. Where one part ends and the next begins without
 * a space is no place to break: the full stop after a telephone number goes where the number goes.
 * @param {Part[]} parts @param {string} face
 */
function pieces(parts, face) {
  /** @type {{ wide: number, blank: number }[]} */
  const out = [];
  let blank = 0, last = "";
  for (const { text, bold, whole } of parts) {
    (whole ? held(text) : text.replace(ALL_KEPT, held)).split(" ").forEach((word, i) => {
      if (i) blank = nth(face, 0);
      for (const piece of word.split(ENDS)) {
        if (!piece) continue;
        const wide = ems(piece.replaceAll("\u2060", ""), face, bold ? boldOf(piece) : 1);
        if (last && !blank && !endsBetween(last, piece[0])) out[out.length - 1].wide += wide;
        else out.push({ wide, blank });
        blank = 0;
        last = piece[piece.length - 1];
      }
    });
  }
  return { out, blank };
}

/**
 * How many rows a sentence takes at this size, broken word by word as a browser does it.
 * What to do stands beside its condition or goes to the next row as a whole.
 * @param {Part[]} parts @param {number} width @param {number} pt @param {string} [face] @returns {number}
 */
export function rows(parts, width, pt, face = faceOf(parts.map((p) => p.text).join(""))) {
  const room = (width * 72) / pt / (face === NOTO ? 1.015 : 1.005); // the most a text was ever wider than its letters
  const act = parts.find((p) => p.act), { out, blank: gap } = pieces(parts.filter((p) => p !== act), face);
  let count = 1, used = 0;
  for (const { wide, blank } of out) {
    if (used && used + blank + wide > room) { count += 1; used = 0; }
    if (wide > room) count += Math.ceil(wide / room) - 1;
    used += (used ? blank : 0) + (wide > room ? wide % room : wide);
  }
  if (!act || used + gap + ems(act.text, face, boldOf(act.text)) <= room) return count;
  return count + rows([{ text: act.text, bold: true }], width, pt, face);
}

/**
 * The height that holds a line in every language, air included. The English is set at full size with full air.
 * A translation may be a little smaller and closer before it costs a row, and the room it leaves in English is good air too.
 * @param {Part[][]} texts @param {number} width @param {number} pt @param {number} pad @param {Part[][]} [names] a medicine: its name and what it is for, in rows of their own above the texts
 */
function height(texts, width, pt, pad, names, line = LINE) {
  const small = Math.max(pt * 0.85, 10.25), over = (/** @type {number} */ i, /** @type {number} */ size) => (names ? rows(names[i], width, size) : 0);
  const tight = Math.max(...texts.slice(1).map((t, i) => Math.min(over(i + 1, pt) * pt * 0.88 + rows(t, width, pt) * pt, over(i + 1, small) * pt * 0.88 + rows(t, width, small) * small)));
  return Math.max((over(0, pt) + rows(texts[0] ?? [], width, pt)) * pt * line / 72 + pad, tight * line / 72 + pad * 0.35 + (names ? 0.03 : 0.01));
}

/** Groups in printed order. @param {any[]} lines @returns {Group[]} */
function groupsOf(lines) {
  /** @type {Group[]} */
  const groups = [];
  for (const line of lines) {
    const last = groups.at(-1);
    if (last && last.id === line.group) last.lines.push(line);
    else groups.push({ id: line.group, lines: [line] });
  }
  return groups;
}

/** Groups become bands across the page. "Every day" and "call if" are short and belong together, so they stand side by side. @param {Group[]} groups */
function bandsOf(groups) {
  const bands = [];
  for (let i = 0; i < groups.length; i += 1) {
    if (groups[i].id === "every-day" && groups[i + 1]?.id === "call-if") bands.push([groups[i], groups[(i += 1)]]);
    else bands.push([groups[i]]);
  }
  return bands;
}

/**
 * @param {{ lines: any[] }} sheet
 * @param {(line: any) => string[]} texts every wording of a line, English first
 */
export function layout(sheet, texts) {
  const bands = bandsOf(groupsOf(sheet.lines));
  const upper = bands.filter((b) => !LOWER.has(b[0].id));
  const lower = bands.filter((b) => LOWER.has(b[0].id));
  const below = SIZES.map((pt) => ({ pt, groups: flow(lower, LOWER_TOP, LOWER_END - PROMISE - 0.12, pt, texts, true) })).find((r) => r.groups);
  const above = SIZES.map((pt) => ({ pt, groups: flow(upper, TOP, UPPER_END, pt, texts, false) })).find((r) => r.groups && below && r.pt <= below.pt + 1);
  if (!above || !below) throw new PaperError("These lines do not fit on one page. Take some out, or make two sheets.");
  const small = Math.min(above.pt, below.pt);
  const upperPart = above.groups ?? [];
  const lowerPart = (small < below.pt ? flow(lower, LOWER_TOP, LOWER_END - PROMISE - 0.12, small, texts, true) : below.groups) ?? [];
  return { sizes: [above.pt, small], groups: [...upperPart.map((g) => ({ ...g, pt: above.pt })), ...lowerPart.map((g) => ({ ...g, pt: small }))], ...fixed() };
}

/**
 * Set bands under each other between two heights. Returns null when they do not fit at this size.
 * @param {Group[][]} bands @param {number} from @param {number} to @param {number} pt @param {(line: any) => string[]} texts @param {boolean} narrow
 * @returns {Placed[] | null} */
function flow(bands, from, to, pt, texts, narrow) {
  const em = pt / 72;
  const head = em * (narrow ? 0.45 : 2.3); // beside the square there is a rule and no heading: the lines say what they are
  const pad = em * 0.52;
  const measured = bands.map((band) => {
    const columns = band.map((group, i) => {
      const left = i ? GRID.second : GRID.left;
      const text = i ? GRID.secondText : GRID.text;
      const right = narrow ? GRID.aside : band.length > 1 && !i ? GRID.split : GRID.right;
      const urgent = group.id === "emergency";
      const lines = group.lines.map((line) => {
        const said = texts(line);
        if (urgent) return { line, h: Math.max(em * 2.4, height(said.map((t) => partsOf(line, t)), right - text, pt * 1.25, em * 0.9)), urgent };
        if (line.type === "med") {
          const parts = said.map((t) => medicineParts(line, t));
          return { line, h: height(parts.map((p) => p.take), SLOT.x - 0.1 - text, pt, pad * 1.25, parts.map((p) => p.name), CLOSE), med: true };
        }
        const parts = said.map((t) => partsOf(line, t));
        return { line, h: height(parts, right - text, pt, pad * (group.id === "medicines" ? 1.6 : 1)), one: rows(parts[0], right - text, pt) === 1 };
      });
      // The rows of the medicine table are all as high as the highest.
      const row = Math.max(...lines.map((l) => (l.med ? l.h : 0)));
      for (const l of lines) if (l.med) l.h = row;
      return { group, left, text, right, urgent, lines, h: (urgent ? 0 : head) + lines.reduce((s, l) => s + l.h, 0) };
    });
    return { columns, h: Math.max(...columns.map((c) => c.h)) };
  });
  let free = to - from - measured.reduce((s, b) => s + b.h, 0);
  // The black band is its own signal and needs less air above it than a heading does.
  /** @type {number[]} */
  const weights = measured.map((b, i) => (i === 0 ? 0 : b.columns[0].urgent ? 0.6 : 1));
  const gaps = Math.max(1, weights.reduce((sum, w) => sum + w, 0));
  if (free < gaps * em * (narrow ? 0.7 : 0.85)) return null;

  // What is left over opens the space between groups first, then between lines, and the last band rests on the end.
  const wide = em * (narrow ? 1.1 : 2.1);
  // A line that takes two rows only in translation would leave a hole in the English page. When there is room, its neighbours become as high.
  for (const band of measured) {
    if (band.columns.length > 1) continue;
    const single = band.columns[0].lines.filter((l) => l.one);
    const high = Math.max(...single.map((l) => l.h)), cost = single.reduce((s, l) => s + high - l.h, 0);
    if (!cost || cost > free - gaps * wide) continue;
    for (const l of single) l.h = high;
    band.h += cost;
    free -= cost;
  }
  const gap = Math.min(free / gaps, wide);
  const count = measured.reduce((s, b) => s + Math.max(...b.columns.map((c) => c.lines.length)), 0);
  const loose = narrow ? 0 : Math.min((free - gap * gaps) / Math.max(1, count), em * 0.6);
  /** @type {Placed[]} */
  const out = [];
  let y = from;
  measured.forEach((band, i) => {
    const last = !narrow && i === measured.length - 1 && band.columns[0].urgent;
    if (last) y = to - band.h;
    for (const c of band.columns) {
      let at = y + (c.urgent ? 0 : head);
      const lines = c.lines.map((l) => {
        const h = l.h + (c.urgent ? 0 : loose);
        const box = { n: l.line.n, line: l.line, urgent: Boolean(l.urgent), med: Boolean(l.med), x: c.left, y: at, w: c.right - c.left, h, text: c.text - c.left, pad: c.urgent ? 0 : ((c.group.id === "medicines" ? pad * 1.6 : pad) + loose) / 2 };
        // The black band reaches a little into the margins, so its number and words still line up with the others.
        if (c.urgent) Object.assign(box, { x: box.x - BLEED, w: box.w + 2 * BLEED, text: box.text + BLEED });
        at += h;
        return box;
      });
      out.push({ id: c.group.id, head: c.urgent ? null : { x: c.left, y, w: c.right - c.left, h: head, quiet: narrow }, lines });
    }
    y += band.h + gap * (weights[i + 1] ?? 0) + loose * Math.max(...band.columns.map((c) => c.lines.length));
  });
  return out;
}

/** The boxes that every sheet has in the same place. */
function fixed() {
  return {
    from: { x: GRID.left, y: 0.56, w: 4.7, h: 0.26, pt: 13 },
    title: { x: GRID.left, y: 0.79, w: 4.9, h: 0.72, pt: 46 },
    dates: { x: GRID.left, y: 1.62, w: 5.4, h: 0.24, pt: 12 },
    name: { x: SLIP.x - 0.25, y: 0.21, w: SLIP.size + 0.5, h: 0.22, pt: 11.5 },
    promise: { x: GRID.left, y: LOWER_END - PROMISE, w: CODE.x - 0.02 - GRID.left, h: PROMISE, pt: 11 },
    address: { x: CODE.x, y: CODE.y + CODE.size + 0.01, w: CODE.size, h: 0.19, pt: 10 },
    foot: { x: GRID.left, y: FOOT, w: GRID.right - GRID.left, h: 0.2, pt: SMALLEST },
    fold: NAME_FOLD,
    page: PAGE,
  };
}
