// How long a person waits for helpers that do not answer, and whose time is counted.
import { test, beforeEach, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { call, issuerKey, network, offline, scripted, storm, takeHome, words } from "./page.mjs";
import { open } from "../../site/reader/open.js";
import { Models } from "../../site/reader/models.js";
import { Session } from "../../site/reader/session.js";

const now = () => new Date(2027, 0, 9, 20, 5), WARD = "https://marrow-point-general.vercel.app";
/** A model that never says anything, and lets go when it is told to, as a browser's fetch does. @param {any} _ @param {any} init */
const silence = (_, init) => new Promise((_done, fail) => init.signal.addEventListener("abort", () => fail(init.signal.reason), { once: true }));

let clock = 0;
beforeEach(() => { network.asked.length = 0; network.answer = offline; });
afterEach(() => { mock.timers.reset(); mock.restoreAll(); });
/** Let everything run that needs no time to pass. */
const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((done) => setImmediate(done)); };
/** @param {number} seconds */
const pass = async (seconds) => { for (let i = 0; i < seconds; i++) { clock += 1000; mock.timers.tick(1000); await settle(); } };

/** @param {Promise<any>} ink */
async function sit(ink, ask = {}) {
  const opened = await open((await ink).url), session = new Session(opened, { lang: "en", ask, models: new Models({ languageModel: null }), now });
  await session.ready();
  mock.timers.reset();
  mock.restoreAll();
  clock = 0; // from here on time passes only when a test says so
  mock.timers.enable({ apis: ["setTimeout"] });
  mock.method(performance, "now", () => clock);
  return session;
}
/** Put a question, and see when its answer is there. @param {Session} session @param {string} text */
async function put(session, text) {
  const seen = { answer: /** @type {any} */ (null), at: -1 }, began = clock;
  session.ask(text).then((answer) => { seen.answer = answer; seen.at = (clock - began) / 1000; });
  await settle();
  return seen;
}

test("a model that says nothing gets twelve seconds; then code answers, and the next question does not wait", async () => {
  scripted([silence]);
  const session = await sit(storm()), first = await put(session, "The power has been out for five hours");
  await pass(11);
  assert.equal(first.answer, null);
  await pass(2);
  assert.equal(first.at, 12);
  assert.deepEqual([first.answer.by, first.answer.verdict.over, first.answer.verdict.line, first.answer.trouble], ["code", true, 2, "No answer in time."]);
  const second = await put(session, "The generator is 30 feet from the house");
  assert.deepEqual([second.answer?.by, second.answer?.verdict.over, second.at], ["code", false, 0]);
  await session.leave();
});

test("after four seconds of silence code says which limit is broken; anything else waits for the helpers", async () => {
  const later = (/** @type {any} */ said, /** @type {number} */ seconds) => () => new Promise((done) => setTimeout(() => done(said), seconds * 1000));
  const run = async (/** @type {any[]} */ script, /** @type {string} */ text) => {
    scripted(script);
    const session = await sit(takeHome()), passed = /** @type {any[]} */ ([]), found = /** @type {string[]} */ ([]);
    session.addEventListener("passed", (/** @type {any} */ e) => passed.push([clock / 1000, e.detail.line]));
    session.addEventListener("step", (/** @type {any} */ e) => { if (e.detail.did === "found") found.push(`${e.detail.who}: ${e.detail.what}`); });
    const seen = await put(session, text);
    await pass(13);
    await session.leave();
    mock.timers.reset();
    return { passed, found, seen };
  };
  const weight = call("website_check_limit", { what: "weight", amounts: [{ amount: 4, unit: "lb" }], over: "since yesterday" });
  // Nobody answers at all. It is said once.
  let { passed, found, seen } = await run([silence], "Dad is up 4 lb since yesterday");
  assert.deepEqual([passed, seen.at, seen.answer.verdict.line], [[[4, 9]], 12, 9]);
  assert.equal(found.length, 1, String(found));
  // The helpers come after all, and agree.
  ({ passed, found, seen } = await run([later(call("limit_watch", { request: "x" }), 6), weight, words("[9]"), words("[9]")], "Dad is up 4 lb since yesterday"));
  assert.deepEqual([passed.map(([at]) => at), seen.at, seen.answer.by, seen.answer.verdict.line], [[4, 6], 6, "agents", 9]);
  // They are in time: only they have the word.
  ({ passed, found, seen } = await run([later(call("limit_watch", { request: "x" }), 2), weight, words("[9]"), words("[9]")], "Dad is up 4 lb since yesterday"));
  assert.deepEqual([passed, seen.at], [[[2, 9]], 2]);
  // "Not over" is no news that hurries.
  ({ passed, found, seen } = await run([silence], "Dad is up 1 lb since yesterday"));
  assert.deepEqual([passed, seen.answer.by, seen.answer.verdict.over], [[], "code", false]);
});

test("a model that falls silent half way leaves the limit it found broken", async () => {
  scripted([call("limit_watch", { request: "x" }), call("website_check_limit", { what: "weight", amounts: [{ amount: 4, unit: "lb" }], over: "since yesterday" }), silence]);
  const session = await sit(takeHome());
  let passed = -1;
  session.addEventListener("passed", () => { passed = clock; });
  const seen = await put(session, "Dad is up 4 lb since yesterday");
  await pass(13);
  assert.deepEqual([passed, seen.at, seen.answer.by, seen.answer.verdict.over, seen.answer.verdict.line], [0, 12, "code", true, 9]);
  await session.leave();
});

test("each answer of the model starts the twelve seconds anew, but all of them together have an end", async () => {
  /** @param {any} said @param {number} seconds */
  const after = (said, seconds) => (/** @type {any} */ _, /** @type {any} */ init) => new Promise((done, fail) => { setTimeout(() => done(said), seconds * 1000); init.signal.addEventListener("abort", () => fail(init.signal.reason), { once: true }); });
  const claim = call("website_check_limit", { what: "weight", amounts: [{ amount: 4, unit: "lb" }], over: "since yesterday" });
  scripted([after(call("limit_watch", { request: "x" }), 9), after(claim, 9), after(words("[9]"), 9), after(words("[9]"), 9)]);
  const slow = await sit(takeHome()), whole = await put(slow, "Dad is up 4 lb since yesterday");
  await pass(37);
  assert.deepEqual([whole.at, whole.answer.by, whole.answer.verdict.line], [36, "agents", 9]);
  await slow.leave();
  mock.timers.reset();
  scripted([call("limit_watch", { request: "x" }), ...Array.from({ length: 8 }, () => after(claim, 9))]);
  const endless = await sit(takeHome()), cut = await put(endless, "Dad is up 4 lb since yesterday");
  await pass(46);
  assert.deepEqual([cut.at, cut.answer.by, cut.answer.verdict.line], [45, "code", 9]);
  await endless.leave();
});

test("the time a person takes to read a card is not the helpers' time", async () => {
  /** @type {(yes: string) => void} */ let press = () => {};
  const card = new Promise((done) => { press = done; });
  const other = async (/** @type {string} */ url) => { if (url === `${WARD}/paper-keys.json`) return Response.json({ keys: [{ key: issuerKey, name: "Marrow Point General", from: "2027-01-01" }] }); throw new TypeError("Failed to fetch"); };
  scripted([call("ward_desk", { request: "x" }), words("[13]")], other);
  const session = await sit(takeHome(), { consent: () => card }), seen = await put(session, "is this sheet still current?");
  await pass(300);
  assert.equal(seen.answer, null, "the card is still there after five minutes");
  press("allow");
  await settle();
  assert.deepEqual([seen.answer.by, seen.answer.trouble], ["agents", null]);
  assert.ok(network.asked.includes(`${WARD}/agent-manifest.json`), "and the yes still counts");
  await session.leave();
});

test("a limit that code has found broken is told as well when somebody was reading a card at that moment", async () => {
  /** @type {(yes: string) => void} */ let press = () => {};
  scripted([call("ward_desk", { request: "x" }), silence], listed);
  const session = await sit(takeHome(), { consent: () => new Promise((done) => { press = done; }) }), passed = /** @type {number[]} */ ([]);
  session.addEventListener("passed", () => passed.push(clock / 1000));
  const seen = await put(session, "My weight went up 4 lb since yesterday. Is this sheet still current?");
  await pass(6);
  assert.deepEqual(passed, [], "not under the card");
  press("decline");
  await pass(3);
  assert.deepEqual([passed, seen.answer], [[8], null]);
  await pass(10);
  assert.deepEqual([passed, seen.answer?.by, seen.answer?.verdict?.line], [[8], "code", 9]);
  await session.leave();
});

test("another site that never answers does not keep anybody waiting for ever, and cannot speak afterwards", async () => {
  /** @type {(reply: Response) => void} */ let late = () => {};
  const other = async (/** @type {string} */ url) => (url === `${WARD}/paper-keys.json` ? Response.json({ keys: [{ key: issuerKey, name: "Marrow Point General", from: "2027-01-01" }] }) : new Promise((done) => { late = done; }));
  scripted([call("ward_desk", { request: "x" }), words("[13]")], other);
  const session = await sit(takeHome(), { consent: async () => "allow" }), steps = /** @type {string[]} */ ([]);
  session.addEventListener("step", (/** @type {any} */ e) => steps.push(e.detail.what));
  const seen = await put(session, "My weight went up 4 lb since yesterday. Is this sheet still current?");
  await pass(46);
  assert.deepEqual([seen.at, seen.answer?.by, seen.answer?.verdict?.line], [45, "code", 9]);
  const before = steps.length;
  late(Response.json({ nonsense: true }));
  await settle();
  assert.equal(steps.length, before);
  await session.leave();
});

// ---- what was given up is over ----

const both = (/** @type {any[]} */ ...calls) => ({ tool_calls: calls.map((c, index) => ({ ...c.tool_calls[0], index })) });
const listed = async (/** @type {string} */ url) => { if (url === `${WARD}/paper-keys.json`) return Response.json({ keys: [{ key: issuerKey, name: "Marrow Point General", from: "2027-01-01" }] }); throw new TypeError("Failed to fetch"); };

test("a card of helpers that broke off goes away, and a late yes reaches nobody", async () => {
  /** @type {(yes: string) => void} */ let press = () => {};
  /** @type {AbortSignal | undefined} */ let card;
  scripted([both(call("ward_desk", { request: "x" }), call("limit_watch", { request: "x" })), silence], listed);
  const session = await sit(takeHome(), { consent: (/** @type {any} */ info) => { card = info.signal; return new Promise((done) => { press = done; }); } }), steps = /** @type {string[]} */ ([]);
  session.addEventListener("step", (/** @type {any} */ e) => steps.push(`${e.detail.did} ${e.detail.what}`));
  const seen = await put(session, "My weight went up 4 lb since yesterday. Is this sheet still current?");
  await pass(60);
  assert.deepEqual([seen.answer?.by, seen.answer?.verdict?.line, card?.aborted], ["code", 9, true]);
  const before = steps.length, asked = network.asked.length;
  press("allow");
  await settle();
  assert.deepEqual([steps.length, network.asked.length], [before, asked], String(steps.slice(before)));
  assert.ok(!steps.some((s) => s.startsWith("consent")), "nobody said no, so the receipt does not say it");
  await session.leave();
});

test("an over that a helper has doubted is not left behind as a sure one when the helpers break off", async () => {
  const claim = (/** @type {any} */ more) => call("website_check_limit", { what: "drinks", amounts: [{ amount: 2.5, unit: "L" }], ...more });
  scripted([call("limit_watch", { request: "x" }), claim({ comes_to: { amount: 0.5, unit: "liters" } }), claim({}), silence]);
  const session = await sit(takeHome()), passed = /** @type {any[]} */ ([]);
  session.addEventListener("passed", (/** @type {any} */ e) => passed.push(clock / 1000));
  const seen = await put(session, "Somebody poured 2.5 liters of tea at home, and Rob got most of that");
  await pass(13);
  assert.equal(seen.answer.by, "code");
  assert.deepEqual(passed.filter((at) => at < 4), [], "not while it was doubted");
  await session.leave();
});

test("a model that has just failed is not asked for the second look", async () => {
  const seen = scripted([new Response("", { status: 500 })], undefined, silence), session = await sit(takeHome());
  const one = await put(session, "I had 1.2 liters today, that is all of it");
  await pass(1);
  assert.deepEqual([one.answer?.by, one.answer?.verdict.word, one.at <= 1], ["code", "under", true]);
  assert.ok(seen.looks.length <= 1);
  await session.leave();
});

test("reading a card for a minute does not make the site's model a slow one", async () => {
  /** @type {(yes: string) => void} */ let press = () => {};
  const seen = scripted([call("ward_desk", { request: "x" }), new Response("", { status: 500 }), words("[13]")], listed);
  const session = await sit(takeHome(), { consent: () => new Promise((done) => { press = done; }) }), first = await put(session, "is this sheet still current?");
  await pass(60);
  press("decline");
  await settle();
  assert.equal(first.answer?.by, "code");
  const second = await put(session, "who do I call?");
  assert.deepEqual([second.answer?.by, seen.length], ["agents", 3], "the next question is asked of it again");
  await session.leave();
});

test("what the second look had found before its model fell silent is not lost", async () => {
  // It names the second piece, then the agents get no answer any more.
  scripted([silence], undefined, () => "2");
  const session = await sit(takeHome()), seen = await put(session, "Dad had 1.2 liters today, and the glass is on the table.");
  await pass(13);
  assert.deepEqual([seen.answer?.by, seen.answer?.verdict.word, seen.answer?.verdict.because], ["code", "unsure", "the glass is on the table"]);
  await session.leave();
});

test("when the answer is there, nothing of that question is still running", async () => {
  /** @type {AbortSignal | undefined} */ let left;
  scripted([call("limit_watch", { request: "x" }), call("website_check_limit", { what: "drinks", amounts: [{ amount: 1.2, unit: "L" }] }), words("[8]"), words("[8]")], undefined,
    (/** @type {any} */ _, /** @type {any} */ init) => { left = init.signal; return silence(_, init); });
  const session = await sit(takeHome()), seen = await put(session, "Dad had 1.2 liters today, and the glass is on the table.");
  await pass(5); // an answer that is ready waits four seconds for the second look
  assert.deepEqual([seen.at, seen.answer?.by, seen.answer?.verdict.word, left?.aborted], [4, "agents", "under", true]);
  await session.leave();
});

test("what is open from the start waits for no second look", async () => {
  scripted([silence], undefined, () => "2");
  const session = await sit(takeHome()), seen = await put(session, "Dad had 1.2 liters today, and his thermos went round the whole table.");
  await pass(13);
  assert.deepEqual([seen.answer?.by, seen.answer?.verdict.over, seen.answer?.verdict.word, seen.answer?.verdict.because], ["code", false, "unsure", "round the whole table"]);
  await session.leave();
});
