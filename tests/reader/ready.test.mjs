// The rules get ready while nobody needs the page: in small pieces, once, silently, and never while somebody asks.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { network, offline, storm, takeHome } from "./page.mjs";
import { PageWorker } from "./ready-kit.mjs";
import { Models } from "../../site/reader/models.js";
import { open } from "../../site/reader/open.js";
import { patternsIn, questionsFor } from "../../site/reader/ready.js";
import { Session } from "../../site/reader/session.js";

network.answer = offline;
const home = await open((await takeHome()).url), stormy = await open((await storm()).url);
const QUESTION = "Mom had 1.4 liters since this morning, and she says that she feels all right";
/** The rules keep what they have done for as long as the page lives, so every test takes a module of its own. @returns {Promise<typeof import("../../site/reader/ready.js")>} */
let turn = 0;
const fresh = () => import(`../../site/reader/ready.js?turn=${++turn}`);

/** Put something in the page's place for one test. */
const real = { Worker: globalThis.Worker, setTimeout: globalThis.setTimeout, idle: globalThis.requestIdleCallback, RegExp: globalThis.RegExp };
afterEach(() => { Object.assign(globalThis, { Worker: real.Worker, setTimeout: real.setTimeout, RegExp: real.RegExp }); if (real.idle) globalThis.requestIdleCallback = real.idle; else delete globalThis.requestIdleCallback; });

/** A worker that says what a test wants it to say. */
class Told {
  /** @type {Told[]} */ static all = [];
  /** @param {URL} url @param {any} options */
  constructor(url, options) { Told.all.push(this); this.url = url; this.options = options; this.gone = false; /** @type {any} */ this.onmessage = null; /** @type {any} */ this.onerror = null; /** @type {any} */ this.asked = null; }
  /** @param {any} data */
  postMessage(data) { this.asked = structuredClone(data); }
  terminate() { this.gone = true; }
  /** @param {any} data */
  say(data) { if (!this.gone) this.onmessage({ data }); }
}
const soon = (ms = 0) => new Promise((done) => real.setTimeout(done, ms));
/** @param {() => boolean} there @param {string} what */
const until = async (there, what) => { for (let i = 0; i < 2000; i++) { if (there()) return; await soon(5); } assert.fail(`never: ${what}`); };
/** Which patterns are made from now on. */
const watched = () => { const made = /** @type {string[]} */ ([]); globalThis.RegExp = /** @type {any} */ (new Proxy(real.RegExp, { construct(Own, args) { made.push(String(args[0])); return new Own(.../** @type {[string]} */ (args)); } })); return made; };
const some = (/** @type {string} */ name, n = 60) => Array.from({ length: n }, (_, i) => [`${name}${i}x`, "u"]);

test("the questions fit the sheet, and those in the letters of the page come first", () => {
  const { sheet } = home, texts = (/** @type {any} */ s, /** @type {string} */ lang) => questionsFor(s, lang);
  assert.deepEqual([texts(sheet, "en")[0].wide, texts(sheet, "es")[0].wide, texts(sheet, "ko")[0].wide, texts(sheet, "vi")[0].wide], [false, false, true, true]);
  assert.ok(texts(sheet, "en").some((q) => /Advil/.test(q.text)) && !texts(stormy.sheet, "en").some((q) => /Advil/.test(q.text)));
  assert.ok(texts(stormy.sheet, "en").some((q) => /power/.test(q.text)) && !texts(sheet, "en").some((q) => /power/.test(q.text)));
  for (const q of texts(sheet, "en")) assert.equal(/[^\x00-\xff]/.test(q.text), q.wide, q.text);
  // One of each kind is answered by the page itself, and it is short: that call cannot be cut.
  for (const wide of [false, true]) { const whole = texts(sheet, "en").filter((q) => q.wide === wide && q.whole); assert.equal(whole.length, 1); assert.ok(whole[0].text.length <= 16); }
});

test("what a piece of work uses is told once each, in order, and exec is put back also when the work fails", () => {
  const { exec } = RegExp.prototype, found = /** @type {any[]} */ ([]);
  assert.throws(() => patternsIn(() => { /b+/u.test("abb"); "a,b".replace(/,/g, ";"); /b+/u.exec("b"); [..."xay".matchAll(/a/gi)]; throw new Error("broken"); }, (one) => found.push(one)), /broken/);
  assert.equal(RegExp.prototype.exec, exec);
  assert.deepEqual(found, [["b+", "u"], [",", "g"], ["a", "gi"]]);
});

test("a real worker and the page: every pattern of a question is used before the question comes", async () => {
  globalThis.Worker ??= /** @type {any} */ (PageWorker);
  globalThis.requestIdleCallback = /** @type {any} */ ((/** @type {any} */ act) => { setImmediate(() => act({ didTimeout: false, timeRemaining: () => 50 })); return 0; }); // nobody else is here, so there is no need to rest
  const made = watched(), { warmRules } = await fresh();
  await warmRules(/** @type {any} */ (home.sheet), "en");
  globalThis.RegExp = real.RegExp;
  const ready = new Set(made), needed = /** @type {string[]} */ ([]);
  const { hear } = await import("../../site/sheet/hear.js");
  patternsIn(() => hear(QUESTION), ([source]) => needed.push(source));
  const cold = needed.filter((source) => !ready.has(source));
  assert.ok(needed.length > 300 && cold.length < needed.length * 0.1, `${cold.length} of ${needed.length} patterns were not used before`);
});

test("small pieces, one after the other, and a question stops them at once until it is answered", async () => {
  Told.all.length = 0;
  globalThis.Worker = /** @type {any} */ (Told);
  /** Every piece waits here until the test lets it run. @type {(() => void)[]} */ const pieces = [];
  globalThis.setTimeout = /** @type {any} */ ((/** @type {() => void} */ act) => { pieces.push(act); return 0; });
  const next = async () => { await until(() => pieces.length > 0, "a piece"); /** @type {() => void} */ (pieces.shift())(); await soon(); };
  const { warmRules, hold } = await fresh();
  const through = warmRules(/** @type {any} */ (home.sheet), "en");
  assert.equal(Told.all.length, 0, "not even the worker is started before there is time");
  await next();
  const [worker] = Told.all;
  assert.match(worker.url.href, /ready\.js$/);
  assert.equal(worker.options.type, "module");
  worker.say({ patterns: some("early"), wide: false });
  await next();
  const answered = hold();
  assert.equal(worker.gone, true, "the worker leaves the processor to the question");
  worker.say({ patterns: some("late"), wide: false });
  const uses = [], { test: own } = RegExp.prototype;
  RegExp.prototype.test = function (text) { uses.push(this.source); return own.call(this, text); };
  try {
    for (let i = 0; i < 5; i++) { while (pieces.length) await next(); await soon(5); }
    assert.deepEqual(uses, [], "nothing while the question is open");
    answered();
    answered(); // said twice is said once
    let done = false;
    through.then(() => { done = true; });
    while (!done) { if (pieces.length) await next(); else await soon(1); }
    assert.ok(!uses.some((s) => s.startsWith("late")));
  } finally { RegExp.prototype.test = own; }
});

test("nothing is done twice: not for the same kind of sheet, and not a pattern of another one", async () => {
  Told.all.length = 0;
  globalThis.Worker = /** @type {any} */ (Told);
  const { warmRules } = await fresh(), uses = /** @type {string[]} */ ([]), { exec } = RegExp.prototype;
  RegExp.prototype.exec = function (text) { if (this.source.startsWith("twice")) uses.push(this.source); return Reflect.apply(exec, this, [text]); };
  try {
    const feed = async (/** @type {any} */ sheet, /** @type {number} */ nth) => { const all = warmRules(sheet, "en"); await until(() => Told.all.length === nth, "a worker"); Told.all[nth - 1].say({ patterns: some("twice", 5), wide: false }); Told.all[nth - 1].say(null); await all; };
    await feed(home.sheet, 1);
    const once = uses.length;
    assert.ok(once > 0);
    assert.equal(warmRules(/** @type {any} */ (home.sheet), "ko"), warmRules(/** @type {any} */ (home.sheet), "en"));
    await feed(stormy.sheet, 2);
    assert.equal(uses.length, once, "the patterns were known already");
  } finally { RegExp.prototype.exec = exec; }
});

test("the browser's own idle time is used when it tells it, and a piece is never longer than that", async () => {
  Told.all.length = 0;
  globalThis.Worker = /** @type {any} */ (Told);
  let idle = 0;
  globalThis.requestIdleCallback = /** @type {any} */ ((/** @type {any} */ act) => { idle++; real.setTimeout(() => act({ didTimeout: false, timeRemaining: () => 0 }), 0); return idle; });
  globalThis.setTimeout = /** @type {any} */ (() => { throw new Error("no timer beside it"); });
  const { warmRules } = await fresh(), all = warmRules(/** @type {any} */ (home.sheet), "en");
  await until(() => Told.all.length === 1, "a worker");
  const before = idle;
  Told.all[0].say({ patterns: some("idle", 10), wide: false });
  Told.all[0].say(null);
  await all;
  assert.ok(idle - before >= 10, "with no time left there is one use in a piece");
});

test("a worker that breaks costs nobody anything", async () => {
  Told.all.length = 0;
  globalThis.Worker = /** @type {any} */ (Told);
  const { warmRules } = await fresh(), all = warmRules(/** @type {any} */ (home.sheet), "en");
  await until(() => Told.all.length === 1, "a worker");
  let shown = true;
  Told.all[0].onerror({ preventDefault: () => { shown = false; } });
  await all;
  assert.deepEqual([shown, Told.all[0].gone], [false, true]);
  globalThis.Worker = /** @type {any} */ (class { constructor() { throw new Error("no workers here"); } });
  await (await fresh()).warmRules(/** @type {any} */ (home.sheet), "en");
});

test("a sheet can be asked as soon as it is loaded, and the answer is the same as after the warm-up", async () => {
  Told.all.length = 0;
  globalThis.Worker = /** @type {any} */ (Told); // it says nothing at all
  const session = new Session(home, { models: new Models({ languageModel: null }), now: () => new Date(2027, 0, 9, 20, 5) }), steps = /** @type {any[]} */ ([]);
  await session.load();
  session.addEventListener("step", (event) => steps.push(event));
  const warm = session.warm();
  await until(() => Told.all.length === 1, "a worker");
  assert.equal(steps.length, 0, "nothing is told");
  const early = await session.ask(QUESTION);
  assert.equal(Told.all[0].gone, true);
  await warm;
  await session.leave();
  const again = new Session(home, { models: new Models({ languageModel: null }), now: () => new Date(2027, 0, 9, 20, 5) }); // a sheet that was asked before adds the amounts up
  const late = await again.ask(QUESTION);
  assert.deepEqual([early.verdict?.word, early.verdict?.line, early.lines], [late.verdict?.word, late.verdict?.line, late.lines]);
  assert.equal(early.verdict?.word, "under");
  await again.leave();
});
