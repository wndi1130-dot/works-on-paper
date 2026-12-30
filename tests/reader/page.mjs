// Lets the reader's modules run in Node as if they were on a page at http://localhost:8787:
// an address for the page, a fetch that reaches nothing unless a test says so, and imports by
// address (the runtime loads the action module that way) read from site/.
import * as modules from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { press, pressSlip } from "../../site/ink/ink.js";
import { makeKey, sealer } from "../../site/ink/seal.js";
import { LOOK, WEIGH } from "../../site/reader/openings.js";

export const ORIGIN = "http://localhost:8787";
const SITE = new URL("../../site/", import.meta.url).href;

/** The file behind an address of the page. @param {string} address */
const onSite = (address) => SITE + address.slice(ORIGIN.length + 1);
// Bun has no registerHooks. Its plugins do the same, and with them these tests also run in the engine that Safari uses.
// A plugin gives a path, and fileURLToPath leaves out what stands behind the question mark. It is put back here: actions.js reads there
// which sheet it works for, and without it no printed agent gets a tool. A browser keeps it in import.meta.url.
if (modules.registerHooks) modules.registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith(`${ORIGIN}/`) ? onSite(specifier) : specifier, context);
  },
});
else {
  /** @type {any} */ (globalThis).Bun.plugin({ name: "the page's own address", setup(/** @type {any} */ build) { build.onResolve({ filter: /^\/\/localhost:8787\//, namespace: "http" }, (/** @type {{ path: string }} */ { path }) => { const file = new URL(onSite(`http:${path}`)); return { path: fileURLToPath(file) + file.search }; }); } });
  // node:test lets a test run as long as it needs, Bun ends it after five seconds. Some here wait on purpose for as long as a person would.
  (await import(/** @type {any} */ ("bun:test"))).setDefaultTimeout(60_000);
}
globalThis.location = /** @type {any} */ ({ origin: ORIGIN, href: `${ORIGIN}/r/`, hostname: "localhost", protocol: "http:" });

/** Everything that would have left the page. Tests read it to prove that nothing did. */
export const network = { /** @type {string[]} */ asked: [], /** @type {(url: string, init: any) => Promise<Response>} */ answer: async () => { throw new TypeError("Failed to fetch"); } };
export const offline = async () => { throw new TypeError("Failed to fetch"); };
globalThis.fetch = async (input, init) => { const url = String(input?.url || input); network.asked.push(url); return network.answer(url, init); };

export const sample = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.json`, import.meta.url), "utf8"));
const seal = await sealer((await makeKey()).seed);
export const issuerKey = Buffer.from(seal.publicKey).toString("hex");
export const sealed = (value, name) => press(value, { name, seal });
export const slipFor = (digest, person = "Han-jun Park") => pressSlip(person, digest);
export const takeHome = () => sealed(sample("take_home_sheet.network"), "take_home_sheet");
export const storm = () => sealed(sample("storm_sheet.network"), "storm_sheet");
export const pizza = () => press(sample("little_oven_pizza.network"), { name: "little_oven_pizza", copies: sample("little_oven_pizza.copies") });

// ---- a model that follows a script ----------------------------------------------------------------

export const call = (name, args = {}) => ({ tool_calls: [{ index: 0, id: `c${Math.random()}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
export const words = (content) => ({ content });
export const stream = (delta) => new Response(`data: ${JSON.stringify({ model: "script", choices: [{ delta, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`, { headers: { "content-type": "text/event-stream" } });

/** Is this the second look, and no agent? @param {any} body */
export const isLook = (body) => [LOOK, WEIGH].some((opening) => body.messages[0].content.startsWith(opening));

/**
 * Stand in for the site's model. Each entry answers one call, in order; a function gets the request.
 * The second look runs beside the agents, so it is not in the script: `look` answers it, and finds nothing when it is not given.
 * @param {(object | ((body: any) => any))[]} script
 * @returns {any[] & { looks: any[] }} what the agents were sent, and in looks what the second look was
 */
export function scripted(script, more = async () => { throw new TypeError("Failed to fetch"); }, look = /** @type {(body: any, init?: any) => any} */ (() => "OK")) {
  const seen = Object.assign(/** @type {any[]} */ ([]), { looks: /** @type {any[]} */ ([]) });
  network.asked.length = 0;
  network.answer = async (url, init) => {
    if (!url.endsWith("/api/llm/chat/completions")) return more(url, init);
    if (!init?.method) return new Response(null, { status: 204 });
    const body = JSON.parse(init.body);
    if (isLook(body)) { seen.looks.push(body); const said = await look(body, init); return said instanceof Response ? said : stream(words(said)); }
    seen.push(body);
    const next = script[seen.length - 1];
    if (next === undefined) throw new Error(`The script has ${script.length} answers and was asked for one more.`);
    const delta = typeof next === "function" ? await next(body, init) : next;
    return delta instanceof Response ? delta : stream(delta);
  };
  return seen;
}
