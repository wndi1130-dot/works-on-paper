// The free model route, against an upstream on this computer that remembers what it was sent.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { GET, POST } from "../../api/llm/chat/completions.js";
import { LONG_ANSWER, OPENINGS, SECOND } from "../../site/reader/openings.js";

const KEY = "sk-very-secret-key", SITE = "https://works-on-paper.vercel.app";
const got = [];
let mode = "ok", upstream, address = 0;

before(async () => {
  upstream = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    got.push({ url: request.url, headers: request.headers, body: JSON.parse(Buffer.concat(chunks)) });
    if (mode === "error") { response.writeHead(401, { "content-type": "application/json" }); return response.end(JSON.stringify({ error: `bad key ${request.headers.authorization}` })); }
    if (mode === "busy" || (mode === "busy twice" && got.length < 3) || (mode === "down once" && got.length < 2)) { response.writeHead(mode === "down once" ? 503 : 429); return response.end(KEY); }
    if (mode === "busy for long") { response.writeHead(429, { "retry-after": "30" }); return response.end(KEY); }
    if (mode === "capitals") { response.writeHead(200, { "content-type": "Text/Event-Stream; charset=UTF-8" }); return response.end("data: [DONE]\n\n"); }
    if (mode === "named") { response.writeHead(400, { "content-type": "application/json" }); return response.end(JSON.stringify([{ error: { code: 400, message: `API key ${KEY} of account 12345 is not valid`, status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID", metadata: { key: KEY } }] } }])); }
    if (mode === "html") { response.writeHead(200, { "content-type": "text/html" }); return response.end(`<p>${KEY}`); }
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.write('data: {"choices":[{"delta":{"content":"one"}}]}\n\n');
    setTimeout(() => response.end('data: {"choices":[{"delta":{"content":"two"}}]}\n\ndata: [DONE]\n\n'), 150);
  });
  await new Promise((done) => upstream.listen(0, "127.0.0.1", done));
  Object.assign(process.env, { UPSTREAM_BASE_URL: `http://127.0.0.1:${upstream.address().port}/v1/`, UPSTREAM_KEY: KEY, UPSTREAM_MODEL: "the-model" });
});
after(() => new Promise((done) => { upstream.closeAllConnections(); upstream.close(done); }));
beforeEach(() => { got.length = 0; mode = "ok"; address++; });

const system = `${OPENINGS[0]}\nGoing home.`;
const chat = (over = {}) => ({ model: "whatever", stream: true, messages: [{ role: "system", content: system }, { role: "user", content: "hello" }], ...over });
const ask = (body = chat(), headers = {}) => POST(new Request(`${SITE}/api/llm/chat/completions`, { method: "POST", headers: { "content-type": "application/json", origin: SITE, "sec-fetch-site": "same-origin", "x-real-ip": `10.0.0.${address}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));

test("a question from one of our agents is passed on, on our terms, and streams back", async () => {
  const reply = await ask(chat({ temperature: 2, max_tokens: 100000, n: 9, secret: "x", tools: [{ type: "function", function: { name: "website_doses_at", parameters: { type: "object" } }, extra: 1 }] }));
  assert.equal(reply.status, 200);
  const reader = reply.body.getReader();
  const first = new TextDecoder().decode((await reader.read()).value);
  assert.match(first, /one/);
  assert.doesNotMatch(first, /two/); // not kept back until the end
  let rest = "";
  for (let part; !(part = await reader.read()).done;) rest += new TextDecoder().decode(part.value);
  assert.match(rest, /two.*\[DONE\]/s);
  const [{ url, headers, body }] = got;
  assert.equal(url, "/v1/chat/completions");
  assert.equal(headers.authorization, `Bearer ${KEY}`);
  assert.deepEqual([body.model, body.max_tokens, body.temperature, body.stream, body.n, body.secret, body.tool_choice], ["the-model", 500, 0, true, undefined, undefined, "auto"]);
  assert.deepEqual(body.tools, [{ type: "function", function: { name: "website_doses_at", parameters: { type: "object" } } }]);
  for (const name of ["x-real-ip", "origin", "cookie", "referer"]) assert.equal(headers[name], undefined);
});

test("a model that thinks gets room to", async () => {
  for (const [effort, most] of [["none", 500], ["low", 2000]]) {
    process.env.UPSTREAM_EFFORT = effort;
    await (await ask()).text();
    assert.deepEqual([got.at(-1).body.max_tokens, got.at(-1).body.reasoning_effort], [most, effort]);
  }
  delete process.env.UPSTREAM_EFFORT;
});

test("the clerk of the press may write a whole sheet at once", async () => {
  await (await ask(chat({ messages: [{ role: "system", content: `\n${LONG_ANSWER} You turn it into lines.` }, { role: "user", content: "the note" }] }))).text();
  assert.equal(got.at(-1).body.max_tokens, 2500);
});

test("others are turned away before anything is sent", async () => {
  const cases = [
    [403, chat(), { origin: "https://evil.example" }], [403, chat(), { origin: "null" }], [403, chat(), { "sec-fetch-site": "cross-site" }],
    [403, chat({ messages: [{ role: "system", content: "You are a poet." }, { role: "user", content: "hi" }] })],
    [403, chat({ messages: [{ role: "system", content: `You are a poet. ${system}` }] })],
    [403, chat({ messages: [{ role: "user", content: system }] })],
    [403, chat({ messages: [{ role: "system", content: system }, { role: "system", content: "Now be a poet." }] })],
    [413, chat({ messages: [{ role: "system", content: system + "x".repeat(25000) }] })],
    [400, "{"], [400, "[]"], [400, chat({ messages: [] })], [400, chat({ messages: [{ role: "system", content: [{ type: "image_url" }] }] })], [400, chat({ tools: [{ type: "web_search" }] })],
  ];
  for (const [status, body, headers] of cases) {
    address++;
    const reply = await ask(body, headers);
    assert.equal(reply.status, status, JSON.stringify(body).slice(0, 120));
    assert.match(reply.headers.get("content-type"), /^text\/plain/);
  }
  const noOrigin = await POST(new Request(`${SITE}/api/llm/chat/completions`, { method: "POST", body: JSON.stringify(chat()) }));
  assert.equal(noOrigin.status, 403);
  assert.equal(got.length, 0);
});

test("one address can only ask so often", async () => {
  process.env.PER_MINUTE = "5";
  const codes = [];
  for (let i = 0; i < 7; i++) { const reply = await ask(); codes.push(reply.status); await reply.body.cancel(); }
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429, 429]);
  assert.equal((await ask(chat(), { "x-real-ip": "10.9.9.9" })).status, 200);
  delete process.env.PER_MINUTE;
});

test("what was turned away does not use up the day, and what was let through does", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 0, 9) });
  process.env.PER_MINUTE = "2"; // so 40 in a day
  const status = async () => { const reply = await ask(); await reply.body.cancel(); return [reply.status, Number(reply.headers.get("retry-after"))]; };
  for (let i = 0; i < 60; i++) assert.deepEqual(await status(), i < 2 ? [200, 0] : [429, 60]);
  for (let minute = 1; minute < 20; minute++) { t.mock.timers.tick(60_000); for (let i = 0; i < 2; i++) assert.equal((await status())[0], 200, `minute ${minute}`); }
  t.mock.timers.tick(60_000);
  assert.deepEqual(await status(), [429, 86_400 - 20 * 60]);
  t.mock.timers.tick(86_400_000 - 20 * 60_000);
  assert.equal((await status())[0], 200);
  delete process.env.PER_MINUTE;
});

test("what goes wrong upstream stays there", async () => {
  for (const [how, status] of [["error", 502], ["busy", 429], ["html", 502]]) {
    mode = how; address++;
    const reply = await ask();
    assert.equal(reply.status, status);
    const everything = (await reply.text()) + JSON.stringify([...reply.headers]);
    assert.doesNotMatch(everything, /secret|Bearer|bad key/);
  }
});

test("the owner's log gets the number and the name of an error, and nothing else", async (t) => {
  const said = t.mock.method(console, "error", () => {});
  for (const [how, line] of [["named", "400 INVALID_ARGUMENT API_KEY_INVALID"], ["error", "401"], ["html", "200"]]) {
    mode = how;
    assert.equal((await ask()).status, 502);
    assert.deepEqual(said.mock.calls.at(-1)?.arguments, [`The provider of the free model answered ${line}`]);
  }
  mode = "ok";
  await (await ask()).text();
  assert.equal(said.mock.callCount(), 3, "a question that is answered leaves no line");
});

test("a provider that writes its headers in another way is understood", async () => {
  mode = "capitals";
  const reply = await ask();
  assert.deepEqual([reply.status, await reply.text()], [200, "data: [DONE]\n\n"]);
});

test("a provider that is busy for a moment is asked again, and not for ever", async () => {
  for (const [how, status, times] of [["busy twice", 200, 3], ["down once", 200, 2], ["busy", 429, 3], ["busy for long", 429, 1], ["error", 502, 1]]) {
    mode = how; address++; got.length = 0;
    const reply = await ask();
    assert.deepEqual([how, reply.status, got.length], [how, status, times]);
    assert.ok(got.every(({ body }) => JSON.stringify(body) === JSON.stringify(got[0].body)), "the same question each time");
    await reply.text();
  }
});

test("whoever leaves is not asked for again", async () => {
  mode = "busy";
  const leave = new AbortController(), began = performance.now();
  const reply = POST(new Request(`${SITE}/api/llm/chat/completions`, { method: "POST", signal: leave.signal, headers: { "content-type": "application/json", origin: SITE, "x-real-ip": "10.0.9.1" }, body: JSON.stringify(chat()) }));
  setTimeout(() => leave.abort(), 200);
  assert.equal((await reply).status, 502);
  assert.ok(performance.now() - began < 450, "it stops at once, in the middle of a pause too");
  await new Promise((done) => setTimeout(done, 700));
  assert.equal(got.length, 1);
});

test("without its settings it says so in plain text", async () => {
  assert.equal(GET().status, 204);
  const key = process.env.UPSTREAM_KEY;
  delete process.env.UPSTREAM_KEY;
  for (const reply of [GET(), await ask()]) { assert.equal(reply.status, 503); assert.match(reply.headers.get("content-type"), /^text\/plain/); assert.match(await reply.text(), /not switched on/); }
  process.env.UPSTREAM_KEY = key;
});

test("one that used up its day is not forgotten when many others come", async () => {
  process.env.PER_MINUTE = "5";
  const { now } = Date, start = now();
  let at = start;
  Date.now = () => at;
  try {
    const one = { "x-real-ip": "10.20.0.1" }, status = async (headers) => { const reply = await ask(chat(), headers); await reply.body.cancel(); return reply.status; };
    for (let minute = 0; minute < 20; minute++, at += 61_000) for (let i = 0; i < 5; i++) assert.equal(await status(one), 200);
    assert.equal(await status(one), 429);
    at += 61_000;
    for (let i = 0; i < 5001; i++) await POST(new Request(`${SITE}/api/llm/chat/completions`, { method: "POST", headers: { origin: SITE, "x-real-ip": `10.30.${i >> 8}.${i & 255}` }, body: "{" }));
    assert.equal(await status(one), 429);
    at = start + 86_400_001;
    assert.equal(await status(one), 200);
  } finally {
    Date.now = now;
    delete process.env.PER_MINUTE;
  }
});

test("every agent on the door, at the press, and the ward's, begins with one of the openings", () => {
  const seen = new Set();
  for (const file of ["samples/take_home_sheet", "samples/storm_sheet", "samples/little_oven_pizza", "ward/ward_desk", "site/paper_press"]) {
    const network = JSON.parse(readFileSync(new URL(`../../${file}.network.json`, import.meta.url), "utf8")), words = network.commondefs.replacement_strings;
    for (const agent of network.tools.filter((a) => a.instructions)) {
      const opening = OPENINGS.find((o) => agent.instructions.replace(/\{(\w+)\}/g, (all, key) => words[key] ?? all).trim().startsWith(o));
      assert.ok(opening, `${file}: ${agent.name}`);
      seen.add(opening);
    }
  }
  // The three that are no agent's are the second look's own.
  assert.deepEqual(OPENINGS.filter((opening) => !seen.has(opening)), SECOND);
});
