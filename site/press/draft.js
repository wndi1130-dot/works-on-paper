// The draft on the table: the lines, who wrote each one, and which of them a person has ticked. Pure: every change gives a new draft.
//
// The rules it keeps, whoever is asking:
//   - only a person ticks a line, and only a line that parses
//   - a line that changes loses its tick
//   - the clerk may add lines that the sheet can print and the note bears out; it cannot change, tick or remove anything a person has touched
//   - a sheet is ready only when every line on the table parses and is ticked
import { near, parseHead, parseLine, PATTERNS } from "../sheet/lines.js";
import { BRANDS } from "../sheet/medicines.js";
import { buildNetwork } from "../sheet/network.js";
import { readSheet } from "../sheet/sheet.js";
import { against, answers, bare } from "./against.js";
import { leftOver } from "./left.js";
import { findWords, headingOver, rowAt, sentenceAt, SIGNS } from "./words.js";

/**
 * @typedef {import("./notes.js").Head} Head
 * @typedef {{ key: number, text: string, from: string, by: "clerk" | "hand", touched: boolean, ticked: boolean }} Row
 * @typedef {{ version: number, next: number, note: string, head: Head, rows: Row[] }} Draft
 */

/** The groups of a take-home sheet, in the order they are printed. */
export const GROUPS = ["medicines", "every-day", "call-if", "emergency", "notes", "next", "questions"];
/** Patterns of the book that belong on a storm sheet, not on this one. */
const ELSEWHERE = new Set(["food-medicine", "stay-safe", "where-to-go", "who-to-call"]);
export const MOST_LINES = 24;

/** @param {Head} head @param {string} [note] @returns {Draft} */
export const newDraft = (head, note = "") => ({ version: 1, next: 1, note, head, rows: [] });

/** The text of a line without its number, with its spaces, quotes, first letter and "Rm" tidied. @param {string} text */
export const tidy = (text) => String(text).replace(/\s+/g, " ").trim().replace(/^\d{1,2}\.\s+/, "").replace(/[\u2018\u2019]/g, "'").replace(/\bRm\b\.?/g, "Room").replace(/^\p{Ll}/u, (c) => c.toUpperCase());

/** The sentences a take-home sheet can print. */
export const BOOK = PATTERNS.filter((p) => !ELSEWHERE.has(p.group));

const MEDICINE = /** @type {{ example: string }} */ (BOOK.find((p) => p.id === "med")).example;
const STRENGTH = /\d\s?(mg|mcg|units?)\b/i; // a line that gives a strength is about a medicine, even when nothing else in it fits

/** What code makes of a line: the parsed line, or the closest pattern. @param {string} text @returns {{ line: any, near: { example: string, why: string, fix?: string } | null }} */
export function look(text) {
  const line = parseLine(text);
  if (line && !ELSEWHERE.has(line.group)) return { line, near: null };
  if (line) return { line: null, near: { example: "", why: "This sentence belongs on a storm sheet." } };
  const close = near(text);
  if (close?.pattern !== "note") return { line: null, near: close };
  if (STRENGTH.test(text)) return { line: null, near: { example: MEDICINE, why: "A medicine also needs what it is for, how many pills to take, and when." } };
  return { line: null, near: { ...close, example: "" } }; // free words are a way out, not a close sentence
}

/** A line as it will be printed: the book's own spelling of it when it parses, as it was written when it does not. @param {string} text */
const proper = (text) => {
  const clean = tidy(text);
  return look(clean).line?.text ?? clean;
};

const groupOf = (/** @type {Row} */ row) => {
  const at = GROUPS.indexOf(look(row.text).line?.group ?? "");
  return at < 0 ? null : at;
};

/** Lines stand in the order they print. A line that does not parse stays behind the one it came after. @param {Row[]} rows */
function inOrder(rows) {
  let last = 0;
  const at = new Map(rows.map((row) => [row, (last = groupOf(row) ?? last)]));
  return rows.map((row, i) => ({ row, i })).sort((a, b) => (at.get(a.row) ?? 0) - (at.get(b.row) ?? 0) || a.i - b.i).map(({ row }) => row);
}

/** @param {Draft} draft @param {Partial<Draft>} change @returns {Draft} */
const next = (draft, change) => ({ ...draft, ...change, version: draft.version + 1 });
const same = (/** @type {string} */ a, /** @type {string} */ b) => proper(a).toLowerCase() === proper(b).toLowerCase();

/** @param {Draft} draft @param {string} note */
export const setNote = (draft, note) => (note === draft.note ? draft : next(draft, { note }));

/** @param {Draft} draft @param {Partial<Head>} change */
export const setHead = (draft, change) => next(draft, { head: { ...draft.head, ...change } });

/**
 * A line a person wrote or picked. @param {Draft} draft @param {{ text: string, from?: string }} line
 * @returns {{ draft: Draft, key: number }}
 */
export function add(draft, { text, from = "" }) {
  const row = /** @type {Row} */ ({ key: draft.next, text: proper(text), from, by: "hand", touched: true, ticked: false });
  return { draft: next(draft, { next: draft.next + 1, rows: inOrder([...draft.rows, row]) }), key: row.key };
}

/** @param {Draft} draft @param {number} key @param {string} text */
export function edit(draft, key, text) {
  const clean = proper(text);
  const row = draft.rows.find((r) => r.key === key);
  if (!row || row.text === clean) return draft;
  return next(draft, { rows: inOrder(draft.rows.map((r) => (r.key === key ? { ...r, text: clean, touched: true, ticked: false } : r))) });
}

/** @param {Draft} draft @param {number} key */
export const remove = (draft, key) => next(draft, { rows: draft.rows.filter((r) => r.key !== key) });

/** Only a line that parses can carry a tick. @param {Draft} draft @param {number} key @param {boolean} on */
export function tick(draft, key, on) {
  const row = draft.rows.find((r) => r.key === key);
  if (!row || row.ticked === on || (on && !look(row.text).line)) return draft;
  return next(draft, { rows: draft.rows.map((r) => (r.key === key ? { ...r, ticked: on, touched: true } : r)) });
}

/** Can this line go one up (-1) or down (1)? Only inside its own group: the groups print in a fixed order. @param {Draft} draft @param {number} key @param {-1 | 1} by */
export function canMove(draft, key, by) {
  const at = draft.rows.findIndex((r) => r.key === key);
  const other = draft.rows[at + by];
  if (at < 0 || !other) return false;
  const [a, b] = [groupOf(draft.rows[at]), groupOf(other)];
  return a === null || b === null || a === b;
}

/** @param {Draft} draft @param {number} key @param {-1 | 1} by */
export function move(draft, key, by) {
  if (!canMove(draft, key, by)) return draft;
  const rows = [...draft.rows];
  const at = rows.findIndex((r) => r.key === key);
  [rows[at], rows[at + by]] = [rows[at + by], rows[at]];
  return next(draft, { rows });
}

const joined = (/** @type {string[]} */ words) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words.at(-1)}` : words[0]);

/**
 * What code can finish in a line of the clerk's: "2 pill", a sign said twice or one that the note does not have, 911
 * where the note sends people to the emergency room, "day or night" when the note does not say it, the ward the way
 * the head of the sheet has it, and the names on the boxes of a medicine to keep away from.
 * @param {string} text @param {string} words the words of the note it stands on @param {{ note: string, head: Head }} paper
 */
function finished(text, words, { note, head }) {
  const places = findWords(note, words) ?? [], around = (/** @type {typeof rowAt} */ how) => places.map((place) => { const { from, to } = how(note, place); return `${headingOver(note, place)} ${note.slice(from, to)}`; }).join(" ");
  text = proper(text.replace(/\b(\d+) pills?\b/g, (_, n) => `${n} pill${n === "1" ? "" : "s"}`));
  const [, list, rest] = /^([^:]+)(: .*\b911\.)$/.exec(text) ?? [];
  if (list) {
    const all = [...new Set(list.split(/,\s*(?:or\s+)?|\s+or\s+/).map((sign) => sign.toLowerCase().trim()).filter(Boolean))];
    const there = all.filter((sign) => { const [id] = look(proper(`${sign}: call 911.`)).line?.signs ?? []; return id && SIGNS[id]?.test(words); });
    const go = !/\b911\b/.test(around(rowAt)) && /\b(?:EDs?|ER|emergency)\b/.test(around(rowAt));
    text = proper(joined(there.length ? there : all) + (go ? ": go to the emergency room." : rest));
  }
  const { line: right, near: close } = look(text);
  if (!right && close?.fix && look(close.fix).line) text = proper(close.fix);
  // "Put your feet up when sit." is a sentence of the book with a word gone. Only one without blanks is put right like this.
  const words_of = (/** @type {string} */ s) => new Set(s.toLowerCase().match(/[a-z]+/g)), whole = BOOK.find((p) => p.example === close?.example && p.type === "do" && !p.fields.length)?.example;
  if (!right && whole) { const [a, b] = [words_of(text), words_of(whole)]; if ([...a].every((word) => b.has(word)) && a.size >= b.size * 0.7) text = whole; }
  // "Marrow Point General Ward 5 West" is the ward of this sheet too.
  const line = look(text).line, who = line?.then?.who ?? line?.who, short = who && bare(who.toLowerCase().replace(head.from.toLowerCase(), "").trim());
  if (who && who !== head.unit && head.unit && short === bare(head.unit)) text = proper(text.replace(who, head.unit));
  if (line?.type === "call" && line.hours === "any" && answers(around(sentenceAt)) === null) text = proper(text.replace(", day or night:", ":"));
  if (line?.type !== "stop" || !line.items.some((/** @type {any} */ item) => !item.brands?.length)) return text;
  const boxes = (/** @type {string} */ name) => [...BRANDS].filter(([, inside]) => inside.length === 1 && inside[0] === name.toLowerCase()).slice(0, 2).map(([brand]) => brand[0].toUpperCase() + brand.slice(1));
  const names = line.items.map((/** @type {any} */ { name, brands }) => { const all = brands?.length ? brands : boxes(name); return all.length ? `${name} (${all.join(", ")})` : name; });
  const full = proper(`Do not take ${joined(names)}.`);
  return look(full).line ? full : text;
}

/**
 * What the clerk may do: put lines on the table, unticked. Returns what became of each, in words it can act on.
 * @param {Draft} draft @param {import("./notes.js").Proposal[]} lines @param {"clerk" | "hand"} [by]
 * @returns {{ draft: Draft, result: { ok: true, put: string[], already: string[], not_a_line: { text: string, why: string, closest: string }[], no_line_yet: string[] } | { ok: false, reason: string } }}
 */
export function propose(draft, lines, by = "clerk") {
  const fresh = lines.map(({ text, from }) => ({ text: by === "clerk" ? finished(proper(text), String(from ?? ""), draft) : proper(text), from: String(from ?? "").trim() })).filter((l) => l.text);
  let rows = [...draft.rows];
  let key = draft.next;
  /** @type {{ ok: true, put: string[], already: string[], not_a_line: { text: string, why: string, closest: string }[], no_line_yet: string[] }} */
  const result = { ok: true, put: [], already: [], not_a_line: [], no_line_yet: [] };
  for (const { text, from } of fresh) {
    const seen = look(text);
    // A note prints anything as it is, untranslated. That door is for people.
    if (seen.line?.type === "note" && by === "clerk") { result.not_a_line.push({ text, why: "Only a person may add a note in free words. Use a pattern, or leave it to the person.", closest: "" }); continue; }
    if (rows.some((r) => same(r.text, text))) { result.already.push(text); continue; }
    // What the sheet cannot print, or the note does not bear out, does not come on the table. Its words stay open, and the person sees them.
    if (!seen.line) { result.not_a_line.push({ text, why: /[<>]/.test(text) ? "A blank of the sentence is still open." : seen.near?.why ?? "It fits no pattern.", closest: seen.near?.example ?? "" }); continue; }
    const why = by === "clerk" ? against(seen.line, from, draft).why : null;
    if (why) { result.not_a_line.push({ text, why, closest: "" }); continue; }
    result.put.push(text);
    rows.push(/** @type {Row} */ ({ key: key++, text, from: findWords(draft.note, from) ? from : "", by, touched: false, ticked: false }));
  }
  if (by === "clerk") rows = asInNote(oneAlarm(rows), draft.note);
  if (rows.length > MOST_LINES) return { draft, result: { ok: false, reason: `A sheet holds at most ${MOST_LINES} lines. Nothing was put on the table.` } };
  rows = inOrder(rows);
  const made = next(draft, { next: key, rows });
  result.no_line_yet = notYet(made).map(({ words }) => words).slice(0, 12);
  return { draft: made, result };
}

/** The clerk's lines stand in the order of the note, whenever they came. A line that a person has touched stays where it is. @param {Row[]} rows @param {string} note */
function asInNote(rows, note) {
  const loose = (/** @type {Row} */ r) => r.by === "clerk" && !r.touched;
  const place = new Map(rows.filter(loose).map((r) => [r, r.from ? findWords(note, r.from)?.[0].from ?? Infinity : Infinity]));
  const sorted = rows.filter(loose).sort((a, b) => (place.get(a) === place.get(b) ? 0 : (place.get(a) ?? 0) - (place.get(b) ?? 0)));
  return rows.map((r) => (loose(r) ? /** @type {Row} */ (sorted.shift()) : r));
}

/** Signs with the same answer stand in one line, as in the note. Only the clerk's own lines that nobody has touched. @param {Row[]} rows */
function oneAlarm(rows) {
  const loose = rows.filter((r) => r.by === "clerk" && !r.touched).map((row) => ({ row, line: look(row.text).line })).filter(({ line }) => line?.type === "urgent");
  if (loose.length < 2 || new Set(loose.map(({ line }) => JSON.stringify(line.then))).size > 1) return rows;
  const signs = [...new Set(loose.flatMap(({ line }) => line.text.replace(/:.*$/, "").split(/, | or /).map((/** @type {string} */ sign) => sign.toLowerCase())))];
  const text = proper(`${joined(signs)}:${loose[0].line.text.replace(/^[^:]*:/, "")}`);
  if (!look(text).line) return rows;
  const from = [...new Set(loose.map(({ row }) => row.from).filter(Boolean))].join(" ... ");
  return rows.filter((r) => !loose.slice(1).some(({ row }) => row === r)).map((r) => (r === loose[0].row ? { ...r, text, from } : r));
}

/** Words of the note that no line says yet, or not all of it. @param {Draft} draft */
export const notYet = (draft) => leftOver(draft, draft.rows.map((r) => ({ from: r.from, line: look(r.text).line })));

// ---- the sheet ----

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2027-04-08" as the paper says it. */
export const day = (/** @type {string} */ iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

/** The one sentence at the top of a sheet. @param {Head} head */
export const headText = (head) => `Going home. Sheet ${head.id.trim()} from ${[head.from, head.unit].map((s) => s.trim()).filter(Boolean).join(", ")}. Printed ${day(head.printed)}. Good until ${day(head.until)}.`;

/** What is wrong with the head, or null. @param {Head} head */
export function headTrouble(head) {
  if (!head.from.trim()) return "Say who the sheet is from.";
  if (!head.id.trim()) return "The sheet needs a number.";
  if (![head.printed, head.until].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))) return "The sheet needs both dates.";
  if (head.until < head.printed) return "The sheet would be out of date before it is printed.";
  return parseHead(headText(head)) ? null : "Use plain letters, digits and dashes in the head of the sheet.";
}

/**
 * The network and its sheet for the lines that parse. `numbers` says which printed number each row has.
 * With no line yet there is a sheet to look at and no network. The head must be in order (see headTrouble).
 * @param {Draft} draft @param {{ ticked?: boolean }} [only] ticked: leave out what nobody has ticked
 */
export function setSheet(draft, { ticked = false } = {}) {
  const good = draft.rows.filter((r) => look(r.text).line && (r.ticked || !ticked));
  const numbers = new Map(good.map((r, i) => [r.key, i + 1]));
  if (!good.length) return { name: "take_home_sheet", network: null, sheet: { ...parseHead(headText(draft.head)), partner: null, lines: [] }, numbers };
  const { name, network } = buildNetwork({ kind: "take-home", head: headText(draft.head), lines: good.map((r, i) => `${i + 1}. ${r.text}`), ward: null });
  return { name, network, sheet: readSheet(network), numbers };
}

/**
 * May this draft be pressed? The reasons are for the person, in the order they can be dealt with.
 * @param {Draft} draft
 * @returns {{ ok: boolean, why: "empty" | "broken" | "unticked" | "head" | null, keys: number[], say: string }}
 */
export function ready(draft) {
  if (!draft.rows.length) return { ok: false, why: "empty", keys: [], say: "There are no lines yet." };
  const broken = draft.rows.filter((r) => !look(r.text).line).map((r) => r.key);
  if (broken.length) return { ok: false, why: "broken", keys: broken, say: broken.length === 1 ? "One line does not fit a pattern. Mend it or remove it." : `${broken.length} lines do not fit a pattern. Mend them or remove them.` };
  const open = draft.rows.filter((r) => !r.ticked).map((r) => r.key);
  if (open.length) return { ok: false, why: "unticked", keys: open, say: open.length === 1 ? "One line still needs your tick." : `${open.length} lines still need your tick.` };
  const trouble = headTrouble(draft.head);
  return trouble ? { ok: false, why: "head", keys: [], say: trouble } : { ok: true, why: null, keys: [], say: "Every line is ticked." };
}
