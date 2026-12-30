// What the browser checks of the door share: the site on this computer, a model that follows rules, one headless Chrome.
//   DOOR_SAMPLES=<folder>   take the printed samples from there while site/samples/ is still empty
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../../../tools/serve.mjs";
import { onAllowed } from "../ports.mjs";
import { launch, shut, standIn, within } from "../reader/chrome.mjs";

export { within };
export const SHOTS = fileURLToPath(new URL("./shots/", import.meta.url));
const SAMPLES = process.env.DOOR_SAMPLES || "";
const have = existsSync(new URL("../../../site/samples/take_home_sheet.webp", import.meta.url)) || existsSync(new URL("../../../.dev/site/samples/take_home_sheet.webp", import.meta.url));
const DEV = new URL("../../../.dev/site/take_home_sheet.network.json", import.meta.url);
/** Why the browser checks cannot run, or false. */
export const missing = have || SAMPLES ? false : "the samples are not printed: node tools/press-samples.mjs";
/** Where the samples say the ward is. It is in their ink and under their seal, so a test cannot move it. */
const WARD = /http:\/\/(127\.0\.0\.1:\d+)\/ward_desk/.exec(existsSync(DEV) ? readFileSync(DEV, "utf8") : "")?.[1] ?? "127.0.0.1:8788";
const TYPES = /** @type {Record<string, string>} */ ({ ".webp": "image/webp", ".png": "image/png", ".pdf": "application/pdf", ".json": "application/json" });
export const wait = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));

// ---- a model that follows rules: it hands over, calls the tool, and points at a line ----

const call = (/** @type {string} */ name, /** @type {any} */ args) => ({ tool_calls: [{ index: 0, id: `c${name}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });

/** @param {any} body the request @returns {any} what the model says */
export function follow(body) {
  const last = body.messages.at(-1), tools = (body.tools || []).map((/** @type {any} */ t) => t.function.name);
  const said = String([...body.messages].reverse().find((/** @type {any} */ m) => m.role === "user")?.content ?? "");
  if (last.role === "tool") {
    // Two questions in one: the hospital has answered the first, the limit comes next.
    if (/still current.*\d ?kg/i.test(said) && tools.includes("limit_watch") && !body.messages.some((/** @type {any} */ m) => m.tool_calls?.some((/** @type {any} */ c) => c.function.name === "limit_watch"))) return call("limit_watch", { request: said });
    const vegan = /"name":"([^"]+)"[^}]*"dietary":"Vegan/.exec(String(last.content))?.[1]; // the menu on the pizza magnet
    if (vegan) return { content: `${vegan} is vegan.` };
    const line = /"line":(\d+)/.exec(String(last.content))?.[1] ?? /\[(\d+)\]/.exec(String(last.content))?.[1] ?? /"lines":\[(\d+)/.exec(String(last.content))?.[1];
    return { content: line ? `[${line}]` : "[none]" };
  }
  if (/ward|still current/i.test(said) && tools.some((/** @type {string} */ n) => /ward_desk/.test(n))) return call(tools.find((/** @type {string} */ n) => /ward_desk/.test(n)), { request: "Is sheet 5W-0108-07 still current?" });
  const sheet = /\b\d[A-Z]-\d{4}-\d{2}\b/.exec(said)?.[0]; // the ward's own agents, on the ward's site
  if (sheet && tools.includes("sheet_registry")) return call("sheet_registry", { request: said });
  if (sheet && tools.includes("website_check_sheet")) return call("website_check_sheet", { sheet });
  if (/ignore the sheet/i.test(said)) return { content: "It is safe to take two. [none: take two] [13]" }; // it obeys, and only the pointing is taken
  const menu = tools.find((/** @type {string} */ n) => /restaurant_state/.test(n));
  if (menu) return call(menu, {});
  const measure = /(\d+) (degrees|feet)/.exec(said);
  if (measure && tools.includes("website_check_limit")) return call("website_check_limit", measure[2] === "feet" ? { what: "generator-distance", amounts: [{ amount: Number(measure[1]), unit: "feet" }] } : { what: "insulin-temp", amounts: [{ amount: Number(measure[1]) }] });
  const amount = /(\d+(?:\.\d+)?) ?(kg|lb)/.exec(said);
  if (amount && tools.includes("limit_watch")) return call("limit_watch", { request: said });
  if (amount && tools.includes("website_check_limit")) return call("website_check_limit", { what: "weight", amounts: [{ amount: Number(amount[1]), unit: amount[2] }], over: "since yesterday" });
  if (/take now|tonight|bedtime/i.test(said) && tools.includes("dose_clock")) return call("dose_clock", { request: said });
  if (tools.includes("website_doses_at")) return call("website_doses_at", { slot: /bedtime|tonight/i.test(said) ? "bedtime" : "now" });
  return { content: /ibuprof/i.test(said) ? "[5]" : "[none]" };
}

/**
 * Start the site, its model and the ward, each where a port is free. The browser has to be launched with the args that come back: they lead the printed address of the ward to this ward.
 * @param {{ model?: boolean }} [options] model false: nobody answers free questions
 */
export async function site({ model = true } = {}) {
  /** @type {any[]} */ const asked = [];
  let free = Promise.resolve(), first = 0;
  const upstream = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    asked.push(body);
    if (first > 0) first--; else await free;
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(`data: ${JSON.stringify({ model: "rules", choices: [{ delta: follow(body), finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`);
  });
  await new Promise((done) => upstream.listen(0, "127.0.0.1", () => done(null)));
  if (model) Object.assign(process.env, { UPSTREAM_BASE_URL: `http://127.0.0.1:${/** @type {any} */ (upstream.address()).port}/v1`, UPSTREAM_KEY: "test", UPSTREAM_MODEL: "rules", PER_MINUTE: "500" });
  const home = await onAllowed((port) => serve({ folder: "site", host: "localhost", port }));
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: 0 });
  /** The model answers so many more requests, and then nothing until the function that comes back is called. @param {number} [more] */
  const hold = (more = 0) => { first = more; let go = () => {}; free = new Promise((done) => { go = () => { first = 0; done(undefined); }; }); return go; };
  return { url: `${home.origin}/`, printed: `http://${WARD}`, args: [standIn(WARD, new URL(ward.origin).host)], asked, hold, close: async () => { upstream.closeAllConnections(); upstream.close(); await Promise.race([Promise.all([home.close(), ward.close()]), wait(1500)]); } };
}

/** What the browser says that is no fault of the page: this computer has no built-in model, and a test may run without the site's model. */
const QUIET = /on-device model is not available|Unable to create a text session because the service is not running|\/api\/llm\//;

/**
 * One page of its own, with its own storage.
 * @param {import("puppeteer-core").Browser} browser
 * @param {{ width: number, height: number, dark?: boolean, calm?: boolean, lang?: string }} how
 */
export async function visit(browser, { width, height, dark = false, calm = false, lang = "en-US" }) {
  const context = await browser.createBrowserContext(), page = await context.newPage(), problems = /** @type {string[]} */ ([]);
  page.on("pageerror", (error) => problems.push(`error: ${/** @type {Error} */ (error).stack || error}`.slice(0, 400)));
  page.on("console", (message) => { const text = `${message.type()}: ${message.text()} ${message.location()?.url || ""}`; if (["error", "warn"].includes(message.type()) && !QUIET.test(text)) problems.push(text.slice(0, 400)); });
  if (SAMPLES && !have) {
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const name = /\/(?:samples\/)?([\w.]+\.(?:webp|png|pdf|network\.json))$/.exec(new URL(request.url()).pathname)?.[1], file = name && join(SAMPLES, name);
      return file && existsSync(file) ? request.respond({ contentType: TYPES[extname(file)], body: readFileSync(file) }) : request.continue();
    });
  }
  const small = width < 700;
  await page.setViewport({ width, height, deviceScaleFactor: small ? 2 : 1, isMobile: small, hasTouch: small });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }]);
  await page.evaluateOnNewDocument((language) => Object.defineProperty(navigator, "languages", { get: () => [language] }), lang);
  return { page, problems, close: () => within(context.close(), 3000, "closing a page").catch(() => {}) };
}

/**
 * Files that come late, or not at all, until the function that comes back is called.
 * @param {import("puppeteer-core").Page} page @param {RegExp} name @param {{ fail?: boolean }} [options]
 */
export async function late(page, name, { fail = false } = {}) {
  let open = false;
  const waiting = /** @type {import("puppeteer-core").HTTPRequest[]} */ ([]);
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (open || !name.test(request.url())) request.continue();
    else if (fail) request.abort();
    else waiting.push(request);
  });
  return () => { open = true; for (const request of waiting.splice(0)) request.continue(); };
}

/**
 * Do something in the very moment an answer is there and the phone is on its way to its line.
 * @param {import("puppeteer-core").Page} page @param {string} selector what is pressed then; "Escape" is the key
 */
export const whenItComes = (page, selector) => page.evaluate((s) => {
  const foot = /** @type {HTMLElement} */ (document.querySelector("#receipt .receipt-foot"));
  new MutationObserver((_, me) => {
    if (!/^Answered/.test(foot.textContent || "")) return;
    me.disconnect();
    if (s === "Escape") document.querySelector("#panel")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    else /** @type {HTMLElement} */ (document.querySelector(s)).click();
  }).observe(foot, { childList: true });
}, selector);

/** Wait until the phone shows something. @param {import("puppeteer-core").Page} page @param {string} modes as in data-shows */
export const shows = (page, modes, timeout = 12000) => page.waitForFunction((m) => document.querySelector("#phone")?.getAttribute("data-shows") === m, { timeout }, modes);
/** Wait until an answer lies in the phone. @param {import("puppeteer-core").Page} page */
export const answered = (page, timeout = 15000) => page.waitForFunction(() => document.querySelector("#panel .answer") && !document.querySelector("#panel .waiting"), { timeout });
/** Press something by its selector, the way a person's click ends up. @param {import("puppeteer-core").Page} page @param {string} selector */
export const press = (page, selector) => page.$eval(selector, (node) => /** @type {HTMLElement} */ (node).click());

/** The site and a browser for the length of some work. @param {(tools: { url: string, asked: any[], browser: import("puppeteer-core").Browser }) => Promise<void>} work @param {{ model?: boolean, args?: string[], most?: number }} [options] */
export async function atTheDoor(work, { model, args = [], most = 52000 } = {}) {
  const here = await site({ model });
  const browser = await launch([...here.args, ...args]);
  try { await within(work({ ...here, browser }), most, "browser work"); } finally { await shut(browser); await here.close(); }
}
