// One open sheet and the questions asked about it.
//
// The challenge's own runtime runs the agents from the network that came out of the ink. This
// file stands around it: it chooses the model, hands over the tools, writes the receipt, takes from
// the model what pointer.js lets through, looks twice before it says "not over" (look.js), and
// answers with code alone when no model does.
//
// Events, each with its value in `detail`:
//   "step"     a Step, the moment it happens
//   "verdict"  a Verdict, the moment code has compared, before the model has finished talking
//   "passed"   a Verdict over a limit that no count speaks against: nobody has to wait for the rest to make the call
//   "partner"  { site, action, result }, the moment the other site's own code has answered. The answer has the same one
//   "answer"   the finished Answer
import { Engine } from "../runtime/engine.js";
import { parseExternalAgent } from "../runtime/kernel.js";
import { safeName } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { sideOf } from "../sheet/check.js";
import { hear, ui } from "../sheet/words.js";
import { withBench } from "./desks.js";
import { serveDevice } from "./device.js";
import { house } from "./house.js";
import { answer, answerFromCopies, doubted, freed, hearSheet, linesOf, onlyCounted, settle, verdictOf, whoToCall } from "./local.js";
import { cleared, sayBack, secondLook } from "./look.js";
import { checkSender, kindOf, plain } from "./open.js";
import { readPointer } from "./pointer.js";
import { hold, warmRules } from "./ready.js";
import { dosesOrDrinks, isHello, takenBack, unsaid } from "./silent.js";
import { phrase, sayGiven, sayVerdict } from "./steps.js";
import { toolsFor } from "./tools.js";

/** @typedef {import("./open.js").Opened} Opened */
/** @typedef {import("./local.js").Answer} Answer */
/** @typedef {import("./local.js").Verdict} Verdict */
/** @typedef {import("./steps.js").Step} Step */
/** @typedef {import("./models.js").Kind} Kind */
/** @typedef {import("./pointer.js").Pointer & { words: string | null, kind: Kind }} Spoken what was taken from a model's answer. words only from a plain agent */
/**
 * What a consent card is told: everything the runtime says about the request (peerLabel, peerOrigin,
 * requestText), and what this reader adds.
 * @typedef {{ kind: string, peerLabel: string, peerOrigin: string, requestText: string, origin: string, issuer: string, sheetId: string, sharesName: boolean, signal: AbortSignal }} ConsentInfo
 */
/** @typedef {{ action: string, description: string, origin: string, effect: string, arguments: any, line?: number, who?: string, tel?: string }} ConfirmItem */
/**
 * @typedef {object} Hooks
 * @property {(info: ConsentInfo) => Promise<"allow" | "decline" | boolean>} [consent] may this sheet ask another site? Anything but a clear yes is a no
 * @property {(items: ConfirmItem[], context: { signal: AbortSignal }) => Promise<boolean>} [confirm] may it do something that cannot be taken back, such as a call?
 * @property {(tel: string) => void} [dial] opens the phone
 */

const MOST_TYPED = 1000;
const MOST_WORDS = 2000; // of a plain agent
const MOST_STEPS = 12;
// How long the helpers may take for one question. The clock stands still while a card waits for a person.
const PATIENCE = { site: 45_000, own: 60_000, device: 90_000 };
// How long a model may be silent when it is asked for no more than a line number or a tool. After that code answers by itself, and nobody looks at an empty screen.
const SILENCE = { site: 12_000, own: 25_000, device: 60_000 };
const HUSH = 4_000; // after so long without a word from the helpers, code says which limit it has found broken, and the helpers go on
const MOMENT = 1_500; // how long ready() waits for the rules
const LOOKING = 12_000, WAITING = 4_000; // the second look: how long it may take, and how long an answer that is ready waits for it

/** Does it say that a limit is not passed? @param {Verdict | null | undefined} v */
const calm = (v) => !!v && !v.over && v.word !== "unsure";
/** Is it open only for words that code does not know? @param {Verdict | null | undefined} v */
const held = (v) => !!v?.held && !v.disputed;
/** The number that a second look is about. @param {Verdict} v */
const about = (v) => [v.what, v.given?.amount, v.given?.unit, ...(held(v) ? ["held"] : [])].join(" ");

/** The state of one question. */
class Run {
  /** @param {string} text @param {string | null} before */
  constructor(text, before) {
    this.text = text;
    this.said = before ? [before, text] : [text];
    this.began = performance.now();
    this.stop = new AbortController();
    /** @type {Step[]} */ this.steps = [];
    /** @type {Verdict[]} */ this.verdicts = [];
    /** The ones that were told at once, because nothing spoke against them. @type {Set<Verdict>} */ this.sure = new Set();
    /** What a second look has found, as soon as it is known. @type {Map<string, string | null>} */ this.known = new Map();
    /** Claims about a measure that were refused and never put right. @type {Map<string, { reason: string, lines: number[], count: any }>} */ this.refused = new Map();
    /** What the helper made of a matter in a call that was refused. A later call does not take it back. @type {Map<string, any[]>} */ this.counts = new Map();
    /** The same from calls that were accepted. They only keep "not over" from being said. @type {Map<string, any[]>} */ this.claims = new Map();
    /** @type {Answer["need"]} */ this.need = null;
    /** @type {Answer["doses"]} */ this.doses = null;
    /** @type {string | null} */ this.asOf = null;
    /** @type {Answer["partner"]} */ this.partner = [];
    /** @type {string | null} */ this.trouble = null;
    /** Who may not ask which site, although the person said yes. @type {Answer["unasked"]} */ this.unasked = null;
    this.cut = false; // the model's last answer was cut off at its longest
    this.hello = false; // they greeted the sheet, and asked nothing
    /** The cards that wait for a person right now, and how long some card has waited in all. */ this.cards = 0;
    this.since = this.rested = 0;
    /** What code has said by itself, because the helpers were so quiet. @type {Verdict | null} */ this.told = null;
    /** One short question to the same model, beside the agents. Null until one of them has spoken to it, and for the model in the browser, which can do one thing at a time. @type {((system: string, user: string) => Promise<string>) | null} */ this.chat = null;
    /** What the second look found, by the number it was about: words that leave it open, null for none, undefined when no answer came. @type {Map<string, Promise<string | null | undefined>>} */ this.looks = new Map();
  }
  get over() { return this.stop.signal.aborted; }
  /** Time that was the helpers', not a person's who read a card. */
  get spent() { return performance.now() - this.rested - (this.cards ? performance.now() - this.since : 0); }
  /** Wait for a person. @template T @param {Promise<T>} card @returns {Promise<T>} */
  async person(card) {
    if (!this.cards++) this.since = performance.now();
    try { return await card; } finally { if (!--this.cards) this.rested += performance.now() - this.since; }
  }
  /** A helper broke off. What it left half done is not mixed into the next answer. A limit that was told as broken stays broken unless it was doubted after that, and what another site said was said.
   * Its model is asked nothing more. What a second look has found by now is not lost. */
  forget() {
    this.verdicts = this.verdicts.filter((v) => this.sure.has(v) && !this.verdicts.some((o) => o.disputed && o.what === v.what));
    this.chat = null;
    this.looks.clear();
    this.refused.clear();
    this.counts.clear();
    this.claims.clear();
    this.need = this.doses = this.asOf = null;
    this.cut = false;
  }
}

export class Session extends EventTarget {
  /** @type {Run | null} */ #run = null;
  /** @type {{ q: string, a: string }[]} */ #past = [];
  /** @type {ReturnType<typeof house>} */ #house;
  #tools;

  /**
   * @param {Opened} opened
   * @param {{ lang?: string, ask?: Hooks, models: import("./models.js").Models, now?: () => Date }} options
   */
  constructor(opened, { lang = "en", ask = {}, models, now = () => new Date() }) {
    super();
    this.opened = opened;
    this.lang = lang;
    this.hooks = ask;
    this.models = models;
    this.now = now;
    this.#tools = toolsFor(opened);
    this.#house = house(opened, { origin: models.origin });
    this.#house.catch(() => {}); // ask() and ready() say so
  }

  /** Load what the first question needs, so that it can come with the network off. */
  async load() {
    await this.#house;
    await import(`${this.models.origin}/reader/actions.js?ink=${this.opened.digest}`);
  }

  /** Use the rules once while nobody needs the page, so that the first question is quick (ready.js). A question need not wait for this: it stops it. */
  async warm() { if (this.opened.sheet) await warmRules(this.opened.sheet, this.lang); }

  /** Both, for somebody who can wait a moment. The rules may take longer than that; they go on by themselves. */
  async ready() {
    await this.load();
    /** @type {any} */ let timer;
    await Promise.race([this.warm(), new Promise((done) => { timer = setTimeout(done, MOMENT); })]).finally(() => clearTimeout(timer));
  }

  /** Stop the question that is being answered. Its ask() ends with an AbortError and its events stop at once. */
  stop() {
    this.#run?.stop.abort(new DOMException("The question was stopped.", "AbortError"));
    this.#run = null;
  }

  /** Close the sheet. Nothing of it stays in the page or in the store. */
  async leave() {
    this.stop();
    this.#past = [];
    await (await this.#house.catch(() => null))?.leave();
  }

  /**
   * Ask the sheet. A new question stops the old one.
   * @param {string} typed @returns {Promise<Answer>}
   */
  async ask(typed) {
    const answered = hold();
    try { return await this.#answer(typed); } finally { answered(); }
  }

  /** @param {string} typed @returns {Promise<Answer>} */
  async #answer(typed) {
    this.stop();
    const { sheet, copies } = this.opened;
    const text = plain(String(typed), MOST_TYPED);
    const run = new Run(text, this.#past.at(-1)?.q ?? null);
    this.#run = run;
    const front = this.opened.card.agents[0] || this.opened.name;
    this.#step(run, "heard", { who: front, depth: 0 }, text);
    // Code listens first. What it hears waits for the agents, and tells what to look at twice.
    const ear = sheet && text ? hearSheet(text, sheet, { now: this.now(), before: run.said.length > 1 ? run.said[0] : null }) : null;

    const hush = setTimeout(() => this.#sayPassed(run, ear?.answer.verdict ?? null), HUSH);

    /** @type {Spoken | null} */
    let spoken = null;
    // A greeting is no question for the agents.
    run.hello = !!ear?.answer.none && isHello(text);
    if (text && !run.hello) {
      for (const kind of await this.models.order()) {
        if (run.over) throw run.stop.signal.reason;
        const began = run.spent;
        try { spoken = await this.#agents(run, kind, ear?.answer.verdict ?? null); break; } catch (error) {
          if (run.over) throw run.stop.signal.reason;
          run.trouble = plain(/** @type {any} */ (error)?.message, 300) || null;
          run.forget();
          this.models.failed(kind, run.spent - began);
          this.#step(run, "failed", { who: front, depth: 0 }, phrase("failed", this.lang));
        }
      }
    }
    clearTimeout(hush);
    if (run.over) throw run.stop.signal.reason;

    const done = sheet ? this.#onSheet(run, spoken, ear) : this.#onCard(run, spoken, text ? answerFromCopies(text, copies) : null);
    if (calm(done.verdict)) done.verdict = await this.#twice(run, /** @type {Verdict} */ (done.verdict));
    else if (held(done.verdict)) done.verdict = await this.#words(run, /** @type {Verdict} */ (done.verdict));
    if (done.verdict?.held) done.verdict = doubted(done.verdict);
    if (run.over) throw run.stop.signal.reason;
    // No second look came, so nobody has weighed what stands beside the number.
    if (sheet && done.verdict && !run.known.has(about(done.verdict))) done.counted = onlyCounted(text, sheet, done.verdict, { now: this.now(), before: run.said.length > 1 ? run.said[0] : null });
    done.steps = run.steps;
    done.unasked = run.unasked;
    if (done.by === "code") done.trouble = run.trouble;
    // The next question sees this one answered in the form the sheet asks for.
    const refs = [done.about ? `[none: ${done.about}]` : done.none ? "[none]" : "", ...done.lines.map((n) => `[${n}]`)].filter(Boolean).join(" ");
    this.#past = [...this.#past, { q: text, a: (sheet ? refs : done.words) || "[none]" }].slice(-2);
    this.#run = null;
    this.dispatchEvent(new CustomEvent("answer", { detail: done }));
    run.stop.abort(new DOMException("The question was answered.", "AbortError")); // whatever is still on its way
    return done;
  }

  // ---- putting the answer together --------------------------------------------------------------

  /**
   * Everything here is the paper's, code's or the person's own. A model has only pointed.
   * @param {Run} run @param {Spoken | null} spoken @param {import("./local.js").Hearing | null} ear @returns {Answer}
   */
  #onSheet(run, spoken, ear) {
    const sheet = /** @type {NonNullable<Opened["sheet"]>} */ (this.opened.sheet), code = ear?.answer ?? null;
    const typeOf = (/** @type {number} */ n) => sheet.lines.find((line) => line.n === n)?.type, isCall = (/** @type {number} */ n) => typeOf(n) === "call";
    // A model that neither pointed nor used a tool has not answered.
    if (spoken && !spoken.lines.length && !spoken.none && !run.verdicts.length && !run.doses && !run.need && !run.partner.length) spoken = null;
    // Where the helper's own count lies on the other side of the limit, nobody says "over" or "not over", and asking again does not change that.
    const disputed = new Set(run.verdicts.filter((v) => v.disputed).map((v) => v.what)), own = code?.verdict && !disputed.has(code.verdict.what) ? code.verdict : null;
    // What is counted of a glass of wine is not said, and it does not stand in the way of the salt that was counted beside it.
    const before = run.said.length > 1 ? run.said[0] : null, sayable = run.verdicts.length > 1 ? run.verdicts.filter((v) => !takenBack(v, run.text, sheet, this.now(), before)) : run.verdicts;
    // Of two matters the one that is open comes before the one that is not over.
    const latest = [...new Map(sayable.map((v) => [v.what, v])).values()], claimed = run.verdicts.find((v) => v.over && !disputed.has(v.what)) ?? run.verdicts.findLast((v) => v.disputed) ?? latest.findLast((v) => v.word === "unsure" && !v.held) ?? latest.findLast((v) => v.word === "unsure") ?? sayable.at(-1) ?? run.verdicts.at(-1) ?? null, { refused } = run;
    // Code listens too. What it hears for itself counts next to what the helper asked.
    // A call that was refused proves nothing, but the count that came with it may. When it is the very number that code compared, there was nothing else to read. On the other side of the limit it leaves the answer open, also when the helper asks again without it.
    const first = claimed?.over ? claimed : own?.over ? own : claimed ?? own, side = (/** @type {any} */ count) => (first ? sideOf(sheet, first.what, { ...first, passed: first.over }, count) : null);
    const weighed = settle(claimed, own, { refused, missing: refused.size > 0 && missing(run), agreed: !!first && refused.size === 1 && side(refused.get(first.what)?.count) === "equal", disputed: !!first && (first.word !== "unsure" || held(first)) && [...(run.counts.get(first.what) ?? []), ...(first.over ? [] : run.claims.get(first.what) ?? [])].some((count) => side(count) === "other"),
      // "The power went out at two. How much sodium may I have?" The helper had no number for the second, and the first is not in doubt for that.
      apart: !!own && [...refused].every(([what, { reason }]) => what !== own.what && reason.startsWith("need-")) });
    // "Not over" is not said of a glass of wine: the sheet has a line for how much, and none for what. Nor is it said to somebody who names a danger.
    const silent = takenBack(weighed, run.text, sheet, this.now(), before), verdict = silent ? null : weighed;
    if (verdict && verdict !== claimed && !(run.told && verdict.line === run.told.line && verdict.word === run.told.word)) this.#verdict(run, verdict, { who: this.opened.name, depth: 0 });
    const doses = run.doses ?? (spoken ? null : code?.doses ?? null), pointed = spoken?.lines || [];
    // Danger the person named comes first. The line of a medicine the question names is never left out.
    // When the helper finds nothing, a limit that the question names is shown all the same.
    const urgent = (code?.lines || []).filter((n) => typeOf(n) === "urgent"), banned = (code?.lines || []).filter((n) => typeOf(n) === "stop");
    const lines = new Set([...urgent, ...(weighed ? linesOf(weighed).filter((n) => verdict || !isCall(n)) : []), ...[...refused.values()].flatMap((claim) => claim.lines), ...(doses?.lines || []), ...pointed.filter((n) => !isCall(n)), ...(ear?.certain || []).filter((n) => spoken?.none || typeOf(n) === "med"), ...banned]);
    if (!spoken || (!lines.size && !spoken.none && !pointed.length)) for (const n of code?.lines || []) lines.add(n);
    const none = !verdict && !doses?.lines.length && !run.partner.length && (spoken ? spoken.none : code?.none ?? true) && [...lines].every(isCall);
    for (const n of pointed) lines.add(n);
    if (spoken?.none || !lines.size) for (const n of [...lines].some(isCall) ? [] : whoToCall(sheet)) lines.add(n);
    const all = [...lines];
    if (!spoken) {
      this.#step(run, "ran", { who: this.opened.name, depth: 0 }, phrase("code", this.lang));
      if (!verdict) this.#step(run, "found", { who: this.opened.name, depth: 0 }, run.hello ? ui("askHint", this.lang) : none ? ui("notOnSheet", this.lang) : phrase("found", this.lang, { lines: all.join(", ") }), { line: all[0] });
    }
    const done = unsaid(answer({
      by: spoken ? "agents" : "code", model: spoken?.kind ?? "none", verdict, lines: all, same: code?.same ?? [], about: spoken?.about ?? null, doses, none, partner: run.partner,
      need: verdict || silent ? null : run.need ?? (spoken ? null : code?.need ?? null), ...(run.hello && none && { hello: true }),
    }), run.text, sheet, whoToCall, this.now(), silent, before);
    // An agent pointed at a line that would look like a yes, and it is not shown. The receipt says why.
    if (done.silent && pointed.some((n) => !done.lines.includes(n))) this.#step(run, "found", { who: this.opened.name, depth: 0 }, done.about ? ui("nothingAbout", this.lang, { quote: done.about }) : ui("notOnSheet", this.lang), { line: done.lines[0] });
    return done;
  }

  /** The helpers say nothing. A limit that code has found broken does not wait for them; anything else does. @param {Run} run @param {Verdict | null} own */
  #sayPassed(run, own) {
    if (!own?.over || run.over || run.verdicts.length || run.refused.size || run.need) return;
    if (run.cards) { setTimeout(() => this.#sayPassed(run, own), HUSH); return; } // somebody reads a card, and what lies under it is not seen
    run.told = own;
    this.#verdict(run, own, { who: this.opened.name, depth: 0 });
    this.dispatchEvent(new CustomEvent("passed", { detail: own }));
  }

  /** Start the second look at a number that seems to be on the safe side, once for each. It runs while the agents work. @param {Run} run @param {Verdict | null} verdict */
  #look(run, verdict) {
    const { sheet } = this.opened, { chat } = run;
    if (!sheet || !verdict || !(calm(verdict) || (held(verdict) && !dosesOrDrinks(run.said.join("\n"), sheet)))) return undefined;
    const key = about(verdict);
    if (run.known.has(key)) return Promise.resolve(run.known.get(key));
    if (!chat) return undefined;
    const read = (/** @type {string} */ piece) => hearSheet(piece, sheet, { now: this.now() })?.answer.verdict ?? null;
    const found = run.looks.get(key) ?? (held(verdict) ? cleared(chat, run.said, verdict).then((clear) => (clear ? null : "")) : secondLook(chat, run.said, verdict, read)).catch(() => undefined);
    if (!run.looks.has(key)) found.then((words) => { if (words !== undefined) run.known.set(key, words); });
    run.looks.set(key, found);
    return found;
  }

  /** Before "not over" is said: is there something in their words that the number leaves out? Then it stays open, and they read those words. @param {Run} run @param {Verdict} verdict @returns {Promise<Verdict>} */
  async #twice(run, verdict) {
    const look = this.#look(run, verdict);
    if (!look) return verdict;
    /** @type {any} */ let timer;
    const found = await Promise.race([look, new Promise((done) => { timer = setTimeout(done, WAITING); })]).finally(() => clearTimeout(timer)), at = { who: this.opened.name, depth: 0 };
    if (found === undefined || run.over) return verdict;
    if (!found) { this.#step(run, "ran", at, phrase("twice", this.lang)); return verdict; }
    const open = { ...doubted(verdict), because: sayBack(found) };
    this.#step(run, "ran", at, phrase("pointed", this.lang, { quote: open.because }));
    this.#verdict(run, open, at);
    return open;
  }

  /** Code stopped at words that it does not know. When the model has read them and finds that they change nothing, the number says what it says. @param {Run} run @param {Verdict} verdict @returns {Promise<Verdict>} */
  async #words(run, verdict) {
    const look = this.#look(run, verdict), at = { who: this.opened.name, depth: 0 }, sheet = /** @type {NonNullable<Opened["sheet"]>} */ (this.opened.sheet);
    /** @type {any} */ let timer;
    const found = look && await Promise.race([look, new Promise((done) => { timer = setTimeout(done, WAITING); })]).finally(() => clearTimeout(timer)), free = freed(verdict);
    if (found !== null || run.over || takenBack(free, run.text, sheet, this.now(), run.said.length > 1 ? run.said[0] : null)) return verdict;
    this.#step(run, "ran", at, phrase("twice", this.lang));
    this.#verdict(run, free, at);
    run.known.set(about(free), null);
    return free;
  }

  /** A plain agent: no lines, and its words are its own. @param {Run} run @param {Spoken | null} spoken @param {Answer | null} code @returns {Answer} */
  #onCard(run, spoken, code) {
    if (spoken?.words) return answer({ by: "agents", model: spoken.kind, words: spoken.words, cut: run.cut, asOf: run.asOf });
    const found = code ?? answer({ none: true });
    this.#step(run, "ran", { who: this.opened.name, depth: 0 }, found.asOf ? phrase("copy", this.lang, { date: found.asOf }) : phrase("code", this.lang));
    return found;
  }

  // ---- the agents -------------------------------------------------------------------------------

  /** Run the network on one model. Throws when it gives no answer. @param {Run} run @param {Kind} kind @param {Verdict | null} own what code heard @returns {Promise<Spoken>} */
  async #agents(run, kind, own) {
    const { sheet, slip, digest } = this.opened;
    const undo = kind === "device" ? serveDevice(this.models.origin, { model: this.models.languageModel }) : null;
    const late = new AbortController(), giveUp = () => late.abort(new DOMException("No answer in time.", "TimeoutError")), end = run.spent + PATIENCE[/** @type {"site"} */ (kind)];
    /** @type {any} */ let timer;
    const watch = () => { const left = end - run.spent; if (left > 0) timer = setTimeout(watch, left); else giveUp(); }, stop = anyOf([run.stop.signal, late.signal]);
    watch();
    const bench = { tools: this.#tools, desk: { said: run.said, now: this.now(), dial: this.hooks.dial || ((/** @type {string} */ tel) => { location.href = `tel:${tel.replace(/[^\d+*#]/g, "")}`; }) } };
    try {
      const { base } = await orStop(stop, this.#house), engine = this.#engine(run, kind, base, stop, giveUp, own);
      engine.history = this.#past.flatMap(({ q, a }) => [{ role: "user", content: q }, { role: "assistant", content: a }]);
      await orStop(stop, withBench(digest, bench, () => engine.loadTop()));
      const slyData = slip ? { patient_name: slip.person } : {};
      const said = await orStop(stop, engine.runTurn(run.text, { slyData }));
      const front = { who: this.opened.card.agents[0], depth: 0 };
      if (!sheet) {
        let words = readable(said).slice(0, MOST_WORDS) || null;
        // Half an answer says so: the last word may be half a word, and what came next is missing.
        if (words && run.cut) words = `${words.replace(/\s\S*$/, "")} …`;
        if (words) this.#step(run, "said", front, words);
        return { words, lines: [], none: !words, about: null, kind };
      }
      const pointer = readPointer(said.text, run.said, sheet), taken = [...pointer.lines.map((n) => `[${n}]`), pointer.about ? `“${pointer.about}”` : ""].filter(Boolean).join(" ");
      if (taken || pointer.none) this.#step(run, "said", front, taken || ui("notOnSheet", this.lang), { line: pointer.lines[0] });
      return { ...pointer, words: null, kind };
    } finally {
      clearTimeout(timer);
      late.abort(new DOMException("These helpers are done.", "AbortError")); // a card or a tool of theirs that is left acts no more
      undo?.();
    }
  }

  /** A fresh runtime for each question, so that a stopped one can never speak into the next. @param {Run} run @param {Kind} kind @param {string} base @param {AbortSignal} stop @param {() => void} giveUp @param {Verdict | null} own */
  #engine(run, kind, base, stop, giveUp, own) {
    const trace = new TraceBus(), silence = this.opened.sheet ? SILENCE[/** @type {"site"} */ (kind)] : PATIENCE[/** @type {"site"} */ (kind)]; // a plain agent writes whole sentences
    const engine = /** @type {any} */ (new Engine({ originUrl: base, trace, ...this.models.engineOptions(kind) }));
    const compile = engine._compile.bind(engine);
    engine._compile = async (/** @type {any[]} */ ...args) => {
      const made = await compile(...args);
      const top = args[3]?.isTop === true;
      trim(made.network, top ? this.opened.partner : null, kind !== "own");
      const chat = made.llm.chat.bind(made.llm);
      made.llm.chat = async (/** @type {any} */ options) => {
        const signal = anyOf([options.signal, stop]);
        signal.throwIfAborted();
        if (top && kind !== "device" && !run.chat) {
          run.chat = async (system, user) => (await chat({ model: options.model, origin: options.origin, messages: [{ role: "system", content: system }, { role: "user", content: user }], signal: anyOf([run.stop.signal, AbortSignal.timeout(LOOKING)]) })).content;
          this.#look(run, own);
        }
        const quiet = setTimeout(giveUp, silence);
        const said = await chat({ ...options, signal }).finally(() => clearTimeout(quiet));
        run.cut = said.finishReason === "length";
        return top ? { ...said, toolCalls: said.toolCalls.map((/** @type {any} */ call) => this.#ownWords(run, call)) } : said;
      };
      return made;
    };
    engine.onConsent = (/** @type {any} */ info) => this.#consent(run, info, trace, stop);
    engine.onActionConfirm = (/** @type {any[]} */ items) => this.#confirm(run, items, trace, stop);
    engine.onLinkRequired = async () => null;
    // The one place every site action passes, ours and a partner's: the receipt is written here.
    const execute = engine.actions.execute.bind(engine.actions);
    engine.actions.execute = async (/** @type {any[]} */ plan, /** @type {any} */ confirm, /** @type {string} */ id) => {
      stop.throwIfAborted();
      const at = actor(trace);
      const receipts = await execute(plan, confirm, id);
      if (receipts?.[0] && !stop.aborted) this.#ran(run, plan[0].entry, plan[0].args, receipts[0], at, base);
      // What code would have said without the words it does not know is for the reader, and not for a model.
      return receipts?.map((/** @type {any} */ r) => { if (!r?.result?.held) return r; const { held: _, ...result } = r.result; return { ...r, result }; }) ?? receipts;
    };
    trace.addEventListener("event", (event) => { if (!stop.aborted) this.#traced(run, /** @type {CustomEvent} */ (event).detail, trace); });
    return engine;
  }

  /**
   * What goes to the other site is shown on the consent card, so a model may not write it either.
   * It is the sheet's number and the question as typed, which is also all that the card promises.
   * @param {Run} run @param {any} call one tool call of the model
   */
  #ownWords(run, call) {
    const { partner, sheet } = this.opened;
    if (!partner || !sheet || call.function.name !== safeName(parseExternalAgent(partner, this.models.origin).agentName)) return call;
    return { ...call, function: { ...call.function, arguments: JSON.stringify({ request: `Sheet ${sheet.id}: ${run.text}` }) } };
  }

  /** @param {Run} run @param {any} info @param {any} trace @param {AbortSignal} signal @returns {Promise<"allow" | "decline">} */
  async #consent(run, info, trace, signal) {
    const { partner, sheet, slip } = this.opened, at = actor(trace);
    const url = partner ? new URL(partner) : null, site = info.peerOrigin;
    const no = (/** @type {string} */ key, /** @type {import("./steps.js").Did} */ did = "held") => { this.#step(run, did, at, phrase(key, this.lang, { site }), { ok: false }); return /** @type {const} */ ("decline"); };
    if (signal.aborted) return "decline";
    if (!url || !sheet || info.kind !== "network" || site !== url.host) return no("askStopped");
    if (slip && holds(info.requestText, slip.person)) return no("askNamed");
    const answered = this.hooks.consent && await run.person(unless(signal, this.hooks.consent({ ...info, origin: url.origin, issuer: sheet.from, sheetId: sheet.id, sharesName: !!slip, signal }), "decline"));
    if (signal.aborted) return "decline";
    if (answered !== "allow" && answered !== true) return no("askNo", "consent");
    this.#step(run, "consent", at, phrase("askYes", this.lang, { site }), { ok: true });
    // Only now may the other site be contacted, and only if it really is the one that signed.
    const known = this.opened.sender?.state === "listed" || (await checkSender(this.opened)) === "listed";
    if (signal.aborted) return "decline";
    if (known) return "allow";
    run.unasked = { who: at.who, site };
    return no("askStopped", "failed");
  }

  /** @param {Run} run @param {any[]} items @param {any} trace @param {AbortSignal} signal @returns {Promise<boolean>} */
  async #confirm(run, items, trace, signal) {
    if (signal.aborted || !this.hooks.confirm) return false;
    const at = actor(trace);
    const lines = this.opened.sheet?.lines || [];
    const full = items.map((item) => {
      const line = lines.find((l) => l.n === item.arguments?.line);
      if (item.action !== "call_line" || !line) return item;
      const who = line.type === "call" ? line.who : line.then?.who;
      return { ...item, line: line.n, who, tel: line.tel || lines.find((l) => l.type === "call" && l.who === who)?.tel || who };
    });
    const yes = (await run.person(unless(signal, this.hooks.confirm(full, { signal }), false))) === true;
    if (signal.aborted) return false; // nobody has said no
    this.#step(run, "consent", at, phrase(yes ? "callYes" : "callNo", this.lang, { who: full[0]?.who || "" }), { line: full[0]?.line, ok: yes });
    return yes;
  }

  // ---- the receipt ------------------------------------------------------------------------------

  /** @param {Run} run @param {any} entry @param {any} args @param {any} receipt @param {{ who: string, depth: number }} at @param {string} base */
  #ran(run, entry, args, receipt, at, base) {
    const say = (/** @type {string} */ key, values = {}) => phrase(key, this.lang, values);
    if (receipt.status !== "succeeded") return this.#step(run, "failed", at, say("toolFailed", { to: entry.name }));
    const { result } = receipt;
    if (entry.base !== base) {
      const site = new URL(entry.base).host, said = { site, action: entry.name, result };
      run.partner.push(said);
      if (!run.over) this.dispatchEvent(new CustomEvent("partner", { detail: said }));
      const key = result?.known === false ? "unknown" : result?.replaced_by ? "replaced" : result?.current === true ? "current" : "answered";
      return this.#step(run, "partner", { who: site, depth: at.depth }, say(key, { by: plain(result?.replaced_by, 40) }));
    }
    const kind = this.#tools.get(entry.name)?.kind;
    if (kind === "home") return this.#step(run, "failed", { who: entry.name, depth: at.depth }, say("home"));
    if (kind === "copy") { run.asOf = result.as_of; return this.#step(run, "ran", at, say("copy", { date: result.as_of })); }
    if (kind === "doses") {
      run.doses = result;
      this.#step(run, "ran", at, say("doses", { slot: ui(result.slot, this.lang) }));
      return this.#step(run, "found", at, result.lines.length ? say("found", { lines: result.lines.join(", ") }) : ui("noPills", this.lang), { line: result.lines[0] });
    }
    if (kind !== "limit") return undefined;
    if (!result.ok) {
      if (result.reason !== "no-limit") {
        run.refused.set(args.what, { reason: result.reason, lines: result.lines, count: args.comes_to });
        if (args.comes_to) run.counts.set(args.what, [...(run.counts.get(args.what) ?? []), args.comes_to]);
      }
      if (result.reason.startsWith("need-")) run.need = result.ask;
      return this.#step(run, result.reason === "not-said" ? "held" : "found", at, result.reason === "not-said" ? say("notSaid") : ui(result.ask, this.lang), { line: result.lines[0] });
    }
    const verdict = verdictOf(result, args.what);
    if (args.comes_to) run.claims.set(args.what, [...(run.claims.get(args.what) ?? []), args.comes_to]);
    run.refused.delete(args.what);
    run.verdicts.push(verdict);
    this.#look(run, verdict);
    this.#step(run, "ran", at, say("limit", { given: sayGiven(result.given, this.lang) }));
    if (verdict.disputed) this.#step(run, "ran", at, verdict.because ? say("pointed", { quote: verdict.because }) : say("disputed"));
    this.#verdict(run, verdict, at);
    const { sheet } = this.opened, against = run.verdicts.some((v) => v.disputed && v.what === args.what) || (run.counts.get(args.what) ?? []).some((count) => sheet && sideOf(sheet, args.what, { ...verdict, passed: true }, count) === "other");
    if (verdict.over && !against && !run.over) { run.sure.add(verdict); this.dispatchEvent(new CustomEvent("passed", { detail: verdict })); }
    return undefined;
  }

  /** @param {Run} run @param {Verdict} verdict @param {{ who: string, depth: number }} at */
  #verdict(run, verdict, at) {
    this.#step(run, "found", at, sayVerdict(verdict, this.lang), { line: verdict.line });
    if (!run.over) this.dispatchEvent(new CustomEvent("verdict", { detail: verdict.held ? doubted(verdict) : verdict }));
  }

  /** The runtime's own trace, for who asked whom. @param {Run} run @param {any} event @param {any} trace */
  #traced(run, event, trace) {
    if (run.over) return;
    const who = event.parent ? actor(trace, event.parent) : null;
    if (event.kind === "agent" && event.phase === "start" && who?.who && event.network === who.network) this.#step(run, "asked", who, phrase("asked", this.lang, { to: plain(event.agent, 64) }));
    else if (event.kind === "agent" && event.phase === "end" && event.status === "error" && who?.who) this.#step(run, "failed", { who: event.agent, depth: who.depth + 1 }, phrase("failed", this.lang));
    else if (event.kind === "tool" && event.phase === "end" && event.status === "error" && event.toolKind === "website") this.#step(run, "failed", who, phrase("toolFailed", this.lang, { to: plain(event.tool, 80) }));
    else if (event.kind === "remote_call" && event.phase === "start") this.#step(run, "partner", who, phrase("partner", this.lang, { site: event.peerOrigin }));
    else if (event.kind === "remote_fetch" && event.phase === "end" && event.status === "error") this.#step(run, "failed", who, phrase("toolFailed", this.lang, { to: event.peerOrigin }));
    else if (event.kind === "composition_limit") this.#step(run, "failed", who, phrase("busy", this.lang));
  }

  /** @param {Run} run @param {import("./steps.js").Did} did @param {{ who: string, depth: number } | null} at @param {string} what @param {{ line?: number, ok?: boolean }} [more] */
  #step(run, did, at, what, more = {}) {
    if (run.over) return;
    /** @type {Step} */
    const step = { at: Math.round(performance.now() - run.began), depth: at?.depth ?? 0, who: at?.who || this.opened.name, did, what };
    if (more.line !== undefined) step.line = more.line;
    if (more.ok !== undefined) step.ok = more.ok;
    run.steps.push(step);
    this.dispatchEvent(new CustomEvent("step", { detail: step }));
  }
}

/** Did every refused claim lack something that really was not typed? Then asking for it is the answer. @param {Run} run */
function missing(run) {
  const heard = run.said.map((text) => hear(text));
  // A number with a word behind it that code does not know is typed, not missing.
  if (heard.some((h) => h.loose.length)) return false;
  const spans = heard.some((h) => h.spans.length), times = heard.some((h) => h.times.length), amounts = heard.flatMap((h) => h.amounts);
  const absent = /** @type {Record<string, boolean>} */ ({ "need-amount": !amounts.length && !spans, "need-unit": !spans && amounts.every((a) => a.unit === null), "need-time": !spans && !times });
  return [...run.refused.values()].every(({ reason }) => absent[reason]);
}

/** Which agent is at work: the one above a span, or above the tool that was started last. @param {any} trace @param {string} [from] @returns {{ who: string, depth: number, network: string }} */
function actor(trace, from) {
  let id = from ?? [...trace.spans.values()].findLast((span) => span.kind === "tool" && span.status === "running")?.id;
  /** @type {any} */ let near = null;
  let depth = -1;
  for (let span = trace.spans.get(id); span; span = trace.spans.get(span.parent)) if (span.kind === "agent") { near ??= span; depth++; }
  return { who: plain(near?.agent, 64), depth: Math.max(0, depth), network: near?.network ?? "" };
}

/**
 * Take out of a loaded network what may not run from paper: other sites, services, code of its
 * own, open links. What is left can reach the reader's tools and its own agents, and nothing else.
 * The file stays as it was printed. Only the copy in memory changes.
 * @param {any} network the runtime's AgentNetwork @param {string | null} partner @param {boolean} funded
 */
export function trim(network, partner, funded) {
  for (const agent of network.config.tools) {
    if (Array.isArray(agent.tools)) agent.tools = [...new Set(agent.tools)].filter((ref) => { const kind = kindOf(network.config, ref); return kind === "agent" || kind === "action" || (kind === "site" && ref === partner); });
    agent.max_steps = Math.min(Math.max(1, Math.trunc(Number(agent.max_steps)) || MOST_STEPS), MOST_STEPS);
    // The site's model and the one on the device choose themselves. The runtime only wants a name here.
    if (funded && !agent.toolbox) agent.llm_config = { model_name: "site", ...(typeof agent.llm_config?.model_name === "string" && agent.llm_config.model_name ? agent.llm_config : {}) };
  }
}

/** What an agent without a sheet said, as plain text, with any table or list it drew. @param {{ text: string, presentation: any }} said */
function readable({ text, presentation }) {
  const parts = [text];
  for (const c of presentation?.components || []) {
    if (typeof c.title === "string") parts.push(c.title);
    if (c.kind === "table") for (const row of c.rows || []) parts.push(row.map(String).join(", "));
    if (c.kind === "choice") for (const o of c.options || []) parts.push([o.title, o.subtitle, o.meta].filter(Boolean).join(", "));
    if (c.kind === "info") for (const [key, value] of Object.entries(c.fields || {})) parts.push(`${key}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
    if (c.kind === "report") parts.push(String(c.markdown || ""));
    if (c.kind === "chart") parts.push(String(c.summary || ""));
    if (c.kind === "form") parts.push(...Object.values(c.schema?.properties || {}).map((/** @type {any} */ p) => String(p.title || "")));
  }
  return parts.filter(Boolean).join("\n").replace(/[^\S\n]+/g, " ").replace(/[\p{Cf}\u0000-\u0009\u000b-\u001f\u007f]/gu, "").trim();
}

/** Is this name in the text, and not just inside another word, as "An" is in "another"? Korean and Chinese put endings right behind a name. @param {string} text @param {string} name */
function holds(text, name) {
  const [inside, wanted] = [text, name].map((s) => s.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim());
  if (!wanted) return false;
  if (/[\p{Script=Hangul}\p{Script=Han}]/u.test(wanted)) return inside.includes(wanted);
  return new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${wanted.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\p{L}\\p{M}\\p{N}])`, "u").test(inside);
}

/** The value, or `instead` as soon as the signal fires. @template T, U @param {AbortSignal} signal @param {Promise<T>} promise @param {U} instead @returns {Promise<T | U>} */
function unless(signal, promise, instead) {
  if (signal.aborted) return Promise.resolve(instead);
  return new Promise((done) => {
    const stop = () => done(instead);
    signal.addEventListener("abort", stop, { once: true });
    // A dialog that breaks is not a yes.
    Promise.resolve(promise).then(done, stop).finally(() => signal.removeEventListener("abort", stop));
  });
}

/** The value, or a throw as soon as the signal fires, whatever the promise is still waiting for. @template T @param {AbortSignal} signal @param {Promise<T>} promise @returns {Promise<T>} */
function orStop(signal, promise) {
  return new Promise((done, fail) => {
    const stop = () => fail(signal.reason);
    if (signal.aborted) stop(); else signal.addEventListener("abort", stop, { once: true });
    promise.then(done, fail).finally(() => signal.removeEventListener("abort", stop));
  });
}

/** AbortSignal.any for browsers that do not have it (Safari before 17.4). @param {(AbortSignal | null | undefined)[]} signals @returns {AbortSignal} */
function anyOf(signals) {
  const real = /** @type {AbortSignal[]} */ (signals.filter(Boolean));
  if (typeof AbortSignal.any === "function") return AbortSignal.any(real);
  const both = new AbortController();
  for (const signal of real) {
    if (signal.aborted) both.abort(signal.reason);
    else signal.addEventListener("abort", () => both.abort(signal.reason), { once: true });
  }
  return both.signal;
}
