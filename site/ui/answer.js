// An answer on the screen: the verdict of the code, the line that decided, the call, and last and smallest the helper's own words.
import { sayGiven, sayVerdict } from "../reader/steps.js";
import { dialable } from "../sheet/check.js";
import { say, sayHead } from "../sheet/lines.js";
import { ui } from "../sheet/words.js";
import { el, htmlLang } from "./dom.js";
import { canSpeak } from "./speak.js";
import { t } from "./words.js";

/** @typedef {{ n: number, who: string, tel: string }} Call */
/** @typedef {import("../reader/local.js").Answer} Answer */

/** An answer with nothing in it. @type {Answer} */
export const NOTHING = { by: "code", model: "none", verdict: null, counted: null, lines: [], about: null, words: null, cut: false, none: false, need: null, doses: null, partner: [], unasked: null, asOf: null, trouble: null, same: [], steps: [] };

const lineOf = (/** @type {any} */ sheet, /** @type {number} */ n) => sheet?.lines.find((/** @type {any} */ l) => l.n === n) || null;

/** A line in the reader's language; as printed when it has no fixed sentence. @param {any} line @param {string} lang */
export const sayLine = (line, lang) => say(line, lang)?.text ?? line.text;

/** Keep a number with its unit and a telephone number in one piece: "1 pill" must not end a row with the 1. No character that shows is changed. Pure. @param {string} text */
export const glue = (text) => text.replace(/(\d) (?=\p{L})/gu, "$1\u00a0").replace(/(?<=[\p{L}\d])-(?=[\p{L}\d])/gu, "-\u2060");

/** Why a line could not be compared for sure. Null for a line that has no time span. @param {any} sheet @param {number} n @param {string} lang */
function doubt(sheet, n, lang) {
  const span = lineOf(sheet, n)?.span;
  return span ? ui("unsure", lang, { n, span }) : null;
}

/**
 * What the code found, as sentences. The first is the verdict, the rest belong to it. Pure.
 * @param {Answer} answer @param {any} sheet @param {string} lang @returns {string[]}
 */
export function verdictWords({ verdict, counted, need, doses, none, about, hello, head, silent, foreign }, sheet, lang) {
  // What was compared is always said: whoever typed "1.5" and was heard as "15" can see it here.
  // Under a limit is never the same as well: the sheet always says who to call.
  if (verdict) return [sayVerdict(verdict, lang), ...(verdict.because ? [ui("because", lang, { quote: verdict.because })] : []), ...(Number.isFinite(verdict.given?.amount) ? [t("compared", lang, { given: sayGiven(verdict.given, lang) })] : []), ...(counted ? [t("onlyNumber", lang)] : []), ...(verdict.over ? [] : [ui("ifWorse", lang)])];
  if (need) return [ui(need, lang)];
  if (doses?.lines.length) return [ui(doses.slot, lang), ui("pillsDue", lang)];
  if (doses) return [ui("noPills", lang), ...(doses.next?.lines.length ? [`${t("next", lang)}: ${ui(doses.next.slot, lang)}`] : [])];
  // "Is this sheet still good? Can he take Tylenol?" The first is at its top, the second nowhere on it.
  return none || (silent && about) ? [hello ? t("hello", lang) : foreign ? t("onlySix", lang) : head && sheet ? sayHead(sheet, lang).meta : notThere(about, lang), ...(head && sheet && about ? [notThere(about, lang)] : [])] : [];
}

/** What the person typed, with the marker over the words that were counted. What is not marked, nobody has read. @param {{ said: string, marks: [number, number][] }} counted @returns {(string | HTMLElement)[]} */
export const typedWords = ({ said, marks }) => [...marks.flatMap(([at, end], i) => [said.slice(marks[i - 1]?.[1] ?? 0, at), el("mark", {}, said.slice(at, end))]), said.slice(marks.at(-1)?.[1] ?? 0)];

/** That the sheet does not say it. What it does not say is quoted from the person's own words. @param {string | null} about @param {string} lang */
const notThere = (about, lang) => (about ? ui("nothingAbout", lang, { quote: about }) : ui("notOnSheet", lang));

/** Part of a question can be on the sheet and part of it not. Null when the title says it already. Pure. @param {Answer} answer @param {string} lang */
const missing = ({ about, none, silent, verdict, need, doses }, lang) => (about && (!(none || silent) || verdict || need || doses) ? notThere(about, lang) : null);

/** That the other site was not asked, and that the paper alone is speaking. Pure. @param {Answer} answer @param {string} lang */
const notAsked = ({ unasked }, lang) => (unasked ? t("notReached", lang, { site: unasked.site }) : null);

/** The lines an answer shows, the deciding one first, each once. The call itself is a button, so its line is not said twice. Pure. @param {Answer} answer @param {any} sheet @returns {number[]} */
export function answerLines(answer, sheet) {
  const { verdict } = answer;
  const all = [...new Set([...(verdict ? [verdict.line, ...verdict.unsure] : []), ...answer.lines])];
  // When a number or a time is missing, only the limits it is needed for matter. What is a danger or is forbidden matters all the same.
  if (answer.need && all.some((n) => lineOf(sheet, n)?.type === "limit")) return all.filter((n) => ["limit", "urgent", "stop"].includes(lineOf(sheet, n)?.type));
  const isCall = (/** @type {number} */ n) => lineOf(sheet, n)?.type === "call";
  // Alone, the line that says who to call is the answer. Beside other lines its button is enough.
  if (all.every(isCall)) return all;
  const buttons = answerCalls(answer, sheet).map((call) => call.tel), leads = (/** @type {number} */ n) => dialable(sheet).find((/** @type {Call} */ call) => call.n === n)?.tel ?? "";
  return all.filter((n) => n === verdict?.line || !(isCall(n) && buttons.includes(leads(n))));
}

/** The lines the highlighter goes over on the paper: the one that decided, or the ones that are the answer. A question back marks nothing, and nothing is marked beside what the sheet does not say. Pure. @param {Answer} answer @param {any} sheet @returns {number[]} */
export function answerMarks(answer, sheet) {
  if (answer.verdict) return [answer.verdict.line];
  return answer.need || answer.silent || (answer.none && !answer.doses?.lines.length) ? [] : answerLines(answer, sheet);
}

/** Whom this answer says to call: the verdict's line first, then any line that leads to a number. Pure. @param {Answer} answer @param {any} sheet @returns {Call[]} */
export function answerCalls(answer, sheet) {
  if (!sheet) return [];
  const all = /** @type {Call[]} */ (dialable(sheet));
  /** @type {Call[]} */ const out = [];
  for (const n of [answer.verdict?.call, ...answer.lines]) {
    const call = all.find((c) => c.n === n);
    if (call && !out.some((c) => c.tel === call.tel)) out.push(call);
  }
  return out.slice(0, 2);
}

/** What somebody reads there, to tell whether a second answer says anything else than the first. Pure. @param {Answer} answer @param {any} sheet @param {string} lang */
export const reads = (answer, sheet, lang) => JSON.stringify([verdictWords(answer, sheet, lang), answerLines(answer, sheet), answerCalls(answer, sheet).map((call) => call.tel), missing(answer, lang), answer.words, answer.asOf, answer.cut, answer.same, answer.partner, answer.unasked, answer.trouble]);

/** Everything of an answer worth reading aloud, in the order it is shown. Pure. @param {Answer} answer @param {any} sheet @param {string} lang @returns {string[]} */
export function answerAloud(answer, sheet, lang) {
  const { verdict } = answer;
  const lines = answerLines(answer, sheet).flatMap((n) => {
    const line = lineOf(sheet, n);
    return line ? [n !== verdict?.line && verdict?.unsure.includes(n) ? doubt(sheet, n, lang) : null, sayLine(line, lang)] : [];
  });
  const same = (answer.same || []).map(({ said, name }) => `${said}, ${name}`);
  return /** @type {string[]} */ ([...verdictWords(answer, sheet, lang), notAsked(answer, lang), ...lines, ...same, missing(answer, lang), answer.words].filter(Boolean));
}

/** The button that calls someone. A tap on it is the person's own decision, and the phone's dialer asks once more. @param {Call} call @param {string} lang @param {((call: Call) => void)} [onCall] */
export function callButton(call, lang, onCall) {
  const urgent = call.tel === call.who; // "Call 911": the name is the number
  return el("a", {
    class: urgent ? "button danger" : "button", href: `tel:${call.tel.replace(/[^\d+*#]/g, "")}`,
    on: { click: (/** @type {Event} */ event) => { if (onCall) { event.preventDefault(); onCall(call); } } },
  }, ui("callNow", lang, { who: call.who }), urgent ? null : el("span", { class: "tel" }, glue(call.tel)));
}

/**
 * One printed line, large, with the words on the paper under it.
 * @param {any} line @param {string} lang
 * @param {{ decided?: boolean, why?: string | null, onLine?: (n: number) => void }} [options] why: said before the line
 */
export function lineView(line, lang, { decided = false, why = null, onLine } = {}) {
  const said = sayLine(line, lang), same = said === line.text, words = el("span", {}, glue(said));
  const row = el("li", { class: decided ? "answer-line decided" : "answer-line", "data-line": line.n },
    el("span", { class: "n" }, el("span", { class: "sr" }, t("line", lang, { n: line.n })), el("span", { "aria-hidden": "true" }, String(line.n))),
    el("div", {},
      why && el("p", { class: "why" }, glue(why)),
      el("p", { class: "text", lang: same ? "en" : htmlLang(lang) }, onLine ? el("button", { type: "button" }, words) : words),
      same ? null : el("p", { class: "printed", lang: "en" }, el("span", { class: "sr", lang: htmlLang(lang) }, `${ui("asPrinted", lang)}: `), glue(line.text))));
  if (onLine) row.addEventListener("click", () => onLine(line.n)); // the whole row for a finger, the button in it for everyone else
  return row;
}

/** What the other site's own code answered, under that site's name. Its text is shown as it came. @param {{ site: string, result: any }} said */
export function partnerView({ site, result }) {
  const flat = result && typeof result === "object" ? Object.entries(result).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)) : [];
  const note = typeof result === "string" ? result : flat.find(([k]) => k === "note")?.[1];
  return el("div", { class: "answer-partner" }, el("h3", {}, site.replace(/^https?:\/\//, "")),
    note ? el("p", { dir: "auto" }, String(note)) : el("dl", {}, ...flat.flatMap(([k, v]) => [el("dt", {}, k.replace(/_/g, " ")), el("dd", { dir: "auto" }, String(v))])));
}

/**
 * @param {Answer} answer @param {any} sheet null for a plain agent @param {string} lang
 * @param {{ asked?: string, typed?: boolean, onCall?: (call: Call) => void, onListen?: (texts: string[]) => void, onLine?: (n: number) => void }} [hooks] asked: the question, for the top when there is no verdict to put there. typed: false when the question stands above the answer already, with its marks
 * @returns {HTMLElement}
 */
export function answerView(answer, sheet, lang, { asked = "", typed = true, onCall, onListen, onLine } = {}) {
  const { verdict } = answer;
  const [title, ...rest] = verdictWords(answer, sheet, lang), absent = missing(answer, lang);
  const lines = answerLines(answer, sheet).map((n) => lineOf(sheet, n)).filter(Boolean);
  // The line that decided stands alone above the call. Lines that only may matter come after it, each with its reason.
  const first = verdict ? lines.filter((line) => line.n === verdict.line) : lines;
  const later = lines.filter((line) => !first.includes(line));
  const calls = answerCalls(answer, sheet), partner = answer.partner?.length > 0 && el("div", { class: "answer-partners" }, ...answer.partner.map(partnerView));
  const aloud = answerAloud(answer, sheet, lang), call = calls.length > 0 && el("div", { class: "answer-calls" }, ...calls.map((one) => callButton(one, lang, onCall)));
  const list = (/** @type {any[]} */ some) => some.length > 0 && el("ol", { class: "answer-lines", role: "list" }, ...some.map((line) => lineView(line, lang, {
    decided: line.n === verdict?.line && verdict?.word !== "unsure",
    why: later.includes(line) && verdict?.unsure.includes(line.n) ? doubt(sheet, line.n, lang) : null, onLine,
  })));
  return el("div", { class: "answer", lang: htmlLang(lang) },
    title && el("div", {}, el("h2", { class: "answer-verdict", tabindex: "-1" }, title), ...rest.flatMap((text) => [
      el("p", { class: "answer-sum" }, text),
      typed && !!answer.counted?.marks.length && text === t("onlyNumber", lang) && el("p", { class: "answer-typed", dir: "auto" }, ...typedWords(answer.counted))])),
    !title && asked && el("h2", { class: "answer-asked", tabindex: "-1", dir: "auto" }, asked),
    // The visitor said yes to asking them, so what they say answers the question. It stays where it was while the helpers were still looking.
    !title && partner,
    answer.unasked && el("p", { class: "answer-about" }, notAsked(answer, lang)),
    // Where the sheet is silent, who to call is the answer, and the lines only stand beside it.
    answer.silent && call,
    list(first),
    // The line has the name on the pharmacy's label, the question the one on the box. An equals sign needs no translation.
    ...(answer.same || []).map(({ said, name }) => el("p", { class: "answer-same", dir: "auto" }, `${said} = ${name}`)),
    absent && el("p", { class: "answer-about" }, absent),
    !answer.silent && call,
    list(later),
    title && partner,
    answer.words && el("div", { class: "answer-words" }, el("h3", {}, ui("helperWords", lang)), el("p", { dir: "auto" }, answer.words)),
    answer.trouble && el("p", { class: "answer-trouble" }, t("noHelper", lang), " ", el("span", { lang: "en", dir: "auto" }, answer.trouble)),
    onListen && sheet && aloud.length > 0 && canSpeak(lang) && el("button", { type: "button", class: "text-button", on: { click: () => onListen(aloud) } }, ui("listen", lang)));
}
