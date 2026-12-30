// The reader page: opens a square, shows the sheet, takes questions. The pieces are in the files beside this one and in site/ui.
import { dialable, dosesAt } from "../sheet/check.js";
import { LANGS, ui } from "../sheet/words.js";
import { answerAloud, answerLines, answerMarks, answerView, callButton, lineView, NOTHING, partnerView, reads, sayLine } from "../ui/answer.js";
import { calm, el, htmlLang } from "../ui/dom.js";
import { canSpeak, onVoices, speak } from "../ui/speak.js";
import { sayDate, sayTime, t } from "../ui/words.js";
import { AgentView } from "./agent-view.js";
import { forget, isKept, keep, keepLanguage, keptLanguage, keptSheets } from "./kept.js";
import { drawPaperCode } from "./paper-code.js";
import { open } from "./opening.js";
import { SheetView } from "./sheet-view.js";
import { dayOf, firstLanguage, gate, inkIn, notesFor, troubleOf } from "./state.js";
import { troubleView } from "./trouble.js";

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const question = /** @type {HTMLTextAreaElement} */ ($("question"));
const file = /** @type {HTMLInputElement} */ ($("file"));
/** The papers a visitor can save. The page shows a small copy of each, a twentieth of the bytes. */
const SAMPLES = [
  { file: "take_home_sheet", name: "Going home", w: 408, h: 528 },
  { file: "storm_sheet", name: "Storm sheet", w: 408, h: 528 },
  { file: "little_oven_pizza", name: "Little Oven Pizza", w: 392, h: 560 },
];
const LETTERS_MS = 250; // longer than this nobody waits for a typeface
/** An answer with nothing in it yet. @type {import("../reader/local.js").Answer} */

document.body.dataset.runs = ""; // old.js looks for this: the phone can do all that follows

/**
 * Everything the page knows. It is gone when the page is closed.
 * @type {{ lang: string, opened: any, ink: string, photo: HTMLCanvasElement | null, view: any, trouble: string | null, anyway: boolean,
 *   session: any, asking: any, held: string, answer: any, asked: string, receipt: Node | null, said: string, line: number, speech: any, turn: number, picture: number, sender: any, from: HTMLElement | null, early: { view: HTMLElement, answer: any, says: string } | null }}
 */
const now = {
  lang: "en", opened: null, ink: "", photo: null, view: null, trouble: null, anyway: false,
  session: null, asking: null, held: "", answer: null, asked: "", receipt: null, said: "", line: 0, speech: null, turn: 0, picture: 0, sender: null, from: null, early: null,
};

const idle = (/** @type {() => void} */ work) => ("requestIdleCallback" in globalThis ? requestIdleCallback(work, { timeout: 1500 }) : setTimeout(work, 200));
const live = (/** @type {string} */ text) => { $("live").textContent = text; };
const behavior = () => /** @type {ScrollBehavior} */ (calm() ? "auto" : "smooth");

// ---- language ----

const known = LANGS.map((l) => l.id);
now.lang = known.includes(keptLanguage() || "") ? /** @type {string} */ (keptLanguage()) : firstLanguage(navigator.languages || [navigator.language], known);

/** Say everything on the page in the current language. */
function sayPage() {
  const { lang } = now;
  document.documentElement.lang = htmlLang(lang);
  document.querySelectorAll("[data-t]").forEach((node) => { node.textContent = t(/** @type {HTMLElement} */ (node).dataset.t || "", lang); });
  document.querySelectorAll("[data-ui]").forEach((node) => { node.textContent = ui(/** @type {HTMLElement} */ (node).dataset.ui || "", lang); });
  $("open-settings").textContent = t("settings", lang);
  $("languages").setAttribute("aria-label", ui("language", lang));
  $("languages").replaceChildren(el("div", {}, ...LANGS.map(({ id, name }) => el("button", { type: "button", lang: htmlLang(id), "aria-current": id === lang ? "true" : null, on: { click: () => setLanguage(id) } }, name))));
  $("samples").replaceChildren(...SAMPLES.map(sampleLink));
  drawKept();
}

/** One of our papers to save: the paper itself, small, and its name. Without the picture the name is still a link. @param {typeof SAMPLES[number]} sample */
function sampleLink({ file, name, w, h }) {
  const at = `../samples/${file}`;
  return el("li", {}, el("a", { href: `${at}.png`, download: `${file}.png`, "aria-label": t("saveIt", now.lang, { name }) },
    el("img", { src: `${at}.small.webp`, width: w, height: h, alt: "", loading: "lazy", decoding: "async", on: { error: (/** @type {Event} */ event) => /** @type {Element} */ (event.target).remove() } }), el("span", { lang: "en" }, name)));
}

/** @param {string} lang */
function setLanguage(lang) {
  if (lang === now.lang) return;
  now.lang = lang;
  if (now.session) now.session.lang = lang;
  keepLanguage(lang);
  hush();
  sayPage();
  // The answer on the screen is said again in the new language; the question need not be asked twice.
  const { answer, line } = now, waits = now.held && !$("rise").hidden;
  if (now.opened && !now.trouble) show({ keepAnswer: true });
  else if (now.trouble) showTrouble(now.trouble);
  if (answer) riseAnswer(answer, now.early?.view.querySelector(".working")); else if (line) riseLine(line); else if (waits) riseHeld(); // the helpers may still be looking
  settings.lang = "";
  /** @type {HTMLElement | null} */ (document.querySelector("#languages [aria-current]"))?.focus({ preventScroll: true });
}

// ---- opening ----

/**
 * Open what was scanned, pasted, kept or in the address.
 * @param {string} text @param {{ photo?: (opened: any) => Promise<HTMLCanvasElement | null>, slip?: string | null, focus?: boolean }} [with_] photo: lays the picture it came from flat, once it is known what it shows
 * @returns {Promise<boolean>} true when the sheet or the helper is now on the page
 */
async function openInk(text, { photo = async () => null, slip = null, focus = true } = {}) {
  const turn = ++now.turn;
  const ink = inkIn(text);
  if (!ink) { showTrouble("notOurs"); return false; }
  try {
    const opened = await openWith(ink, slip);
    const picture = await photo(opened);
    await letters;
    if (turn !== now.turn) return false;
    leave();
    Object.assign(now, { opened, ink, photo: picture, anyway: false });
    show();
    if (focus && !now.trouble) now.view.focus();
    return !now.trouble;
  } catch (error) {
    if (turn === now.turn) showTrouble(troubleOf(error), error);
    return false;
  }
}

/** The sheet, with the name on its corner when that was in the picture too. A corner of some other sheet does not matter. @param {string} ink @param {string | null} slip */
async function openWith(ink, slip) {
  if (!slip) return open(ink);
  try { return await open([ink, slip]); } catch (error) { if (/** @type {any} */ (error).code === "other-slip") return open(ink); throw error; }
}

/** Leave the sheet that is open, and everything that belongs to it. */
function leave() {
  hush();
  sink();
  now.session?.leave().catch(() => {}); // it only tidies up; the sheet is gone either way
  now.asking = null;
  now.view?.destroy?.();
  Object.assign(now, { opened: null, ink: "", photo: null, view: null, trouble: null, session: null, receipt: null, sender: null });
}

function goHome() {
  now.turn++; // whatever is still being opened comes too late
  leave();
  $("view").hidden = true;
  $("view").replaceChildren();
  $("empty").hidden = false;
  document.body.dataset.view = "empty";
  drawKept();
  dock();
  scrollTo(0, 0);
  $("scan").focus({ preventScroll: true });
}

/** Put the open sheet, the plain agent, or the reason it is held back on the page. @param {{ keepAnswer?: boolean }} [options] */
function show({ keepAnswer = false } = {}) {
  const { opened, lang, ink, photo } = now;
  const state = now.anyway ? "sheet" : gate(opened, dayOf(new Date()));
  if (state === "past" || state === "unsigned") { showTrouble(state); return; }
  // A sheet that is shown although it is old or unsigned says so for as long as it is open.
  const held = opened.sheet && gate(opened, dayOf(new Date()));
  const warning = held === "past" ? ui("pastDate", lang, { date: sayDate(opened.sheet.until, lang) }) : held === "unsigned" ? ui("notSigned", lang) : "";
  const cut = now.view?.cut;
  now.view?.destroy?.();
  now.trouble = null;
  if (state === "agent") {
    now.view = new AgentView({ opened, photo, code: photo ? null : drawPaperCode(ink), lang, thread: keepAnswer ? now.view?.thread : null, onAsk: ask, onAnother: goHome });
  } else {
    now.view = new SheetView({
      opened, ink, photo, lang, warning, onLine: chooseLine, onAnother: goHome,
      isKept: () => isKept(opened.digest),
      onKeep: () => keep({ ink, digest: opened.digest, title: opened.sheet.title, id: opened.sheet.id }),
      onForget: () => forget(opened.digest),
    });
    if (cut !== undefined) now.view.setCut(cut);
    if (now.sender) now.view.setSender(now.sender);
    else if (opened.seal.state === "good") lookUpSender(opened);
  }
  document.title = opened.sheet ? `${now.view.heading.textContent}, ${opened.sheet.id}` : opened.card.title;
  place(state, now.view.node);
  if (keepAnswer) return;
  scrollTo(0, 0);
  if (photo && !document.querySelector(".still")) now.view.wipe?.();
  // Fetch the engine now, while nobody waits, so that a question works after the network is gone.
  Promise.resolve(now.view.printed).then(() => idle(() => { if (now.opened === opened) ready().catch(console.error); warmUp(); })); // it may be closed again by then
  if (now.held) { const text = now.held; now.held = ""; ask(text); }
}

/** Ask the partner of the sheet whether the key is on its list. Without a network the sheet says that nobody was asked. @param {any} opened */
async function lookUpSender(opened) {
  await now.view.printed;
  const { checkSender } = await import("../reader/open.js");
  await checkSender(opened);
  if (now.opened !== opened) return;
  now.sender = opened.sender;
  now.view?.setSender?.(opened.sender);
}

/** @param {string} state @param {Node} node */
function place(state, node) {
  $("empty").hidden = true;
  $("view").hidden = false;
  $("view").replaceChildren(node);
  document.body.dataset.view = state;
  dock();
}

/** @param {string} kind @param {any} [error] */
function showTrouble(kind, error) {
  if (error && kind === "broken") console.error(error);
  const { opened } = now;
  if (!["past", "unsigned"].includes(kind)) leave();
  now.trouble = kind;
  const { node, heading } = troubleView(kind, now.lang, {
    again: scan, picture: () => file.click(),
    anyway: kind === "past" || kind === "unsigned" ? () => { now.anyway = true; show(); now.view.focus(); } : undefined,
  }, { sheet: opened?.sheet });
  place("trouble", node);
  document.title = heading.textContent || "";
  scrollTo(0, 0);
  heading.focus({ preventScroll: true });
}

// ---- camera and pictures ----

/** The camera is on its way. A second press would open another one over it. */ let coming = false;
async function scan() {
  if (coming) return;
  coming = true;
  // The scanner is large, so it is fetched when a camera or a picture needs it.
  let seen = null;
  try {
    const { CameraView } = await import("./camera.js").finally(() => { coming = false; });
    seen = await new CameraView(now.lang).look();
  } catch (error) { showTrouble(troubleOf(error), error); return; }
  if (!seen) return;
  if (seen.stranger) { seen.view.remove(); showTrouble("notOurs"); return; }
  const { land } = await import("./land.js");
  await land(seen, { openInk, view: () => now.view });
  if (now.trouble) /** @type {HTMLElement | null} */ ($("view").querySelector("h1"))?.focus({ preventScroll: true }); // the camera was still in front when it was said
}

/** A picture from a file, a drop or the clipboard. @param {Blob} blob */
async function openPicture(blob) {
  const turn = ++now.turn, picture = ++now.picture, late = () => turn !== now.turn; // something else was opened while this one was being read
  live(t("reading", now.lang));
  document.body.dataset.busy = "";
  try {
    if (blob.type && !blob.type.startsWith("image/")) { showTrouble("notPicture"); return; }
    const { openBlob } = await import("./land.js");
    const found = await openBlob(blob, async (ink, with_) => !late() && openInk(ink, with_));
    if (found !== "open" && !late()) showTrouble(found);
  } catch (error) { if (!late()) showTrouble(troubleOf(error), error); }
  finally { if (picture === now.picture) { delete document.body.dataset.busy; live(""); } }
}

// ---- lines and reading aloud ----

function hush() { now.speech?.stop(); now.speech = null; }

/** @param {string[]} texts */
function readAloud(texts) {
  hush();
  if (!canSpeak(now.lang)) return;
  const speech = speak(texts, now.lang);
  now.speech = speech;
  drawSpeech();
  speech.done.then(() => { if (now.speech === speech) { now.speech = null; drawSpeech(); } });
}

/** The one button that starts and stops the voice, or the reason there is none. @param {() => string[]} texts */
function voiceButton(texts) {
  const { lang } = now;
  if (!canSpeak(lang)) return el("p", { class: "no-voice" }, t("noVoice", lang, { language: LANGS.find((l) => l.id === lang)?.name || lang }));
  return el("button", { type: "button", class: "text-button voice", on: { click: () => { if (now.speech) { hush(); drawSpeech(); } else readAloud(texts()); } } }, ui(now.speech ? "stop" : "listen", lang));
}
function drawSpeech() {
  document.querySelectorAll(".voice").forEach((button) => { button.textContent = ui(now.speech ? "stop" : "listen", now.lang); });
}

/** Was the last thing that was used the keyboard? */ let keys = false;
addEventListener("keydown", () => { keys = true; }, true);
addEventListener("pointerdown", () => { keys = false; }, true);

const lineAt = (/** @type {number} */ n) => now.opened.sheet.lines.find((/** @type {any} */ l) => l.n === n);

/** A line was tapped: mark it, read it, show it large. @param {number} n */
function chooseLine(n) {
  const pressed = /** @type {HTMLElement | null} */ (document.activeElement);
  now.asking = null;
  now.session?.stop();
  now.answer = null;
  now.line = n;
  readAloud([sayLine(lineAt(n), now.lang)]);
  riseLine(n);
  // Someone who works with the keyboard goes along to the panel, where the call button is, and comes back when it closes.
  if (!keys || !pressed?.matches("#view *, #danger")) return;
  now.from = pressed;
  $("rise").focus({ preventScroll: true });
}

/** @param {number} n */
function riseLine(n) {
  const { lang, opened } = now;
  const line = lineAt(n);
  const call = dialable(opened.sheet).find((/** @type {any} */ d) => d.n === n);
  now.view.mark([n]);
  rise(t("line", lang, { n }), el("div", { class: "answer" },
    el("ol", { class: "answer-lines", role: "list" }, lineView(line, lang)),
    call ? el("div", { class: "answer-calls" }, callButton(call, lang)) : null,
    voiceButton(() => [sayLine(line, lang)])));
  bringUp(n);
  if (!now.speech) live(sayLine(line, lang)); // the voice says it already
}

// ---- the panel that rises over the paper ----

/** Bring a line of the paper into the part of a phone's screen that the panel leaves free. @param {number | undefined} n */
function bringUp(n) {
  if (!n || matchMedia("(min-width: 62.5rem)").matches) return;
  requestAnimationFrame(() => now.view?.showLine?.(n, $("rise").getBoundingClientRect().top));
}

/** @param {string} label @param {Node} body */
function rise(label, body) {
  const panel = $("rise");
  // The same button stays while the panel is open. An answer often comes while a finger is on it, and a new button would not get that press.
  const kept = /** @type {HTMLElement | null} */ (panel.querySelector(":scope > .rise-close")), close = kept ?? el("button", { type: "button", class: "rise-close", on: { click: closePanel } });
  close.setAttribute("aria-label", t("close", now.lang));
  const fresh = Boolean(panel.hidden), within = panel !== document.activeElement && panel.contains(document.activeElement);
  panel.setAttribute("aria-label", label);
  for (const old of [...panel.childNodes]) if (old !== close) old.remove();
  panel.append(...(kept ? [] : [close]), body);
  panel.hidden = false;
  panel.scrollTop = 0;
  panel.classList.toggle("up", fresh);
  if (within) close.focus({ preventScroll: true }); // the button that had the focus is gone
}

/** The person is done with the panel: what was being asked stops, and the focus goes back to where it came from. */
function closePanel() {
  const { from } = now, lost = [null, document.body, $("rise")].includes(/** @type {HTMLElement | null} */ (document.activeElement)) || $("rise").contains(document.activeElement);
  now.asking = null;
  now.session?.stop();
  sink();
  if (!lost) return;
  // On a phone the question box would bring up the keyboard over the sheet.
  const next = from?.isConnected ? from : matchMedia("(pointer: coarse)").matches ? now.view?.heading : question;
  (next ?? question).focus({ preventScroll: true });
}

function sink() {
  const panel = $("rise");
  if (panel.hidden) return;
  panel.hidden = true;
  panel.replaceChildren();
  hush();
  Object.assign(now, { answer: null, line: 0, said: "", from: null });
  now.view?.mark?.([]);
}

// ---- questions ----

/** The engine is large and only questions need it. Without it the printed lines still answer. */
let making = /** @type {{ opened: any, session: Promise<any> } | null} */ (null);
function ready() {
  const { opened } = now;
  if (now.session) return Promise.resolve(now.session);
  const mine = making && making.opened === opened ? making : { opened, session: newSession(opened) };
  making = mine;
  return mine.session.then((session) => {
    if (now.opened !== opened) session.leave().catch(() => {});
    else { now.session = session; session.lang = now.lang; }
    return session;
  }).finally(() => { if (making === mine) making = null; });
}

/** @param {any} opened */
async function newSession(opened) {
  const [{ Session }, dialogs, all] = await Promise.all([import("../reader/session.js"), import("../ui/dialogs.js"), models()]);
  const session = new Session(opened, { lang: now.lang, models: all, ask: {
    consent: (/** @type {any} */ info) => dialogs.askConsent(info, { lang: now.lang, sheet: opened.sheet, person: opened.slip?.person }),
    confirm: (/** @type {any} */ items, /** @type {any} */ { signal } = {}) => dialogs.askConfirm(items, { lang: now.lang, sheet: opened.sheet, signal }),
    dial: (/** @type {string} */ tel) => { location.href = `tel:${tel}`; },
  } });
  await session.load();
  if (now.opened === opened) session.warm().catch(() => {}); // the first question is slower without it, and comes all the same
  return session;
}

/** @type {Promise<any> | null} */ let modelsOnce = null;
// What did not come because the network was gone for a moment is fetched again the next time.
const models = () => (modelsOnce ??= import("../reader/models.js").then(({ Models }) => new Models()).catch((error) => { modelsOnce = null; throw error; }));

/**
 * Put a question to the session of the open sheet and listen while it works.
 * @param {{ text: string }} mine @param {{ step: (step: any) => void, verdict?: (verdict: any) => void, passed?: (verdict: any) => void, partner?: (said: any) => void }} on
 * @returns {Promise<any>} null when the question was taken back before it was put
 */
async function put(mine, on) {
  const session = await ready();
  if (now.asking !== mine) return null;
  const heard = /** @type {[string, (event: any) => void][]} */ ([["step", (event) => on.step(event.detail)], ["verdict", (event) => on.verdict?.(event.detail)], ["passed", (event) => on.passed?.(event.detail)], ["partner", (event) => on.partner?.(event.detail)]]);
  for (const [name, act] of heard) session.addEventListener(name, act);
  try { return await session.ask(mine.text); } finally { for (const [name, act] of heard) session.removeEventListener(name, act); }
}

/** The question waits for its sheet. It is not answered from some other sheet. */
function riseHeld() {
  const { lang, held } = now;
  rise(t("youAsked", lang), el("div", { class: "answer" }, el("p", { class: "asked", dir: "auto" }, held), el("p", { class: "answer-sum" }, t("heldQuestion", lang)), el("div", { class: "answer-calls" }, el("button", { type: "button", class: "button", on: { click: scan } }, t("openCamera", lang)))));
  live(t("heldQuestion", lang));
}

/** @param {string} text */
async function ask(text) {
  text = text.trim();
  if (!text) { question.focus(); return; }
  if (!now.opened || now.trouble) { now.held = text; riseHeld(); return; }
  const { opened, lang } = now;
  const mine = (now.asking = { text });
  question.value = "";
  if (matchMedia("(pointer: coarse)").matches) question.blur(); // the keyboard would cover the answer
  hush();
  await (opened.sheet ? askSheet(mine, opened, lang) : askAgent(mine, lang));
}

/** @param {{ text: string }} mine @param {any} opened @param {string} lang */
async function askSheet(mine, opened, lang) {
  const { Receipt } = await import("../ui/receipt.js");
  if (now.asking !== mine) return;
  Object.assign(now, { answer: null, line: 0, said: "", early: null, asked: mine.text });
  now.view.mark([]);
  const who = el("span", {}), status = el("p", { class: "working" }, who);
  rise(t("youAsked", lang), el("div", { class: "answer" }, el("p", { class: "asked", dir: "auto" }, mine.text), status));
  const host = el("div", {});
  const receipt = new Receipt(host, { lang });
  receipt.start(mine.text);
  let known = false, answer = null;
  /** What other sites have said so far. @type {any[]} */ const partner = [];
  try {
    answer = await put(mine, {
      step: (step) => {
        if (now.asking !== mine) return;
        receipt.step(step);
        who.textContent = step.who;
        if (step.line && !known) now.view.mark([step.line]);
      },
      // The code has compared before the model has found its words. The line is marked.
      verdict: (verdict) => {
        if (now.asking !== mine) return;
        known = true;
        now.view.mark([verdict.line]);
      },
      // A limit is passed for sure. The person does not wait for the words to make the call. "Not over" waits until every count is in.
      passed: (verdict) => { if (now.asking === mine && !now.early) riseAnswer({ ...NOTHING, verdict, lines: [verdict.line], partner: [...partner] }, status); },
      // The same for what the other site has answered. The call that is there already stays where it is.
      partner: (said) => {
        if (now.asking !== mine) return;
        partner.push(said);
        const there = status.parentElement?.querySelector(".answer-partners") ?? el("div", { class: "answer-partners" });
        there.append(partnerView(said));
        if (!there.isConnected) status.before(there);
        if (now.early) { now.early.answer = { ...now.early.answer, partner: [...partner] }; now.early.says = reads(now.early.answer, opened.sheet, now.lang); }
      },
    });
  } catch (error) {
    if (now.asking !== mine) return;
    console.error(error);
    const { answerAlone } = await import("../reader/local.js");
    answer = now.early?.answer ?? answerAlone(mine.text, opened.sheet, { now: new Date() }) ?? { ...NOTHING, none: true };
  }
  if (now.asking !== mine) return;
  receipt.end(answer);
  now.asking = null;
  now.receipt = host;
  riseAnswer(answer);
}

/** @param {any} answer @param {Node | null} [working] shown while the helper is still looking for its words */
function riseAnswer(answer, working = null) {
  const { lang, opened } = now;
  const sheet = opened.sheet;
  now.answer = answer;
  now.line = 0;
  // When the end says what is there already, the card stays: a finger may be on the call.
  const kept = !working && now.early?.view.isConnected && now.early.says === reads(answer, sheet, lang) ? now.early.view : null;
  const view = kept ?? answerView(answer, sheet, lang, { asked: now.asked });
  now.early = working ? { view, answer, says: reads(answer, sheet, lang) } : null;
  if (working) view.append(working);
  else {
    view.querySelector(".working")?.remove();
    const paper = el("div", { class: "receipt-host", hidden: true }, now.receipt);
    const more = el("button", { type: "button", class: "text-button", "aria-expanded": "false" }, t("whatHappened", lang));
    more.addEventListener("click", () => {
      paper.hidden = !paper.hidden;
      more.setAttribute("aria-expanded", String(!paper.hidden));
      if (!paper.hidden) paper.scrollIntoView({ block: "nearest", behavior: behavior() });
    });
    view.append(el("div", { class: "answer-more" }, voiceButton(() => answerAloud(answer, sheet, lang)), more), paper);
  }
  if (!kept) {
    rise(view.querySelector("h2")?.textContent || t("youAsked", lang), view);
    now.view.mark(answerMarks(answer, sheet));
    bringUp(answerLines(answer, sheet)[0]);
  }
  // Said once: the verdict when it is known, the rest when it is there.
  const said = answerAloud(answer, sheet, lang).join(" ");
  const rest = now.said && said.startsWith(now.said) ? said.slice(now.said.length).trim() : said;
  if (rest) live(rest); // nothing new to say leaves what is being read alone
  now.said = working ? said : "";
}

/** @param {{ text: string }} mine @param {string} lang */
async function askAgent(mine, lang) {
  const { Receipt } = await import("../ui/receipt.js");
  if (now.asking !== mine) return;
  const spot = now.view.question(mine.text);
  const host = el("div", { hidden: true });
  const receipt = new Receipt(host, { lang });
  receipt.start(mine.text);
  spot.scrollIntoView({ block: "nearest", behavior: behavior() });
  // What the page says itself carries its key, so that sayPage says it again when the language changes.
  let answer = null, otherwise = "notFinished";
  try {
    if ((await (await models()).current()) === "none") otherwise = "needsModel";
    answer = await put(mine, { step: (step) => { if (now.asking === mine) receipt.step(step); } });
  } catch (error) { if (now.asking === mine) console.error(error); }
  if (now.asking !== mine) { spot.closest("li")?.remove(); return; }
  now.asking = null;
  receipt.end(answer);
  const more = el("button", { type: "button", class: "text-button", "aria-expanded": "false", "data-t": "whatHappened" }, t("whatHappened", now.lang));
  more.addEventListener("click", () => { host.hidden = !host.hidden; more.setAttribute("aria-expanded", String(!host.hidden)); });
  if (answer?.trouble) otherwise = "noHelper";
  now.view.answer(spot, answer, otherwise, el("div", {}, more, host));
  live(answer?.words || t(otherwise, now.lang));
  spot.closest("li")?.scrollIntoView({ block: "nearest", behavior: behavior() });
}

// ---- the dock ----

/** What is in reach of the thumb: the danger key, three notes and the question box. */
function dock() {
  const { lang, opened, trouble } = now;
  const sheet = trouble ? null : opened?.sheet;
  const hint = sheet || !opened || trouble ? ui("askHint", lang) : opened.card.title;
  question.placeholder = t("yourQuestion", lang); // the short one: it must fit beside "Спросить" on a small phone
  $("question-label").textContent = hint;
  const notes = sheet ? notesFor(sheet, dosesAt(sheet, "now", new Date()).slot) : [];
  $("notes").hidden = !notes.length;
  $("notes").replaceChildren(...notes.map((note) => { const text = t(note.key, lang, note.values); return el("li", {}, el("button", { type: "button", on: { click: () => ask(text) } }, text)); }));
  const urgent = sheet?.lines.find((/** @type {any} */ l) => l.type === "urgent");
  const danger = $("danger");
  danger.hidden = !urgent;
  if (urgent) {
    danger.textContent = urgent.then.who;
    danger.setAttribute("aria-label", `${urgent.then.who}, ${t("danger", lang)}: ${sayLine(urgent, lang)}`);
    danger.onclick = () => chooseLine(urgent.n);
  }
}

$("ask").addEventListener("submit", (event) => { event.preventDefault(); ask(question.value); });
question.addEventListener("keydown", (event) => {
  // Enter also ends a syllable in Korean, Chinese and Vietnamese input. That Enter is not a send.
  if (event.key !== "Enter" || event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  ask(question.value);
});
addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.isComposing && !$("rise").hidden && !document.querySelector("dialog[open]")) closePanel(); });

// Someone who moves on into the page with the keyboard is done with the answer; it would lie over what they move to. A question that is still open stays.
$("main").addEventListener("focusin", (event) => { if (!now.asking && /** @type {Element} */ (event.target).matches(":focus-visible:not([tabindex='-1'])")) sink(); });

// ---- kept sheets ----

function drawKept() {
  const { lang } = now;
  const list = keptSheets();
  $("kept").hidden = !list.length;
  $("kept").replaceChildren(el("h2", {}, t("keptHere", lang)), el("ul", { role: "list" }, ...list.map((k) => el("li", {},
    el("button", { type: "button", class: "text-button", on: { click: () => openInk(k.ink) } }, `${k.title}, ${k.id}`),
    el("button", { type: "button", class: "text-button remove", "aria-label": t("removeNamed", lang, { name: `${k.title}, ${k.id}` }), on: { click: () => { forget(k.digest); drawKept(); $("scan").focus(); } } }, t("remove", lang))))));
}

// ---- model settings ----

const settings = { lang: "" };
/** @returns {Promise<void>} */
async function fillSettings() {
  const { lang } = now;
  if (settings.lang === lang) return;
  const [{ modelSettings }, all] = await Promise.all([import("../ui/settings.js"), models()]);
  if (lang !== now.lang) return fillSettings(); // another language was chosen meanwhile
  settings.lang = lang;
  const dialog = /** @type {HTMLDialogElement} */ ($("settings"));
  dialog.setAttribute("aria-labelledby", "settings-head");
  dialog.replaceChildren(
    el("div", { class: "settings-top" }, el("h2", { id: "settings-head", tabindex: "-1" }, t("settings", lang)), el("button", { type: "button", class: "button quiet", on: { click: () => dialog.close() } }, t("done", lang))),
    modelSettings(all, { lang, onSaved: () => dialog.close() }));
}
$("open-settings").addEventListener("click", async () => {
  try { await fillSettings(); } catch (error) { console.error(error); return; }
  const dialog = /** @type {HTMLDialogElement} */ ($("settings"));
  if (!dialog.open) dialog.showModal();
  $("settings-head").focus();
});

// ---- the ways in ----

$("scan").addEventListener("click", scan);
$("pick").addEventListener("click", () => file.click());
file.addEventListener("change", () => { const picked = file.files?.[0]; file.value = ""; if (picked) openPicture(picked); });
addEventListener("paste", (event) => {
  if (document.querySelector("dialog[open]")) return; // a key is pasted into the settings
  const picture = [...(event.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
  if (picture) { event.preventDefault(); openPicture(picture); return; }
  const text = event.clipboardData?.getData("text") || "", typing = /** @type {Element} */ (event.target).matches?.("input, textarea");
  // What is pasted into the question may be in capitals too, such as the number of a prescription. Only the address of a sheet is taken out of it.
  if (inkIn(text) && (!typing || text.includes("#"))) { event.preventDefault(); openInk(text); }
});
addEventListener("dragover", (event) => { event.preventDefault(); $("drop").hidden = false; });
addEventListener("dragleave", (event) => { if (!event.relatedTarget) $("drop").hidden = true; });
addEventListener("drop", (event) => {
  event.preventDefault();
  $("drop").hidden = true;
  const dropped = event.dataTransfer?.files?.[0];
  if (dropped) openPicture(dropped); else if (event.dataTransfer?.getData("text")) openInk(event.dataTransfer.getData("text"));
});

/** The part after # is the sheet itself. It leaves the address bar before anything else happens. */
function takeAddress() {
  const text = location.hash;
  if (text.length < 2) return "";
  history.replaceState(null, "", location.pathname + location.search);
  return text;
}
addEventListener("hashchange", () => { const text = takeAddress(); if (text) openInk(text); });

/** Fetch the rest while nobody waits: the settings, and the copy of this page that works with no network. */
function warmUp() {
  fillSettings().catch(console.error);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { type: "classic" }).catch(() => {});
}

// A phone that was put away in the evening is opened in the morning: what is due now has to be right at the first look.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !now.opened?.sheet || now.trouble) return;
  if (!now.anyway && gate(now.opened, dayOf(new Date())) !== "sheet") { show(); return; }
  now.view.drawNow();
  dock();
});

/** The letters of this language and of the names of the others, asked for before the sheet is worked out. The Korean and the Chinese name use the device's own letters until they are chosen (r.css). A page that is set in the letters of the device first is set twice, and that is slow on a phone. */
function fetchLetters() {
  const text = `Aa1 ${ui("pillsDue", now.lang)} ${LANGS.filter((l) => l.id === now.lang || !/\p{Lo}/u.test(l.name)).map((l) => l.name).join(" ")}`;
  const all = [400, 700].map((weight) => document.fonts.load(`${weight} 1rem "Hyperlegible Paper", "Noto Sans Paper"`, text));
  return Promise.race([Promise.allSettled(all), new Promise((done) => setTimeout(done, LETTERS_MS))]);
}

const text = takeAddress();
const letters = fetchLetters();
sayPage();
onVoices(() => now.view?.sayHow?.());
// The languages and the question box do not wait for the square to be worked out.
letters.then(() => {
  if (document.body.dataset.view !== "start") return;
  $("empty").hidden = Boolean(text);
  document.body.dataset.view = text ? "opening" : "empty";
  dock();
  if (text) sayTime(new Date(), now.lang); // the clock is the first thing on a sheet; it gets ready while there is time
});
if (text) openInk(text, { focus: false }).then((ok) => { if (!ok) idle(warmUp); });
else letters.then(() => idle(warmUp));
