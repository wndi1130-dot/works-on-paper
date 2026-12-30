// The tables and drawings of the manual. Each is made from a file of measurements or from the real modules, never from a number typed here.
import { drawCode } from "../ink/code.js";
import { hex } from "../ink/seal.js";
import { el, svg } from "../ui/dom.js";

export const number = (/** @type {number} */ n) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const seconds = (/** @type {number} */ ms) => (ms / 1000).toFixed(2);
const share = (/** @type {number} */ part, /** @type {number} */ all) => `${number(Math.round((part / all) * 100))}%`;

/** What stands where a measurement would be when there is none. @param {string} what */
export const notYet = (what) => el("p", { class: "aside" }, `${what} has not been measured yet.`);

/** @param {(string | Node)[]} head @param {(string | Node)[][]} rows @param {{ caption?: string, words?: number }} [options] words: how many columns from the left hold words */
export function table(head, rows, { caption = "", words = 1 } = {}) {
  const cell = (/** @type {string} */ tag, /** @type {string | Node} */ value, /** @type {number} */ i, extra = {}) => el(tag, { class: i < words ? null : "figure", ...extra }, value);
  return el("table", {}, caption && el("caption", {}, caption),
    el("thead", {}, el("tr", {}, ...head.map((h, i) => cell("th", h, i, { scope: "col" })))),
    el("tbody", {}, ...rows.map((row) => el("tr", {}, ...row.map((value, i) => (i ? cell("td", value, i) : cell("th", value, 0, { scope: "row" })))))));
}

/** @param {{ rows: number, ink: number, seal: number, stream: number }} sizes */
export function bars({ rows, ink, seal, stream }) {
  const front = ink - seal - stream;
  /** @type {[string, number, string][]} */
  const parts = [["front", front, "start"], ["key", 32, "key"], ["sign", seal - 32, "signature"], ["stream", stream, "the network"]];
  const bar = (/** @type {number} */ of, /** @type {number} */ whole, /** @type {string} */ kind, /** @type {string} */ say = "") => {
    const piece = el("span", { class: `piece ${kind}` }, say);
    piece.style.setProperty("--share", String(of / whole));
    return piece;
  };
  return [
    el("p", {}, el("b", {}, `${number(rows)} bytes`), " as text"),
    el("div", { class: "bar", "aria-hidden": "true" }, bar(rows, rows, "text")),
    el("p", {}, el("b", {}, `${number(ink)} bytes`), ` in the square, ${share(ink, rows)} of it`),
    el("div", { class: "bar", "aria-hidden": "true" }, bar(ink, rows, "ink")),
    el("p", {}, "The same bar, made longer to see its parts"),
    el("div", { class: "bar parts", "aria-hidden": "true" }, ...parts.map(([kind, n]) => bar(n, ink, kind))),
    el("ul", { class: "key", role: "list" }, ...parts.map(([kind, n, say]) => el("li", {}, el("span", { class: `chip ${kind}`, "aria-hidden": "true" }), `${say} ${number(n)}`))),
  ];
}

/** The bytes one after another, as they are. @param {Uint8Array} bytes @param {{ ink: number, seal: number, stream: number }} sizes */
export function frame(bytes, { ink, seal, stream }) {
  const front = ink - seal - stream;
  const some = (/** @type {number} */ from, /** @type {number} */ to) => {
    const text = hex(bytes.subarray(from, Math.min(to, from + 4))).replace(/(..)(?=.)/g, "$1 ");
    return el("code", {}, to - from > 4 ? `${text} \u2026` : text);
  };
  /** @type {[number, number, string][]} */
  const rows = [[0, 1, "Kind of code, and that it is signed"], [1, front, "Length of the text"], [front, front + 32, "Public key"], [front + 32, front + seal, "Signature over the text"], [front + seal, ink, "The network, coded"]];
  return table(["", "Bytes", "They begin"], rows.map(([from, to, what]) => [what, number(to - from), some(from, to)]), { caption: "The bytes in order" });
}

/** @param {import("../ink/code.js").Code} code */
export function square(code) {
  const { size, path } = drawCode(code, { quiet: 0 });
  return svg("svg", { viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": `The square, ${size} dots on each side` }, svg("path", { d: path }));
}

/** Where the bytes of a sheet go. @param {any} ink bench/ink/results.json @param {string} name */
export function parts(ink, name) {
  const by = ink?.samples?.find((/** @type {any} */ s) => s.name === name)?.streamBytesByPart?.primed;
  if (!by) return notYet("Where the bytes go");
  const names = /** @type {Record<string, string>} */ ({ lines: "The printed lines", instructions: "Standing instructions", wiring: "Agents and their tools", rest: "Everything else" });
  return table(["", "As text", "In the square"], Object.entries(names).filter(([key]) => by[key]).map(([key, say]) => [say, number(by[key].text), number(by[key].stream)]), { caption: "Bytes, by what they say" });
}

/** @param {any} ink bench/ink/results.json */
export function networks(ink) {
  const n = ink?.networks;
  if (!n) return [notYet("This")];
  const whole = n.fitOneCode ?? n.inOneCode;
  const ms = ink.milliseconds;
  return [
    el("p", {}, `We pressed ${number(n.count)} networks that other people publish, and unpacked them again. ${n.failures ? `${number(n.failures)} did not come back the same.` : "Every one came back the same, byte for byte."} `, typeof whole === "number" ? `${number(whole)} of them fit in one square. The other ${number(n.count - whole)} are too large and stay off paper.` : ""),
    table(["", "Text", "Brotli", "Ours"], [
      ["Half of them are smaller than, in bytes", number(n.medianBytes.rows), number(n.medianBytes.brotli), number(n.medianBytes.ink)],
      ...n.fit.map((/** @type {any} */ f) => [`Fit in ${number(f.bytes)} bytes`, "", number(f.brotli), number(f.ink)]),
    ], { caption: `${number(n.count)} public networks, unsigned. Brotli is the best general compressor in browsers` }),
    ms ? el("p", { class: "aside" }, `On one computer, pressing took ${seconds(ms.press)} seconds and unpacking ${seconds(ms.unpack)}, after ${seconds(ms.warm)} to get ready.`) : "",
  ];
}

/** @param {any} scan bench/scan/results.json */
export function readings(scan) {
  const test = scan?.level_choice;
  if (!test?.table) return [notYet("This")];
  const level = test.winner;
  const row = (/** @type {any} */ r) => [r.name.charAt(0).toUpperCase() + r.name.slice(1), `${r.ours[level]} of ${r.of}`, `${r.once[level]} of ${r.of}`];
  const half = Math.ceil(test.table.length / 2);
  const part = (/** @type {any[]} */ rows) => table(["", "Ours", "One pass"], rows.map(row));
  return [
    el("p", {}, `Pictures of our two sheets, spoiled in ${number(test.table.length)} ways, ${number(test.table[0].of)} of each. Our reader flattens the page, evens the light and tries again. It read ${number(test.total.ours[level])} of ${number(test.total.of)}. The library it is built on, given each picture once, read ${number(test.total.once[level])}.`),
    el("div", { class: "pair" }, part(test.table.slice(0, half)), part(test.table.slice(half))),
    el("p", { class: "aside" }, `Every picture is ${test.frame}.`),
  ];
}

const COUNT = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"];
const list = (/** @type {string[]} */ all) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}` : all[0]);
/** Sets that were asked twice over: what code alone would have said, and what the screen said. @param {any[] | undefined} sets @param {string} caption @param {string[]} head @param {(r: any) => number[]} cells @param {(sets: any[]) => string[]} words */
function both(sets, caption, head, cells, words) {
  if (!sets?.length) return [];
  const rows = sets.flatMap(({ alone, together }, i) => [["code alone", alone], ["with the model", together]].map(([say, r]) => [`${sets.length > 1 ? `${COUNT[i]} set, ${say}` : `${String(say)[0].toUpperCase()}${String(say).slice(1)}`}`, ...cells(r).map(number)]));
  return [...words(sets).map((text) => el("p", {}, text)), table(head, rows, { caption })];
}

/** @param {any} qa bench/qa/rounds.json: sets of questions that nobody had seen, each asked once */
export function questions(qa) {
  const rounds = qa?.rounds ?? [], last = rounds.at(-1);
  if (!last) return [notYet("This")];
  const name = new Intl.DisplayNames(["en"], { type: "language" });
  const head = ["", "Right", "Right verdict", "False alarm", "Missed"];
  const row = (/** @type {string} */ say, /** @type {any} */ r) => [say, `${number(r.right)} of ${number(r.asked)}`, `${number(r.rightVerdict)} of ${number(r.withVerdict)}`, number(r.falseAlarm), number(r.saidNotOver)];
  const sum = (/** @type {string} */ what) => number(rounds.reduce((/** @type {number} */ all, /** @type {any} */ r) => all + r.all[what], 0)), [half, most] = last.all.verdictMs;
  return [
    el("p", {}, "Questions we had worked with would make any score look good. So one language model wrote new ones, two others answered them blind, and each set was put to the reader once. Only then did we look, and change a rule. The next score needed new questions."),
    table(head, rounds.map((/** @type {any} */ r, /** @type {number} */ i) => row(`${COUNT[i]} set`, r.all)), { caption: `Questions put once to ${qa.model}` }),
    el("p", {}, "Right means that it points at a line that answers and, where an amount was given, that the verdict is right. Missed is the one that could hurt somebody: a limit was passed, and the screen said that it was not. A verdict that is not right and in neither of the last columns was a question back, or \u201CI am not sure\u201D."),
    ...(rounds.length > 5 ? [el("p", {}, "From the fifth set on, code stops at every word that it does not know, so more questions stay open. From the sixth on, the model may read such a word once more and say that it is harmless.")] : []),
    table(head, Object.entries(last.byLanguage).map(([lang, r]) => row(name.of(lang) ?? lang, r)), { caption: "The last set, by language" }),
    el("p", {}, `Where no line answers, someone to call must be shown: ${sum("noLineWithCall")} of ${sum("noLine")} times it was. Answers with words that a model wrote: ${sum("modelWords")}.`),
    ...both(qa.hard, "Hard sentences", ["", "Right", "Left open", "False alarm", "Missed"], (r) => [r.right, r.open, r.falseAlarm, r.saidNotOver], (sets) => [
      `Then ${list(sets.map((s) => number(s.alone.asked)))} sentences made to trip it up, each set asked once as well: whole days told with other numbers in between, half of it, the neighbor’s amount, a number put right. Code compares. The model may object to a count and, since the fourth set, clear a word that code did not know. That is what the model is worth:`]),
    ...both(qa.small, "Small numbers that leave something out, and small numbers that do not", ["", "Caught", "Missed", "Answered", "Not answered"], (r) => [r.caught, r.missed, r.answered, r.open + r.falseAlarm], (sets) => [
      `A number can be small and still say nothing: \u201CI had a liter, the rest I couldn’t tell you.\u201D ${list(sets.map((s) => number(s.alone.gaps)))} new messages have such a number, and the screen must not call them \u201Cnot over\u201D. In ${list(sets.map((s) => number(s.alone.whole)))} others the number is all there is, and they deserve an answer.`,
      ...(sets.length > 1 ? ["After the first of these sets the model got one more question, just before the screen says \u201Cnot over\u201D: does a piece of what was typed speak against this number? The second set shows what that is worth."] : [])]),
    el("p", {}, `The scores are from ${qa.model}. This site now runs DeepSeek V4.1 Flash. We put the last 240 questions and the last 216 hard sentences to it again, and it never called a passed limit \u201Cnot over\u201D. That is a check and not a score: the questions were no longer new, and DeepSeek had written them.`),
    el("p", { class: "aside" }, `Half of the last verdicts came within ${seconds(half)} seconds, nine in ten within ${seconds(most)}, with four questions at a time. No real person wrote these questions.`),
  ];
}
