// The oldest Safari that can open the page is 16.4 (the first with lookbehind). Its engine is tried by running tests/reader under
// Bun; what it lacks beside the newest one is tried here, in either engine.
import { gone } from "./safari-16.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { call, network, offline, scripted, takeHome, words } from "./page.mjs";
import { Models } from "../../site/reader/models.js";
import { open } from "../../site/reader/open.js";
import { Session } from "../../site/reader/session.js";

const now = () => new Date(2027, 0, 9, 20, 5), QUESTION = "Dad is up 1.5 kg since yesterday";
const sit = async (/** @type {any} */ more = {}) => new Session(await open((await takeHome()).url), { models: new Models({ languageModel: null }), now, ...more });

test("with nothing that is newer than Safari 16.4 the printed agents answer", async () => {
  assert.ok(gone.includes("any") && gone.includes("map"), `taken away: ${gone}`);
  assert.equal(AbortSignal.any, undefined);
  assert.throws(() => Promise.withResolvers(), TypeError);
  assert.throws(() => /** @type {any} */ ("a".matchAll(/a/g)).map(() => 1), TypeError);
  scripted([call("limit_watch", { request: QUESTION }), call("website_check_limit", { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "since yesterday" }), words("[9]"), words("[9]")]);
  const session = await sit();
  await session.ready();
  const answer = await session.ask(QUESTION);
  assert.deepEqual([answer.by, answer.model, answer.verdict?.over, answer.verdict?.line, answer.lines, answer.trouble], ["agents", "site", true, 9, [9, 13], null]);
  await session.leave();
});

test("the second look and a question that is stopped need nothing newer either", async () => {
  const text = "Dad had 1.2 liters today, and his thermos went round the whole table.";
  scripted([call("limit_watch", { request: text }), call("website_check_limit", { what: "drinks", amounts: [{ amount: 1.2, unit: "L" }] }), words("[8]"), words("[8]")], undefined, () => "2");
  const session = await sit(), answer = await session.ask(text);
  assert.deepEqual([answer.by, answer.verdict?.word, answer.verdict?.because], ["agents", "unsure", "his thermos went round the whole table"]);
  scripted([(/** @type {any} */ _, /** @type {any} */ init) => new Promise((_done, fail) => init.signal.addEventListener("abort", () => fail(init.signal.reason), { once: true }))]);
  const stopped = session.ask(text);
  setTimeout(() => session.stop(), 30);
  await assert.rejects(stopped, { name: "AbortError" });
  await session.leave();
});

test("when the agents cannot start at all, the printed lines and the verdict come from code, and at once", async () => {
  // Under Bun they did not start, because the address of the action module had lost its "?ink=". If a browser ever fails them in some such way, this is what a person sees.
  scripted([]);
  const session = await sit();
  await session.ready();
  const inPage = globalThis.fetch;
  globalThis.fetch = (url, init) => (String(url).endsWith("/agent-manifest.json") ? Promise.reject(new TypeError("Load failed")) : inPage(url, init)); // as Safari says it
  let answer, ms;
  try { const began = performance.now(); answer = await session.ask(QUESTION); ms = performance.now() - began; } finally { globalThis.fetch = inPage; }
  assert.deepEqual([answer.by, answer.verdict?.over, answer.verdict?.line, answer.lines], ["code", true, 9, [9, 13]]);
  assert.equal(answer.trouble, "Load failed");
  assert.ok(answer.steps.some((s) => s.did === "failed"), "and the receipt says so");
  assert.ok(ms < 4000, `${Math.round(ms)} ms: nobody waits for the twelve seconds that a silent model gets`);
  network.answer = offline;
  await session.leave();
});

/** Whether a text has a pattern with the v flag. Its end is looked for first: to try every slash as a beginning takes a minute. @param {string} text */
const hasV = (text) => [...text.matchAll(/\/[dgimsy]*v[dgimsy]*(?=\s*[.,;)\]])/g)].some(({ 0: end, index }) =>
  /(?:^\s*|[(,=:[!&|?{};]\s*)\/(?![*/])(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsy]*v[dgimsy]*$/.test(text.slice(text.lastIndexOf("\n", index) + 1, index + end.length)));

test("no file that the reader loads has syntax that Safari 16.4 cannot read", () => {
  assert.deepEqual(["const a = /[\\p{L}--[a-z]]/v;", "x.replace(/a\\/b/gv, y)", "const a = /[a-z]/u;", "// see a/v."].map(hasV), [true, true, false, false]);
  const site = new URL("../../site/", import.meta.url), found = /** @type {string[]} */ ([]);
  for (const folder of ["runtime", "sheet", "reader", "ink", "r", "ui", "door", "scan"]) for (const file of readdirSync(new URL(`${folder}/`, site)).filter((name) => /\.m?js$/.test(name))) {
    const text = readFileSync(new URL(`${folder}/${file}`, site), "utf8");
    if (/^\s*(?:import|export)\b[^;]*\bwith\s*\{\s*type\b/m.test(text)) found.push(`${folder}/${file}: import attributes (17.2)`);
    if (/\(\?(?:[ims]+(?:-[ims]*)?|-[ims]+):/.test(text)) found.push(`${folder}/${file}: a flag inside a pattern (none yet)`);
    if (hasV(text)) found.push(`${folder}/${file}: the v flag (17.0)`);
    if (/^\s*(?:await )?using \w+ =/m.test(text)) found.push(`${folder}/${file}: using`);
  }
  assert.deepEqual(found, []);
});

test("no pattern of the rules has one name for two groups, which Safari reads only from 17 on", async () => {
  const { patternsIn, questionsFor } = await import("../../site/reader/ready.js"), { answerAlone } = await import("../../site/reader/local.js");
  const { sheet } = await open((await takeHome()).url), twice = /** @type {string[]} */ ([]);
  let all = 0;
  patternsIn(() => { for (const { text } of questionsFor(/** @type {any} */ (sheet), "en")) answerAlone(text, /** @type {any} */ (sheet), { now: now() }); }, ([source]) => {
    all++;
    const names = source.split("(?<").slice(1).filter((s) => !/^[=!]/.test(s)).map((s) => s.slice(0, s.indexOf(">")));
    if (new Set(names).size < names.length) twice.push(source.slice(0, 80));
  });
  assert.ok(all > 500, `${all} patterns`);
  assert.deepEqual(twice, []);
});
