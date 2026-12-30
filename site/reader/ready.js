// Gets the rules ready for the first question, while nobody needs the page.
//
// Hearing has many hundred patterns, and a browser compiles a pattern when it is first used. On an old
// computer the first question waits a second or two for that, and one call of hear() cannot be cut in
// pieces: a pattern that was broken off half way remembers its place and would start there the next time.
//
// So the patterns are compiled one by one, from the outside. A worker answers a few questions that are
// nobody's and says which patterns that took. The page makes a pattern of the same text and flags and
// tries it on one letter. V8, JavaScriptCore and SpiderMonkey keep one compiled form for all patterns
// with the same text and flags, so the one inside hear() is then ready too. Where an engine does not,
// nothing is lost but the time, and the first question is as slow as it was.
//
// This file is both sides: the page imports it, and the worker is started from it.
import { hear, plain } from "../sheet/hear.js";
import { checkSaid, countedWords, limitAsked, measured } from "../sheet/check.js";
import { answerAlone, answerLocally, hearSheet } from "./local.js";
import { moreSaid } from "./look.js";
import { alcoholIn, changedIn, dangerIn, isHello, strangerIn } from "./silent.js";

/** @typedef {import("../sheet/sheet.js").Sheet} Sheet */
/** @typedef {{ text: string, wide: boolean, whole: boolean }} Question wide: it has letters outside Latin-1. An engine compiles a pattern once for such text and once for the other. whole: the page answers it too */
/** @typedef {[source: string, flags: string]} Pattern */
/** @typedef {{ act: () => void, alone: boolean }} Step alone: it may take long, so nothing stands before it in its piece */
/** @typedef {{ patterns?: Pattern[], heard?: Question, wide: boolean }} Note what the worker says: some more patterns, or that these were all for one question */

const PIECE = 16;   // ms. The last pattern of a piece may be a long one, so a piece is planned well under the 50 that a person would notice
const REST = 30;    // ms between two pieces in a browser that does not say when it has nothing to do (Safari)
const AT_LAST = 1000; // ms after which a browser that always has something to do is asked for one piece all the same
const LONG = 1500;  // letters of a pattern that may take a whole piece
const REMIND = 4;   // pieces between two times that the texts are looked up again
const HANDS_OFF = 250; // ms without a key, a finger or a wheel before the next piece
const HANDS = ["pointerdown", "pointermove", "keydown", "input", "wheel", "touchmove", "scroll"];

/** What people ask about each thing a sheet measures, in one-byte letters and in others. */
const ABOUT = /** @type {Record<string, [string, string]>} */ ({
  weight: ["Dad is up 3 lb since yesterday", "아버지 몸무게가 어제보다 1.5 kg 늘었어요"],
  drinks: ["She had 1.2 liters today and her ankles look fine. Is that too much?", "오늘 물을 1.2리터 마셨고 발목은 괜찮아요. 너무 많나요?"],
  "power-out": ["The power went out at 2 pm and the fridge stayed closed. Is the food still good?", "오후 2시에 정전됐고 냉장고는 계속 닫아 뒀어요. 음식 먹어도 되나요?"],
  "insulin-warm": ["Her insulin was out of the fridge for 10 days", "인슐린을 냉장고 밖에 10일 뒀어요"],
});
/** The page answers this one itself, to have used the code around the patterns too. That is one call and cannot be cut, and the longer the text the longer it takes. */
const SHORT = "1.2 liters today", SHORT_WIDE = "오늘 1.2리터";
/** @type {[string, string]} */ const PILLS = ["Can he take Advil with the pills tonight?", "오늘 밤 약이랑 애드빌 같이 먹어도 돼요?"];

/** The questions for a sheet, those in the letters of this language first. Pure. @param {Sheet} sheet @param {string} lang @returns {Question[]} */
export function questionsFor(sheet, lang) {
  const about = measured(sheet).flatMap((what) => (ABOUT[what] ? [ABOUT[what]] : []));
  if (sheet.lines.some((line) => line.type === "med")) about.push(PILLS);
  const wideFirst = !["en", "es"].includes(lang), side = (/** @type {boolean} */ wide) => [{ text: wide ? SHORT_WIDE : SHORT, wide, whole: true }, ...about.map((pair) => ({ text: pair[wide ? 1 : 0], wide, whole: false }))];
  return [...side(wideFirst), ...side(!wideFirst)];
}

/**
 * Every pattern that some work uses, once each and in order.
 * It puts another exec in the place of RegExp's own while the work runs. An engine is slower with patterns ever after, so this is
 * done in a worker, which is closed when it is through, and never in the page.
 * @param {() => void} work @param {(pattern: Pattern) => void} found
 */
export function patternsIn(work, found) {
  const { exec } = RegExp.prototype, seen = new Set();
  RegExp.prototype.exec = function (/** @type {string} */ text) {
    const { source, flags } = this, key = `${flags}/${source}`;
    if (!seen.has(key)) { seen.add(key); found([source, flags]); }
    return Reflect.apply(exec, this, [text]);
  };
  try { work(); } finally { RegExp.prototype.exec = exec; }
}

// ---- in the page ----------------------------------------------------------------------------------

/** What is compiled already, so that nothing is done twice. @type {Set<string>} */
const compiled = new Set();
/** The work for each kind of sheet, by what it measures. @type {Map<string, Promise<void>>} */
const known = new Map();
/** @type {Promise<void>} */ let last = Promise.resolve();
/** The worker that is reading, if there is one. @type {{ stop: () => void } | null} */ let reading = null;
let asked = 0; // how many questions are open
/** @type {(() => void)[]} */ const waiting = [];
let touched = -Infinity;

/** The next moment in which nothing else goes on, and how long it may last. @returns {Promise<number>} ms */
const idle = () => new Promise((go) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback((moment) => go(Math.min(PIECE, moment.timeRemaining())), { timeout: AT_LAST });
  else setTimeout(() => go(PIECE), REST);
});

/** Wait for a moment that is nobody's: no open question, no hand on the page. @returns {Promise<number>} */
async function turn() {
  for (;;) {
    const ms = await idle();
    if (asked) await new Promise((go) => { waiting.push(/** @type {() => void} */ (go)); });
    else if (performance.now() - touched >= HANDS_OFF) return ms;
  }
}

/** The page's own pattern for each text, from the moment the text is there until all is done. Then it and the one in hear() have one form, whatever is collected in between. @type {Map<string, RegExp>} */
const own = new Map();
/** @param {Pattern} pattern */
const ours = ([source, flags]) => {
  const key = `${flags}/${source}`, there = own.get(key) ?? new RegExp(source, flags);
  own.set(key, there);
  return there;
};
/** V8 forgets a text after two collections that nobody made a pattern of it, and compiling brings collections on. A pattern that stands inside a function is made when the function first runs, so the text has to be remembered until then. */
function remind() { for (const { source, flags } of own.values()) new RegExp(source, flags); }

/** An answer in its parts, the inner ones first. hear() and the functions remember or have been used, so each step is only what those before it left over, and none is long.
 * @param {string} text @param {Sheet} sheet @returns {(() => unknown)[]} */
function answerSteps(text, sheet) {
  const now = new Date(), said = [text], what = measured(sheet).includes("drinks") ? "drinks" : measured(sheet)[0];
  return [
    () => plain(text), () => hear(text), () => limitAsked(sheet, said, now), () => dangerIn(text, sheet),
    ...(what ? [() => checkSaid(sheet, what, { said, now }), () => countedWords(sheet, what, { said, now })] : []),
    () => hearSheet(text, sheet, { now }), () => isHello(text), () => strangerIn(text, sheet), () => alcoholIn(text), () => changedIn(text, sheet), () => answerLocally(text, sheet, { now }),
    () => { const verdict = hearSheet(text, sheet, { now })?.answer.verdict; if (verdict) moreSaid(said, verdict, () => null); }, () => answerAlone(text, sheet, { now }),
  ];
}

/** What there is to do with one pattern, and nothing when that was done before. Twice, because V8 makes the quick form at the second use, and both ways, because JavaScriptCore has one form that finds and one that also tells where.
 * @param {Pattern} one @param {boolean} wide @returns {Step[]} */
function stepsOf(one, wide) {
  const key = `${wide}${one[1]}/${one[0]}`;
  if (compiled.has(key)) return [];
  compiled.add(key);
  const pattern = ours(one), text = wide ? "\uac00" : "a", use = () => { pattern.lastIndex = 0; pattern.test(text); pattern.lastIndex = 0; pattern.exec(text); };
  return [{ act: use, alone: one[0].length > LONG }, { act: use, alone: false }];
}

/** Let a worker find out what the questions need. @param {Sheet} sheet @param {Question[]} questions @param {(note: Note | null) => void} tell null: there will be no more */
function read(sheet, questions, tell) {
  const worker = new Worker(new URL("ready.js", import.meta.url), { type: "module", name: "rules" });
  const stop = () => { if (reading !== mine) return; reading = null; worker.terminate(); tell(null); }, mine = { stop };
  reading = mine;
  worker.onmessage = ({ data }) => { if (reading === mine) { if (data) tell(data); else stop(); } };
  worker.onerror = (event) => { event.preventDefault?.(); stop(); }; // then the first question is as slow as it was, and nobody has to know
  try { worker.postMessage({ sheet, questions }); } catch (error) { stop(); throw error; }
}

/** @param {Sheet} sheet @param {string} lang */
async function work(sheet, lang) {
  const questions = questionsFor(sheet, lang);
  // A browser that can open the page has such a worker. Where there is none, there is only the whole call.
  if (typeof Worker !== "function") { for (const { text, whole } of questions) if (whole) { await turn(); hear(text); } return; }
  const hands = () => { touched = performance.now(); }, how = { capture: true, passive: true }, onPage = typeof document === "object";
  /** @type {Step[]} */ const todo = [];
  let more = true, news = () => {}, pieces = 0;
  if (onPage) for (const kind of HANDS) addEventListener(kind, hands, how);
  try {
    await turn();
    read(sheet, questions, (note) => {
      if (!note) more = false;
      else if (note.patterns) for (const one of note.patterns) todo.push(...stepsOf(one, note.wide));
      // All its patterns are there. What is left is the code around them, which a browser also reads at its first use.
      else if (note.heard?.whole) for (const act of answerSteps(note.heard.text, sheet)) todo.push({ act, alone: true });
      news();
    });
    while (more || todo.length) {
      if (!todo.length) { await new Promise((go) => { news = /** @type {() => void} */ (go); }); continue; }
      const end = await turn() + performance.now();
      if (pieces++ % REMIND === 0 || todo[0].alone) remind();
      do /** @type {Step} */ (todo.shift()).act(); while (todo.length && !todo[0].alone && performance.now() < end);
    }
  } finally { own.clear(); if (onPage) for (const kind of HANDS) removeEventListener(kind, hands, how); }
}

/**
 * Use the rules once while nothing else goes on. Nothing is shown and nothing is said, and a sheet that measures the same things is not done again.
 * @param {Sheet} sheet @param {string} [lang] of the page: questions in its letters come first
 * @returns {Promise<void>} when it is through, or as far as it will get
 */
export function warmRules(sheet, lang = "en") {
  const kind = measured(sheet).join();
  const there = known.get(kind);
  if (there) return there;
  last = last.then(() => work(sheet, lang)).catch(() => {});
  known.set(kind, last);
  return last;
}

/** Somebody asks: nothing more is done until the answer is there, and the worker does not take the processor from it. @returns {() => void} the answer is there */
export function hold() {
  asked++;
  reading?.stop();
  let open = true;
  return () => {
    if (!open) return;
    open = false;
    if (!--asked) for (const go of waiting.splice(0)) go();
  };
}

// ---- in the worker --------------------------------------------------------------------------------

const AT_ONCE = 40; // patterns in one message, so that the page can begin before the last question is through
if (typeof document === "undefined" && typeof postMessage === "function") addEventListener("message", (/** @type {MessageEvent<{ sheet: Sheet, questions: Question[] }>} */ { data: { sheet, questions } }) => {
  const send = /** @type {(note: Note | null) => void} */ (/** @type {unknown} */ (postMessage));
  /** @type {Set<string>} */ const sent = new Set();
  for (const question of questions) {
    const { text, wide } = question;
    /** @type {Pattern[]} */ let some = [];
    const flush = () => { if (some.length) send({ patterns: some, wide }); some = []; };
    patternsIn(() => answerAlone(text, sheet), (one) => {
      const key = `${wide}${one[1]}/${one[0]}`;
      if (sent.has(key)) return;
      sent.add(key);
      if (some.push(one) >= AT_ONCE) flush();
    });
    flush();
    send({ heard: question, wide });
  }
  send(null);
}, { once: true });
