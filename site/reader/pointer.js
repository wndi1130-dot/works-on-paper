// What a model may put on a sheet's screen: nothing of its own.
//
// It answers by pointing, "[2] [4]", or by quoting the person, "[none: a cold shower] [13]".
// Three things are taken from what it writes: the numbers of lines that exist, whether it wrote
// [none], and words the person really typed. The quotation is cut out of the person's own text.
// Everything else is dropped here, unseen, so there is nothing to check for lies or orders.

/** @typedef {{ lines: number[], none: boolean, about: string | null }} Pointer */

const MOST_READ = 8000; // of what the model wrote; an answer needs a few dozen characters
const SHORTEST = 2, LONGEST = 60; // characters of a quotation

const OPEN = "[\\[【〔]", CLOSE = "[\\]】〕]";
const LEAD = "(?:lines?|líneas?|lineas?|줄|행|第|dòng|строк[аиеу]?|#|no\\.?)?"; // fold() has made "no" of №
const TAIL = "(?:번째 줄|번 줄|번|행|줄|行)?";
const NUMBERS = "\\d{1,3}(?: ?(?:,|、|and|y|и|và|와|과) ?\\d{1,3})*";
const LINES = new RegExp(`${OPEN} ?${LEAD} ?(${NUMBERS}) ?${TAIL} ?${CLOSE}`, "giu");
const NONE = new RegExp(`${OPEN} ?none ?(?::([^\\]】〕]*))?${CLOSE}`, "giu");
/** "[none: a cold shower] 13": the brackets forgotten on the last number, and only there. */
const BARE = new RegExp(`${OPEN} ?none ?(?::[^\\]】〕]*)?${CLOSE} ?${LEAD} ?(${NUMBERS}) ?${TAIL}[ .。]*$`, "iu");

/**
 * Text for comparing, and for each of its characters where it began and ended in the original.
 * NFKC, lower case, one space for many, nothing invisible.
 * @param {string} text @returns {{ text: string, from: number[], to: number[] }}
 */
function fold(text) {
  let out = "";
  /** @type {number[]} */ const from = [];
  /** @type {number[]} */ const to = [];
  // A letter goes together with its marks, and the parts of a Korean syllable with each other.
  for (const { 0: piece, index } of text.matchAll(/[\u1100-\u115f][\u1160-\u11a7][\u11a8-\u11ff]?\p{M}*|\P{M}\p{M}*|\p{M}+/gsu)) {
    let same = piece.normalize("NFKC").toLowerCase().replace(/\p{Cf}/gu, "").replace(/\s+/gu, " ");
    if (same === " " && (!out || out.endsWith(" "))) same = "";
    out += same;
    for (let i = 0; i < same.length; i++) { from.push(index); to.push(index + piece.length); }
  }
  return { text: out, from, to };
}

const ENDS = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
/** Would a cut here leave half a word, or turn 80 into 0 and 1.5 into 5? Korean and Chinese words have no such edges. @param {string} before @param {string} after what stands on either side of the cut */
const splits = (before, after) =>
  (/[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\p{N}]$/u.test(before) && /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\p{N}]/u.test(after))
  || (/\p{N}[.,:/]?$/u.test(before) && /^[.,:/]?\p{N}/u.test(after))
  || (/[〇零一二三四五六七八九十百千兩两半]$/.test(before) && /^[〇零一二三四五六七八九十百千兩两半]/.test(after));

/** Every place where these words stand in a text, from the first character to behind the last. Never half a word, and never half a number. @param {string} words @param {string} typed @returns {[number, number][]} */
export function places(words, typed) {
  const wanted = fold(words).text.replace(ENDS, ""), { text, from, to } = fold(typed), /** @type {[number, number][]} */ found = [];
  for (let at = wanted ? text.indexOf(wanted) : -1; at >= 0; at = text.indexOf(wanted, at + 1)) {
    const end = at + wanted.length;
    if (!splits(text.slice(0, at), text.slice(at)) && !splits(text.slice(0, end), text.slice(end))) found.push([from[at], to[end - 1]]);
  }
  return found;
}

const GAP = "[.,'’\\s\\u00a0\\u202f]?", SIGN = /** @type {Record<string, string>} */ ({ 5: "½", 25: "¼", 75: "¾" });
/** A number the way code writes it, as a pattern for the ways people do: 1,200 and 1 200, 1,5 and 1½. The ½ of "1 ½" is no half by itself. @param {string} number */
function loosely(number) {
  const [whole, part] = number.split("."), front = whole.replace(/\d(?=(?:\d{3})+$)/g, `$&${GAP}`);
  return !part ? front : SIGN[part] ? `(?:${front}[.,]${part}|${whole === "0" ? "(?<!\\d\\s?)" : `${front} ?`}${SIGN[part]})` : `${front}[.,]${part}`;
}
/**
 * Where words that code has counted stand in what was typed. Code reads "1200 mg" and "1.2 lít" where they typed "1,200 mg" and "1,2 lít".
 * @param {{ raw: string, at: number, end: number }} counted raw: the message the way code took it @param {string} typed @returns {[number, number] | null}
 */
export function standsAt({ raw, at, end }, typed) {
  const words = raw.slice(at, end), all = (/** @type {string} */ text) => {
    const exact = places(words, text);
    if (!/\d/.test(words)) return exact;
    const loose = words.replace(/\d+(?:\.\d+)?|\s+|[^\d\s]+/g, (part) => (/\s/.test(part) ? "\\s*" : /\d/.test(part) ? loosely(part) : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    // The "l" of "1,5 l" is not the beginning of "1,5 lb". Behind a Korean or a Chinese unit there may be more letters.
    const end = /[\p{Script=Latin}\p{Script=Cyrillic}]$/u.test(words) ? "(?![\\p{Script=Latin}\\p{Script=Cyrillic}\\p{M}])" : "";
    const found = [...text.matchAll(new RegExp(`(?<!\\d|\\d[.,])${loose}(?![.,]?\\d)${end}`, "giu"))].map((m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length]));
    // Both ways, for one of them may be typed as code writes it and the other not: "1,000 mg at noon and 1000 mg at six".
    return [...found, ...exact.filter(([a, b]) => !found.some(([from, to]) => from < b && to > a))].sort((a, b) => a[0] - b[0]);
  };
  // The same words may stand there twice: "1 liter at noon, 1 liter at six".
  return all(typed)[Math.max(0, all(raw).findIndex(([from]) => from >= at))] ?? null;
}

/** A quotation as a slice of what was typed, or null when it was not typed. @param {string} quoted @param {string[]} said */
export function quote(quoted, said) {
  const wanted = fold(quoted).text.replace(ENDS, "");
  if (!wanted) return null;
  // This question first, then the one before it.
  for (const typed of [...said].reverse()) {
    if (wanted === fold(typed).text.replace(ENDS, "")) return null; // all of it is no quotation
    // "The SAME at lunch" and "the same at dinner": the one that is written as it was quoted.
    const all = places(quoted, typed), place = all.find(([at, end]) => typed.slice(at, end) === quoted) ?? all[0];
    if (!place) continue;
    const slice = typed.slice(...place), length = [...slice].length;
    return length >= SHORTEST && length <= LONGEST ? slice : null;
  }
  return null;
}

/**
 * Read a model's answer about a sheet.
 * @param {unknown} text what it wrote
 * @param {string[]} said what the person typed: the question before, if there was one, and this one
 * @param {{ lines: { n: number | null }[] }} sheet
 * @returns {Pointer} lines in the order written, each once
 */
export function readPointer(text, said, sheet) {
  const read = typeof text === "string" ? fold(text.slice(0, MOST_READ)).text.trim() : "";
  const printed = new Set(sheet.lines.map((line) => line.n));
  const nones = [...read.matchAll(NONE)];
  // A number inside a quotation is the person's, not a line.
  const rest = read.replace(NONE, " ");
  const numbers = [...[...rest.matchAll(LINES)].map((m) => m[1]), BARE.exec(read)?.[1] ?? ""].flatMap((list) => (list.match(/\d+/g) || []).map(Number));
  let about = null;
  for (const [, quoted] of nones) about ??= quoted ? quote(quoted, said) : null;
  return { lines: [...new Set(numbers)].filter((n) => printed.has(n)), none: nones.length > 0, about };
}
