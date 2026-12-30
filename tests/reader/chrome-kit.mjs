// The kit of the browser tests. The whole way in a real browser: ink text -> the challenge's runtime -> the site's own route ->
// a scripted model on this computer. Then again with the network cut.
import { before, after } from "node:test";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { serve } from "../../tools/serve.mjs";
import { press, pressSlip } from "../../site/ink/ink.js";
import { makeKey, sealer } from "../../site/ink/seal.js";
import { LOOK, WEIGH } from "../../site/reader/openings.js";

// Two files use this kit and may run side by side.
export const PORT = process.argv[1]?.includes("partner") ? 8835 : 8831;
const HOME = `http://localhost:${PORT}`;
export const HOME_URL = HOME;
export const WARD = `http://127.0.0.1:${PORT + 1}`;
export const path = (name) => fileURLToPath(new URL(`../../${name}`, import.meta.url));
const read = (name) => readFileSync(path(name), "utf8");
export const json = (name) => JSON.parse(read(name));

/** @type {any} */ let browser, home, ward, upstream;
/** @type {any} */ export let seal;
export const inks = {};
let script = [];
/** What the model says next. @param {any[]} answers */
export const play = (answers) => { script = answers; };
export const asked = [];

export const call = (name, args = {}) => ({ tool_calls: [{ index: 0, id: `c${asked.length}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
export const words = (content) => ({ content });

before(async () => {
  upstream = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks)), look = [LOOK, WEIGH].some((opening) => body.messages[0].content.startsWith(opening)); // the second look runs beside the agents and is not in the script
    if (!look) asked.push(body);
    const delta = look ? words("OK") : script.shift() ?? words("(the script is over)");
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(`data: ${JSON.stringify({ model: "script", choices: [{ delta }] })}\n\ndata: [DONE]\n\n`);
  });
  await new Promise((done) => upstream.listen(0, "127.0.0.1", done));
  Object.assign(process.env, { UPSTREAM_BASE_URL: `http://127.0.0.1:${upstream.address().port}/v1`, UPSTREAM_KEY: "test", UPSTREAM_MODEL: "script", PER_MINUTE: "500" });
  home = await serve({ folder: "site", host: "localhost", port: PORT });
  ward = await serve({ folder: "ward", host: "127.0.0.1", port: PORT + 1 });
  seal = await sealer((await makeKey()).seed);
  const local = JSON.parse(JSON.stringify(json("samples/take_home_sheet.network.json")).replaceAll("https://marrow-point-general.vercel.app", WARD));
  inks.takeHome = await press(local, { name: "take_home_sheet", seal, home: HOME });
  inks.storm = await press(json("samples/storm_sheet.network.json"), { name: "storm_sheet", seal, home: HOME });
  inks.pizza = await press(json("samples/little_oven_pizza.network.json"), { name: "little_oven_pizza", copies: json("samples/little_oven_pizza.copies.json"), home: HOME });
  inks.slip = await pressSlip("Han-jun Park", inks.takeHome.digest, { home: HOME });
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
});
after(async () => {
  await browser?.close();
  await home?.close(); await ward?.close();
  upstream?.closeAllConnections(); upstream?.close();
});

/** The reader's own page the way a phone meets it the second time: every file comes from what the first visit kept. */
export async function secondVisit() {
  const tab = await browser.newPage();
  await tab.goto(`${HOME}/r/`, { waitUntil: "load" });
  await tab.waitForFunction(async () => !!navigator.serviceWorker.controller && !!(await (await caches.open("reader-current")).match("/name")), { timeout: 30000, polling: 200 });
  await tab.reload({ waitUntil: "load" });
  return tab;
}

/** A file of this site opened by itself, so under the site's real policy and with nothing else on the page, and the reader's modules on it. */
export async function page() {
  const tab = await browser.newPage();
  const out = [], troubles = [];
  await tab.setRequestInterception(true);
  tab.on("request", (request) => {
    const url = new URL(request.url());
    out.push(request.url());
    if (url.pathname === "/favicon.ico") return request.respond({ status: 204 });
    if (request.url() === `${HOME}/reader-test/fake.js`) return request.respond({ contentType: "text/javascript", body: read("tests/reader/fake-language-model.mjs") });
    if (url.href === `${WARD}/paper-keys.json`) return request.respond({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ keys: [{ key: Buffer.from(seal.publicKey).toString("hex"), name: "Marrow Point General", from: "2027-01-01" }] }) });
    return request.continue();
  });
  tab.on("pageerror", (error) => troubles.push(error.message));
  tab.on("console", (message) => { if (message.type() === "error" && !/ERR_INTERNET_DISCONNECTED/.test(message.text())) troubles.push(message.text()); });
  await tab.goto(`${HOME}/config.js`);
  await tab.evaluate(async () => {
    const [{ open }, { Session }, { Models }] = await Promise.all([import("/reader/open.js"), import("/reader/session.js"), import("/reader/models.js")]);
    const w = /** @type {any} */ (window);
    w.sit = async (input, lang, say = {}) => {
      const opened = await open(input);
      w.cards = []; w.dialled = []; w.first = 0;
      w.session = new Session(opened, {
        lang, models: w.models || new Models(), now: () => new Date(2027, 0, 9, 20, 5),
        ask: { consent: async (i) => { w.cards.push({ host: i.peerOrigin, text: i.requestText }); return say.consent || "decline"; }, confirm: async () => !!say.confirm, dial: (tel) => w.dialled.push(tel) },
      });
      await w.session.ready();
      return { name: opened.name, digest: opened.digest, networkText: opened.networkText, lines: opened.sheet?.lines.length ?? null };
    };
    w.ask = async (text) => {
      const began = performance.now();
      let verdictAt = null;
      w.session.addEventListener("verdict", () => { verdictAt ??= Math.round(performance.now() - began); });
      return { ...(await w.session.ask(text)), verdictAt, took: Math.round(performance.now() - began) };
    };
  });
  return { tab, out, troubles };
}
export const sit = (tab, ink, lang = "en", say = {}) => tab.evaluate((i, l, s) => /** @type {any} */ (window).sit(i, l, s), ink, lang, say);
export const ask = (tab, text) => tab.evaluate((t) => /** @type {any} */ (window).ask(t), text);
export const trail = (answer) => answer.steps.map((s) => `${s.who} ${s.did}`);
