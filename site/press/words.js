// Reading a note, as far as code can: where words stand, the sentence around them, amounts, days, clock times, and
// when a medicine is taken. Nothing here understands a note. What it cannot read it does not guess. Pure.

/** How a note writes the warning signs of a sheet. @type {Record<string, RegExp>} */
export const SIGNS = {
  "chest-pain": /\bCP\b|\bchest\b|angina/i, "trouble-breathing": /\bSOB\b|\bDOE\b|breath|dyspn/i, fainting: /faint|syncop|pass\w* out|\bLOC\b/i,
  "face-drooping": /droop|\b(?:face|facial)\s+(?:sag|weak|asym|palsy)/i, "weak-side": /weak|numb/i, "trouble-speaking": /spe[ae][ck]|slur|aphas/i,
  confusion: /confus|\bAMS\b|disorient/i, "heavy-bleeding": /bleed|hemorr/i, "blood-in-stool": /\b(?:blood\w*|black|tarry)\W+(?:in\W+)?(?:the\W+)?stool|melena/i, seizure: /seiz|convuls/i, "blue-lips": /\bblue\b|cyano/i,
  "face-swelling": /\b(?:face|facial|lips?|tongue|throat)\s+(?:swell|swollen|edema)|(?:swell\w*|swollen|edema)\s+(?:of|in)\s+(?:the\s+)?(?:face|lips?|tongue|throat)|angioedema|anaphyl/i,
  "leg-swelling": /\bleg|calf|\bDVT\b/i, "wound-pus": /\bpus|drain|purul/i, "worst-headache": /headache|\bHA\b/i, "hard-to-wake": /\bwak|arous|letharg|drows/i,
};

export const blank = (/** @type {string} */ all) => " ".repeat(all.length);
const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---- where words stand ----

/** @typedef {{ from: number, to: number }} Place */

/**
 * Every way the words can stand in the note. Line breaks, spaces and capitals may differ; nothing else may.
 * Words in two places are joined with "..." and each part is looked for on its own.
 * @param {string} note @param {string} words @returns {Place[][]} empty when any part is not in the note
 */
export function standing(note, words) {
  const parts = String(words).split(/\s*(?:\.{3}|…)\s*/).map((part) => part.trim()).filter(Boolean);
  /** @type {Place[][]} */
  let ways = parts.length ? [[]] : [];
  for (const part of parts) {
    // A match may not start or end inside a word or a number: "5 lb" is not in "15 lb".
    const before = /^[\p{L}\p{N}]/u.test(part) ? "(?<![\\p{L}\\p{N}]|\\p{N}[.,])" : "";
    const after = /[\p{L}\p{N}]$/u.test(part) ? "(?![\\p{L}\\p{N}]|[.,]\\p{N})" : "";
    const hits = [...note.matchAll(new RegExp(before + part.split(/\s+/).map(escape).join("\\s+") + after, "giu"))].map((m) => ({ from: m.index, to: m.index + m[0].length }));
    ways = ways.flatMap((way) => hits.map((hit) => [...way, hit])).slice(0, 24);
  }
  return ways.map((way) => way.sort((a, b) => a.from - b.from));
}

/** The first way they stand there, or null. @param {string} note @param {string} words @returns {Place[] | null} */
export const findWords = (note, words) => standing(note, words)[0] ?? null;

/** @param {string} note @param {Place} place @returns {Place} the whole row */
export const rowAt = (note, { from, to }) => ({ from: note.lastIndexOf("\n", from - 1) + 1, to: (note.indexOf("\n", to) + 1 || note.length + 1) - 1 });

const STOP = /(?<![ap]\.?m|\bDr|\bvs)[.;](?=\s|$)/gi; // "10:30 a.m. Room 2" goes on
/** The sentence around a place, inside its row. @param {string} note @param {Place} place @returns {Place} */
export function sentenceAt(note, place) {
  const row = rowAt(note, place), text = note.slice(row.from, row.to);
  let { from, to } = row;
  for (const m of text.matchAll(STOP)) {
    const at = row.from + m.index;
    if (at < place.from) from = at + 1;
    else if (at >= place.to - 1) { to = at; break; }
  }
  return { from, to };
}

/** The heading a row stands under: the nearest row above that ends with a colon, without an empty row between. @param {string} note @param {Place} place */
export function headingOver(note, place) {
  for (let { from } = rowAt(note, place); from > 0;) {
    const up = rowAt(note, { from: from - 1, to: from - 1 }), text = note.slice(up.from, up.to).trim();
    if (!text) return "";
    if (text.endsWith(":")) return text;
    from = up.from;
  }
  return "";
}

/** The parts of a text that stand for themselves: "Call if >3 lb/24h" and "5 lb/wk". @param {string} text @returns {(Place & { text: string })[]} */
export function partsOf(text) {
  const parts = [];
  let from = 0;
  for (const m of [...[...text.matchAll(/\([^)]*\)|[,;](?!\d)|\.(?=\s|$)|\s(?:or(?!\s+(?:less|lower|more|higher|above|below|greater)\b)|and)\s/gi)].filter((m) => m[0][0] !== "("), null]) {
    const to = m ? m.index : text.length, part = text.slice(from, to), lead = part.length - part.trimStart().length;
    if (part.trim()) parts.push({ from: from + lead, to: from + part.trimEnd().length, text: part.trim() });
    if (m) from = m.index + m[0].length;
  }
  return parts;
}

// ---- amounts ----

/** @type {[RegExp, string, number][]} unit, kind, how many of the smallest */
const UNITS = [
  [/^(?:mcg|µg)(?![a-z])/, "mass", 0.001], [/^mg(?![a-z]|\/dl)/, "mass", 1], [/^(?:g|gm|grams?)(?![a-z])/, "mass", 1000], [/^ml(?![a-z])/, "volume", 1], [/^(?:l|liters?)(?![a-z])/, "volume", 1000],
  [/^(?:lbs?|pounds?)(?![a-z])|^#/, "lb", 1], [/^(?:kgs?|kilos?)(?![a-z])/, "kg", 1], [/^units?(?![a-z])/, "units", 1], [/^min(?:s|utes?)?(?![a-z])/, "minutes", 1],
  [/^(?:h|hrs?|hours?)(?![a-z])/, "time", 1], [/^(?:d|days?)(?![a-z/])/, "time", 24], [/^(?:wks?|weeks?)(?![a-z])/, "time", 168],
];
/** @param {number} n */
export const round = (n) => Math.round(n * 1000) / 1000;

/** Every amount in a text, also in the smallest unit of its kind. kind null: a bare number, or a unit we do not turn into another. The 2 of SpO2 is none.
 * @param {string} text @returns {{ raw: number, n: number, kind: string | null, from: number, to: number }[]} */
export function amountsIn(text) {
  return [...text.matchAll(/(?<![A-WYZa-wyz\d.])(?:\d{1,3}(?:,\d{3})+(?!\d)|\d+(?:\.\d+)?)/g)].map((m) => {
    const raw = Number(m[0].replace(/,/g, "")), to = m.index + m[0].length, after = text.slice(to).replace(/^[ -]/, "").toLowerCase();
    const [, kind, times] = UNITS.find(([re]) => re.test(after)) ?? [null, null, 1];
    return { raw, n: round(raw * times), kind, from: m.index, to };
  });
}

/** What can stand right before a strength and is no medicine: "then 20 mg", "diet 2 g Na". */
export const NO_NAME = "take|give|start|tabs?|caps?|pills?|tablets?|capsules?|doses?|max\\w*|total|then|plus|and|or|for|from|was|now|new|about|up|down|with|than|increased?|decreased?|continue|daily|every|only|each|needed|pain|noon|bedtime|morning|evening|night|days?|weeks?|hours?|home|meds|diet|sodium|salt|protein|fib(?:er|re)|carbs?|limit|net|neg|bid|tid|qid|prn|q\\p{L}+";

// ---- days and clock times ----

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], MONTH = "(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\\.?";
const two = (/** @type {number} */ n) => String(n).padStart(2, "0");

/** Days of the calendar. One without a year is the first that comes once the sheet is printed. @param {string} text @param {string} printed as 2027-01-08 @returns {(Place & { day: string })[]} */
export function daysIn(text, printed) {
  /** @type {(Place & { day: string })[]} */
  const out = [];
  const put = (/** @type {RegExpMatchArray} */ m, /** @type {number} */ year, /** @type {number} */ month, /** @type {number} */ d) => {
    if (month < 1 || month > 12 || d < 1 || d > 31 || m[0] === "24/7") return;
    const on = (/** @type {number} */ y) => `${y}-${two(month)}-${two(d)}`, first = Number(printed.slice(0, 4)), from = m.index ?? 0;
    out.push({ from, to: from + m[0].length, day: year ? on(year < 100 ? 2000 + year : year) : on(first) < printed ? on(first + 1) : on(first) });
  };
  const named = (/** @type {string} */ s) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
  for (const m of text.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g)) put(m, Number(m[3] ?? 0), Number(m[1]), Number(m[2]));
  for (const m of text.matchAll(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(20\\d\\d)\\b)?`, "gi"))) put(m, Number(m[3] ?? 0), named(m[1]), Number(m[2]));
  for (const m of text.matchAll(new RegExp(`(?<!\\d)(\\d{1,2})\\s+${MONTH}(?:,?\\s+(20\\d\\d)\\b)?`, "gi"))) put(m, Number(m[3] ?? 0), named(m[2]), Number(m[1]));
  for (const m of text.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) put(m, Number(m[1]), Number(m[2]), Number(m[3]));
  return out;
}

/** The days of the week a text names, 0 for Sunday. @param {string} text */
export const weekdaysIn = (text) => [...text.matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs|r|ur)?(?:day)?\b/gi)].map((m) => ["sun", "mon", "tue", "wed", "thu", "fri", "sat"].indexOf(m[1].toLowerCase()));

/** Clock times as "HH:MM". Without am or pm it can be either, so both are given. Four digits alone are a time only for a text that has a day in it, and that is taken out first.
 * @param {string} text @returns {(Place & { at: string[] })[]} */
export function clocksIn(text) {
  const out = [];
  for (const m of text.matchAll(/(?<![\d/.:-])(?:(\d{1,2}):([0-5]\d)(?:\s?([ap])\.?m?\b\.?)?|(\d{1,2})(?:([ap])\b|\s?([ap])\.?m\b\.?)|([01]\d|2[0-3])([0-5]\d)(?![\d./:-])(?!\s?(?:mg|mcg|g|ml|l|lbs?|kg|units?|k?cal)\b))/gi)) {
    const [, h, min, half, bare, tight, loose, army, armyMin] = m, hour = Number(h ?? bare ?? army), minutes = min ?? armyMin ?? "00", side = (half ?? tight ?? loose ?? "").toLowerCase();
    if (hour > 23 || (side && (hour < 1 || hour > 12))) continue;
    const hours = side ? [(hour % 12) + (side === "p" ? 12 : 0)] : army || hour > 12 || hour === 0 ? [hour] : [hour % 12, (hour % 12) + 12];
    out.push({ from: m.index, to: m.index + m[0].length, at: hours.map((one) => `${two(one)}:${minutes}`) });
  }
  return out;
}

// ---- when a medicine is taken ----

const SLOTS = /** @type {[string, RegExp][]} */ ([
  ["morning", /(?<![a-z])q?\s?a\.?m\b|\bmornings?\b|\bbreakfast\b/i], ["noon", /\bq?\s?noon\b|\bmidday\b|\blunch\b/i],
  ["evening", /(?<![a-z])q?\s?p\.?m\b|\bevenings?\b|\bdinner\b|\bsupper\b/i], ["bedtime", /(?<![a-z])q?\s?h\.?s\b|\bbedtime\b|\bnightly\b|\b(?:at|every|each) night\b/i],
]);
const OFTEN = /** @type {[number, RegExp][]} */ ([
  [2, /\bb\.?i\.?d\b|\btwice\b|\b(?:two|2) times\b|\b2\s?x|(?<![a-z])q\s?12\s?h/i], [3, /\bt\.?i\.?d\b|\b(?:three|3) times\b|\b3\s?x|(?<![a-z])q\s?8\s?h/i], [4, /\bq\.?i\.?d\b|\b(?:four|4) times\b|\b4\s?x|(?<![a-z])q\s?6\s?h/i],
  [1, /\bdaily\b|(?<![a-z])q\.?\s?d(?:ay)?\b|\bonce\b|\b1\s?x|\b(?:every|each|per|a) day\b|\/\s?d(?:ay)?\b|(?<![a-z])q\s?24\s?h/i],
]);
/** Ways of taking a medicine that the sheet has no sentence for. */
const ODD = /\bthen\b|taper|alternat|\bevery other\b|\bq\.?o\.?d\b|\bweekly\b|\b(?:a|per|every|each)\s?(?:wk|week)\b|\/\s?(?:wk|week)\b|(?<![a-z])q\s?(?:wk|week)|\bM\/?W\/?F\b|(?<![a-z])q\s?(?:36|48|72)\s?h|(?<![a-z])q\s?\d\s?d|sliding|per INR|as directed|titrat|\bon (?:mon|tue|wed|thu|fri|sat|sun)/i;

/** @param {string} text the words of the note about one medicine
 * @returns {{ named: string[], often: number | null, hours: number[], prn: boolean, odd: boolean }} named: times of day. often: how many times a day. hours: how far apart */
export function whenTaken(text) {
  const short = text.replace(/\bevery (\d+)(?:\s?(?:to|-)\s?(\d+))?\s?h(?:ou)?rs?\b/gi, (_, a, b) => `q${a}${b ? `-${b}` : ""}h`);
  const counts = OFTEN.filter(([, re]) => re.test(short)).map(([n]) => n), more = counts.filter((n) => n > 1); // "2x daily" is two times
  const [, least, most] = /(?<![a-z])q\s?(\d+)(?:\s?-\s?(\d+))?\s?h/i.exec(short) ?? [];
  return {
    named: SLOTS.filter(([, re]) => re.test(short)).map(([slot]) => slot), often: more[0] ?? counts[0] ?? null,
    hours: [least, most].filter(Boolean).map(Number), prn: /\bPRN\b|\b(?:as|if|when|only when) (?:you )?need(?:ed)?\b/i.test(short), odd: ODD.test(short) || more.length > 1,
  };
}

/** The rows of a note that carry a question mark: whoever wrote it was not sure either. @param {string} note @returns {(Place & { text: string })[]} */
export function unsureRows(note) {
  const out = [];
  for (const m of note.matchAll(/[^\n]+/g)) if (m[0].includes("?")) out.push({ from: m.index, to: m.index + m[0].length, text: m[0].trim() });
  return out;
}
