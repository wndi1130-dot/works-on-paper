// A sentence of a sheet in its parts: what is bold, what stays on one row, what goes to the next row as a whole.
// paper.js makes the page from them and layout.js counts the rows from them, so the two cannot disagree.

/** @typedef {{ text: string, bold?: boolean, whole?: boolean, act?: boolean }} Part */

const SHORT = 24; // letters: a name shorter than this stays on one row

/** What a line has in bold: a name with its strength, someone to call, a number. @param {any} line @returns {string} */
const boldIn = (line) => (line.type === "med" ? `${line.name} ${line.strength}` : line.type === "call" ? line.tel : line.then?.who ?? "");

const filled = (/** @type {Part[]} */ parts) => parts.filter((p) => p.text);

/** The text with one part of it in bold, if it is there. @param {string} text @param {string} part @returns {Part[]} */
export function around(text, part) {
  const at = part ? text.indexOf(part) : -1;
  return at < 0 ? [{ text }] : filled([{ text: text.slice(0, at) }, { text: part, bold: true, whole: part.length < SHORT }, { text: text.slice(at + part.length) }]);
}

/** Where the words after the colon begin, and the blank between them. A text without a colon has all its words before it. @param {string} text */
function atColon(text) {
  const colon = text.search(/: |：/) + 1 || text.length;
  const next = text[colon] === " " ? colon + 1 : colon; // the space stays outside, so the text is the sentence and nothing more
  return { before: text.slice(0, colon), joint: text.slice(colon, next), after: text.slice(next) };
}

/** A medicine has its name and what it is for in one row, how to take it in the next. @param {any} line @param {string} text */
export function medicineParts(line, text) {
  const { before, joint, after } = atColon(text);
  return { name: around(before, boldIn(line)), joint, take: /** @type {Part[]} */ (after ? [{ text: after }] : []) };
}

/** Any other line. @param {any} line @param {string} text @returns {Part[]} */
export function partsOf(line, text) {
  const { before, joint, after } = atColon(text);
  if (line.type === "stop") return [{ text, bold: true }];
  if (line.type === "call") return around(text, boldIn(line));
  if (line.type === "limit" || line.type === "urgent") return after ? [{ text: before + joint }, { text: after, bold: true, act: true }] : around(text, boldIn(line));
  return after ? [{ text: before, bold: true }, { text: joint + after }] : [{ text }];
}
