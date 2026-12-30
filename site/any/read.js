// Read a network the way any other site would: the manifest first, then the network with exactly that name.
// The browser asks the site directly, without cookies and without saying where the question comes from.
import { parseHocon } from "../runtime/hocon.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";

const PATIENCE = 12_000;
const MOST = 2_000_000; // characters of any one file
const LONGEST = 2000; // characters of an address
const NAME = /^(?!\.{1,2}$)[A-Za-z0-9_.-]{1,64}$/; // a dot or two alone would be a folder in an address

/** @typedef {{ name: string, text: string, site: string }} Found the network as JSON text, and where it lives ("" when that is not known) */

/** What went wrong, in words for the person. `names` are the networks they may pick from, `see` is a file they can open themselves. */
export class ReadError extends Error {
  /** @param {string} code @param {string} message @param {{ names?: string[], see?: string, base?: string }} [more] */
  constructor(code, message, { names = [], see = "", base = "" } = {}) {
    super(message);
    this.name = "ReadError";
    this.code = code;
    this.names = names;
    this.see = see;
    this.base = base;
  }
}

const hostOf = (/** @type {string} */ base) => base.replace(/^https?:\/\//, "");

/**
 * "https://their.site/shop/their_network" is the network their_network of the site https://their.site/shop. Pure.
 * @param {string} typed @returns {{ base: string, name: string }}
 */
export function splitAddress(typed) {
  const text = typed.trim();
  if (text.length > LONGEST) throw new ReadError("address", "That is far too long for a web address.");
  const whole = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `${/^(localhost|127\.0\.0\.1)([:/]|$)/i.test(text) ? "http" : "https"}://${text}`;
  let url;
  try { url = new URL(whole); } catch { /* said below */ }
  // "hello there" is no site. Chrome makes hello%20there of it.
  if (!url || url.hostname.includes("%")) throw new ReadError("address", "That is not a web address. It looks like https://their.site/their_network");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new ReadError("address", "Only a plain http or https address works here.");
  const parts = url.pathname.split("/");
  let name;
  try { name = decodeURIComponent(parts.pop() ?? ""); } catch { throw new ReadError("address", "That address has a broken character in it."); }
  const base = (url.origin + parts.join("/")).replace(/\/+$/, "");
  return { base, name: ["agent-manifest.json", "index.html"].includes(name) ? "" : name.replace(/\.network\.json$/, "") };
}

/** One public file as text. @param {string} address @param {string} base @param {typeof fetch} get */
async function file(address, base, get) {
  const host = address.startsWith(`${base}/`) ? hostOf(base) : new URL(address).host; // a manifest may name a file that lies elsewhere
  try {
    const answer = await get(address, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout(PATIENCE) });
    if (!answer.ok) throw new ReadError("status", `${host} answered ${answer.status} for ${new URL(address).pathname}.`, { see: address, base });
    const reader = /** @type {ReadableStream<Uint8Array>} */ (answer.body).getReader();
    const decoder = new TextDecoder();
    let text = "";
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      text += decoder.decode(part.value, { stream: true });
      if (text.length > MOST) {
        reader.cancel();
        throw new ReadError("too-long", `${address} is far larger than a network can be.`);
      }
    }
    return text;
  } catch (error) {
    if (error instanceof ReadError) throw error;
    // The browser does not say which of the two it was.
    throw new ReadError("unreachable", `This page could not read ${host}. The site may be away, or it may not let other pages read it.`, { see: address, base });
  }
}

/**
 * @param {string} typed @param {{ get?: typeof fetch }} [options] get: a stand-in for tests
 * @returns {Promise<Found>} throws ReadError
 */
export async function readAddress(typed, options) { return readNetwork(splitAddress(typed), options); }

/**
 * @param {{ base: string, name: string }} where the site, and the exact name of the network or "" @param {{ get?: typeof fetch }} [options] get: a stand-in for tests
 * @returns {Promise<Found>} throws ReadError
 */
export async function readNetwork({ base, name }, { get = (...a) => fetch(...a) } = {}) {
  const host = hostOf(base);
  const see = `${base}/agent-manifest.json`;
  const none = (/** @type {string} */ why) => new ReadError("no-manifest", why, { see, base });
  let manifest;
  try {
    manifest = JSON.parse(await file(see, base, get));
  } catch (error) {
    if (!(error instanceof ReadError)) throw none(`What ${host} calls agent-manifest.json is not JSON.`);
    throw error.code === "status" ? none(`${host} has no agent-manifest.json, so this page can find no agents there.`) : error;
  }
  const networks = (Array.isArray(manifest?.networks) ? manifest.networks : []).filter((/** @type {any} */ n) => typeof n?.name === "string" && typeof n?.hocon === "string");
  const names = networks.map((/** @type {any} */ n) => n.name);
  if (!names.length) throw none(`The manifest of ${host} names no network.`);
  // The name must match letter for letter. Anything less would print somebody else's agent.
  const entry = name ? networks.find((/** @type {any} */ n) => n.name === name) : names.length === 1 ? networks[0] : null;
  if (!entry) {
    const say = name ? `${host} publishes no network called ${name}. It publishes ${names.length === 1 ? "this one" : "these"}:` : `${host} publishes ${names.length} networks. Pick one:`;
    throw new ReadError("choose", say, { names, see, base });
  }
  // Where the file lies is for the manifest to say, also on another site. The runtime does the same.
  const address = /^https?:\/\//i.test(entry.hocon) ? entry.hocon : `${base}/${entry.hocon.replace(/^\.?\/+/, "")}`;
  return { name: entry.name, text: toJson(await file(address, base, get)), site: `${base}/${entry.name}` };
}

/** JSON as it came. A network written in HOCON becomes the JSON the runtime makes of it. @param {string} text */
function toJson(text) {
  try { JSON.parse(text); return text; } catch { /* perhaps HOCON */ }
  try {
    const value = /** @type {{ tools?: unknown }} */ (parseHocon(text));
    if (value && Array.isArray(value.tools)) return JSON.stringify(value);
  } catch { /* neither */ }
  throw new ReadError("not-network", "That is not a network. A network is JSON or HOCON with a list called tools.");
}

/**
 * A network somebody pasted. Its name is not in it, so it takes the one given, or the name of its first agent.
 * @param {string} text @param {string} [name] @returns {Found} throws ReadError
 */
export function readPasted(text, name = "") {
  if (!text.trim()) throw new ReadError("empty", "Paste the text of a network file first.");
  if (text.length > MOST) throw new ReadError("too-long", "That is far larger than a network can be.");
  const json = toJson(text);
  const network = JSON.parse(json);
  if (Array.isArray(network?.networks) && !Array.isArray(network.tools)) {
    const named = network.networks[0]?.hocon;
    throw new ReadError("manifest", `That is the manifest, not a network. Paste the file it names${typeof named === "string" ? `: ${named.slice(0, 120)}` : "."}`);
  }
  if (!Array.isArray(network?.tools)) throw new ReadError("not-network", "That JSON is not a network. A network has a list called tools.");
  const front = network.tools.find((/** @type {any} */ t) => typeof t?.name === "string")?.name ?? "";
  const plain = (name.trim() || front).slice(0, 200).normalize("NFKD").replace(/[^A-Za-z0-9_.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 64);
  return { name: plain || "agent", text: json, site: "" };
}

/** What the runtime's own validator says is wrong. An empty list means it would run. @param {Found} found @returns {string[]} */
export function troubles({ name, text }) {
  if (!NAME.test(name)) return [`The name ${name.slice(0, 80)} cannot be printed. A name is up to 64 letters, digits, dots, dashes or underscores.`];
  try {
    return validateNetwork(new AgentNetwork(JSON.parse(text), name)).errors;
  } catch {
    return ["The runtime cannot make sense of it."];
  }
}
