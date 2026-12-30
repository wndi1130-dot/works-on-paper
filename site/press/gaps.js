// What is still open before a sheet can be printed. All of it is found by code. What a family would ask is in family.js.
import { dialable } from "../sheet/check.js";
import { look } from "./draft.js";
import { findWords, unsureRows } from "./words.js";

/** @typedef {{ say: string, from: string }} Gap from: words of the note it is about, or "" */

/**
 * @param {any} sheet the lines so far, parsed, or null when there are none
 * @param {{ note: string, rows: import("./draft.js").Row[] }} draft
 * @param {{ words: string, some: boolean }[]} [open] the words of the note that no line says yet: notYet() in draft.js
 * @returns {Gap[]}
 */
export function findGaps(sheet, { note, rows }, open = []) {
  /** @type {Gap[]} */
  const gaps = [];
  const put = (/** @type {string} */ say, from = "") => gaps.push({ say, from });
  for (const { from, to, text } of unsureRows(note)) {
    // Answered by a line on the very words in doubt, or by a person's own line about that medicine. A line on other words of the row, such as "w/ food", answers nothing.
    const marks = [...note.slice(from, to).matchAll(/\?/g)].map((m) => from + m.index);
    const answered = rows.some((row) => (findWords(note, row.from) ?? []).some((place) => marks.some((at) => at >= place.from && at < place.to))
      || (row.by === "hand" && text.toLowerCase().includes(look(row.text).line?.name?.toLowerCase() ?? "\0")));
    if (!answered) put("The note has a question mark here. Ask whoever wrote it before it goes on paper.", text);
  }
  for (const { words, some } of open) put(some ? "The lines say only some of this." : "No line says this yet.", words);
  if (!sheet) return gaps;
  /** @type {any[]} */
  const lines = sheet.lines;
  const reached = new Set(dialable(sheet).map((d) => d.n));
  const stranded = lines.filter((l) => l.then?.do?.includes("call") && l.then.who !== "911" && !reached.has(l.n));
  if (stranded.length) put(`${numbered(stranded)} to call ${stranded[0].then.who}, and no line has that number.`);
  else if (!lines.some((l) => l.type === "call")) put("There is no number to call with a question.");
  if (!lines.some((l) => l.type === "visit")) put("There is no return visit with a day and a place.");
  if (!lines.some((l) => l.type === "urgent")) put("No line says when to call 911.");
  if (lines.some((l) => l.type === "do" && l.id === "weigh-morning") && !lines.some((l) => l.type === "limit" && l.what === "weight")) put("It says to weigh every morning, but not when a change matters.");
  return gaps;
}

/** @param {any[]} lines */
const numbered = (lines) => (lines.length === 1 ? `Line ${lines[0].n} says` : `Lines ${lines.map((l) => l.n).join(", ").replace(/, (\d+)$/, " and $1")} say`);
