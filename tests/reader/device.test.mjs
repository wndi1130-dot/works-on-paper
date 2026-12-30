import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { network, offline, ORIGIN, takeHome } from "./page.mjs";
import { FakeLanguageModel } from "./fake-language-model.mjs";
import { deviceState, serveDevice, toDelta, toPrompt } from "../../site/reader/device.js";
import { Models } from "../../site/reader/models.js";
import { open } from "../../site/reader/open.js";
import { Session } from "../../site/reader/session.js";

beforeEach(() => { network.asked.length = 0; network.answer = offline; });
const tool = (name) => ({ type: "function", function: { name, description: `Does ${name}.`, parameters: { type: "object", properties: { a: { type: "number", minimum: 1, "x-ui": 1 } }, required: ["a"], additionalProperties: false } } });

test("a request becomes a prompt and a schema with one call or one answer", () => {
  const messages = [{ role: "system", content: "Sys." }, { role: "user", content: "Hi" }, { role: "assistant", content: null, tool_calls: [{ function: { name: "one", arguments: '{"a":1}' } }] }, { role: "tool", name: "one", content: '{"line":9}' }];
  const { system, prompt, schema, names } = toPrompt({ messages, tools: [tool("one"), tool("two")] });
  assert.equal(system, "Sys.");
  assert.match(prompt, /The person wrote: Hi\n\nYou used one with \{"a":1\}\n\nResult of one: \{"line":9\}/);
  assert.deepEqual(names, ["one", "two"]);
  assert.equal(schema.anyOf.length, 3);
  assert.deepEqual(schema.anyOf[0].properties.arguments, { type: "object", properties: { a: { type: "number" } }, required: ["a"], additionalProperties: false });
  // A tool used twice for one question is not offered a third time. A new question starts again.
  messages.push(messages[2], messages[3]);
  assert.deepEqual(toPrompt({ messages, tools: [tool("one"), tool("two")] }).names, ["two"]);
  assert.deepEqual(toPrompt({ messages: [...messages, { role: "user", content: "And?" }], tools: [tool("one")] }).names, ["one"]);
  assert.deepEqual(toPrompt({ messages, tools: [] }).schema.required, ["answer"]);
  // A tool that says little about its arguments still takes an object.
  const bare = (parameters) => toPrompt({ messages: [], tools: [{ type: "function", function: { name: "x", parameters } }] }).schema.anyOf[0].properties.arguments;
  assert.deepEqual([bare(undefined).type, bare({}).type, bare({ properties: { q: { properties: { r: {} } } } }).properties.q.type], ["object", "object", "object"]);
});

test("only a known call or an answer is passed on", () => {
  assert.deepEqual(toDelta('{"answer":"Hello."}', []), { content: "Hello." });
  assert.equal(toDelta('{"tool":"x","arguments":{"a":1}}', ["x"]).tool_calls[0].function.arguments, '{"a":1}');
  for (const text of ["no json", '{"tool":"y","arguments":{}}', "{}", '{"answer":5}']) assert.equal(toDelta(text, ["x"]), null, text);
});

test("nothing is downloaded, and nothing answers when there is no model", async () => {
  const model = new FakeLanguageModel(() => "{}");
  assert.equal(await deviceState(null), "unavailable");
  model.state = "downloadable";
  const stop = serveDevice(ORIGIN, { model });
  assert.equal((await fetch(`${ORIGIN}/device/llm/chat/completions`, { method: "POST", body: "{}" })).status, 503);
  assert.equal(model.made, 0);
  assert.deepEqual(await new Models({ languageModel: model }).order(), []);
  stop();
});

test("with no network the printed agents run on the device", async () => {
  const model = new FakeLanguageModel((prompt, schema) => {
    const tools = (schema.anyOf || []).flatMap((one) => one.properties.tool?.enum || []);
    if (tools.includes("limit_watch") && !/Result of limit_watch/.test(prompt)) return { tool: "limit_watch", arguments: { request: "up 1.5 kg since yesterday" } };
    if (tools.includes("website_check_limit") && !/Result of website_check_limit/.test(prompt)) return { tool: "website_check_limit", arguments: { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "since yesterday" } };
    return { answer: "[9]" };
  });
  const session = new Session(await open((await takeHome()).url), { models: new Models({ languageModel: model }) });
  const answer = await session.ask("Dad is up 1.5 kg since yesterday");
  assert.deepEqual([answer.by, answer.model, answer.words, answer.verdict.over, answer.lines], ["agents", "device", null, true, [9, 13]]);
  assert.ok(network.asked.every((url) => url.startsWith(`${ORIGIN}/`)), network.asked.join());
  assert.equal(model.open, 0, "every session of the model was closed");
  await session.leave();
});

test("more agents than sessions are kept: none is closed while it is being copied", async () => {
  const model = new FakeLanguageModel(() => ({ answer: "ok" })), stop = serveDevice(ORIGIN, { model });
  const ask = (/** @type {string} */ system, /** @type {any} */ init = {}) => fetch(`${ORIGIN}/device/llm/chat/completions`, { method: "POST", body: JSON.stringify({ messages: [{ role: "system", content: system }, { role: "user", content: "Hi" }] }), ...init });
  // Seven at once; a session that was closed cannot be copied any more.
  assert.deepEqual((await Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => ask(`Agent ${n}`)))).map((r) => r.status), Array(7).fill(200));
  assert.deepEqual([model.made, model.open], [7, 4]);
  // The one used last stays the longest.
  for (const n of [4, 8, 4]) assert.equal((await ask(`Agent ${n}`)).status, 200);
  assert.equal(model.made, 8);
  // One that could not be made is not kept, and the next one with the same words is not lost with it.
  model.failing = 1;
  assert.deepEqual((await Promise.all([ask("Agent 9"), ask("Agent 9")])).map((r) => r.status), [502, 502]);
  assert.equal((await ask("Agent 9")).status, 200);
  // Whoever leaves does not wait for the instructions to be read, and starts nothing when he had left before.
  model.slow = 400;
  const leave = new AbortController(), began = performance.now();
  setTimeout(() => leave.abort(new Error("left")), 20);
  await assert.rejects(ask("Agent 10", { signal: leave.signal }), /left/);
  assert.ok(performance.now() - began < 300);
  const { made } = model;
  await assert.rejects(ask("Agent 11", { signal: leave.signal }), /left/);
  assert.equal(model.made, made);
  stop();
  await new Promise((done) => setTimeout(done, 500));
  assert.equal(model.open, 0);
});

test("what the site said before a failure does not count after it", async () => {
  /** @type {((reply: Response) => void)[]} */ const waiting = [];
  network.answer = () => new Promise((done) => waiting.push(done));
  const yes = () => new Response(null, { status: 204 }), models = new Models({ languageModel: null });
  const early = models.current();
  await new Promise((done) => setTimeout(done, 5));
  models.failed("site", 60_000); // another question had waited for a minute
  waiting[0](yes());
  await early;
  assert.equal(await models.current(), "none");
  assert.equal(waiting.length, 1);
});

test("models: a key is used, never shown, and forgotten; no silent change of address", async () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  network.answer = async () => new Response(null, { status: 204 });
  const models = new Models({ languageModel: null });
  assert.equal(await models.current(), "site");
  models.saveKey({ key: " sk-1 ", model: "m", router: "https://api.example/v1" });
  assert.deepEqual(await models.order(), ["own"]); // the site's model does not step in for the visitor's own
  assert.deepEqual(models.engineOptions("own"), { byokKey: "sk-1", modelOverride: "m", routerOverride: "https://api.example/v1" });
  assert.doesNotMatch(JSON.stringify(await models.status()), /sk-1/);
  assert.equal(await new Models({ languageModel: null }).current(), "own"); // still there on the next visit
  models.forgetKey();
  assert.doesNotMatch(JSON.stringify([...kept.values()]), /sk-1/);
  assert.equal(await models.current(), "site");
  models.failed("site");
  assert.equal(await models.current(), "none");
  models.use("none");
  assert.deepEqual(await models.order(), []);
  for (const key of [" ", null, undefined]) assert.throws(() => models.saveKey(/** @type {any} */ ({ key, model: null })), RangeError);
  globalThis.LanguageModel = new FakeLanguageModel(() => "{}");
  assert.deepEqual([await new Models({ languageModel: null }).order(), (await new Models().order()).at(-1)], [["site"], "device"]); // null switches it off
  delete globalThis.LanguageModel;
});
