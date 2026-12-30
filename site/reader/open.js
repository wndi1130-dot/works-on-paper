// From a scanned text to a sheet the rest of the reader can trust the shape of.
// Ink is untrusted. unpack() has checked the frame, the limits and the seal. This checks the network.
import { unpack } from "../ink/ink.js";
import { readSheet } from "../sheet/sheet.js";

/** @typedef {import("../ink/ink.js").Copies} Copies */
/** @typedef {import("../ink/ink.js").Seal} Seal */
/** @typedef {import("../ink/ink.js").Sizes} Sizes */
/** @typedef {import("../sheet/sheet.js").Sheet} Sheet */
/** @typedef {{ name: string, title: string, description: string, site: string | null, agents: string[], asks: string[], copies: { action: string, as_of: string }[] }} Card */
/** @typedef {{ state: "listed" | "unlisted" | "offline", site: string | null, name: string | null }} Sender */
/**
 * @typedef {object} Opened
 * @property {string} digest
 * @property {string} name
 * @property {any} network
 * @property {string} networkText
 * @property {Sheet | null} sheet null for a plain agent
 * @property {Card} card
 * @property {Copies | null} copies
 * @property {Seal} seal
 * @property {Sizes} sizes
 * @property {{ person: string } | null} slip
 * @property {string | null} partner the one other site this sheet may ask, once the visitor agrees and its issuer's key is there
 * @property {{ agent: string, ref: string, kind: "site" | "service" | "code" | "link" }[]} dropped what the network asked for and paper may not do
 * @property {Sender | null} sender what checkSender found, once it was asked
 */

export class OpenError extends Error {
  /** @param {"bad-network" | "slip-alone" | "other-slip"} code @param {string} message */
  constructor(code, message) { super(message); this.name = "OpenError"; this.code = code; }
}

/** One line of plain text, whatever came in. @param {unknown} value @param {number} most */
export function plain(value, most) {
  if (typeof value !== "string") return "";
  const text = value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\s]+/gu, " ").trim();
  return text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text;
}

const isObject = (/** @type {unknown} */ v) => typeof v === "object" && v !== null && !Array.isArray(v);
const bad = (/** @type {string} */ why) => new OpenError("bad-network", `This network cannot be run: ${why}.`);

/** The shape the runtime relies on. A network that fails here would fail later, in worse words. @param {any} network */
function checkShape(network) {
  const names = new Set();
  let speaks = false;
  for (const agent of network.tools) {
    if (!isObject(agent) || typeof agent.name !== "string" || !agent.name.trim()) throw bad("an agent has no name");
    if (agent.name.length > 200) throw bad("an agent's name is too long");
    if (names.has(agent.name)) throw bad(`two agents are called ${plain(agent.name, 60)}`);
    names.add(agent.name);
    if (agent.instructions !== undefined && typeof agent.instructions !== "string") throw bad("an agent's instructions are not text");
    if (agent.tools !== undefined && !Array.isArray(agent.tools)) throw bad("an agent's tools are not a list");
    if (agent.function !== undefined && !isObject(agent.function)) throw bad("an agent's function is not an object");
    if (agent.instructions && !agent.class && !agent.toolbox) speaks = true;
  }
  if (!speaks) throw bad("no agent in it has instructions");
  for (const key of ["commondefs", "metadata", "llm_config"]) if (network[key] !== undefined && !isObject(network[key])) throw bad(`${key} is not an object`);
  for (const agent of network.tools) {
    for (const ref of agent.tools || []) {
      if (typeof ref === "string" && !names.has(ref) && !/^(?:https?:\/)?\//.test(ref) && !(isObject(network.link_slots) && Object.hasOwn(network.link_slots, ref))) throw bad(`${plain(agent.name, 60)} lists ${plain(ref, 60)}, which is not there`);
    }
  }
}

/** What kind of helper a tool entry names. @param {any} network @param {unknown} ref */
export function kindOf(network, ref) {
  if (typeof ref !== "string") return "service";
  const agent = network.tools.find((/** @type {any} */ a) => a.name === ref);
  if (agent) {
    if (agent.class) return "code";
    if (!agent.toolbox) return "agent";
    return String(agent.toolbox).startsWith("website_") && !agent.args?.url ? "action" : "service";
  }
  if (/^(?:https?:\/)?\//.test(ref)) return /\/mcp(?:\/|$)|\/\/mcp\.|\.mcp\./i.test(ref) ? "service" : "site";
  return "link";
}

/** The one partner a sheet may have: named in it, reached safely, and only when somebody signed the sheet. @param {Sheet | null} sheet @param {Seal} seal */
function partnerOf(sheet, seal) {
  if (!sheet?.partner || seal.state !== "good") return null;
  let url;
  try { url = new URL(sheet.partner); } catch { return null; }
  const here = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  return (url.protocol === "https:" || (here && url.protocol === "http:")) && !url.username && !url.password ? sheet.partner : null;
}

/** @param {any} network @param {string} name @param {Copies | null} copies @param {Sheet | null} sheet @returns {Card} */
function cardOf(network, name, copies, sheet) {
  const meta = network.metadata || {}, words = network.commondefs?.replacement_strings || {};
  const spoken = name.replace(/[_.-]+/g, " ").trim().replace(/(?<!\p{L})\p{Ll}/gu, (c) => c.toUpperCase());
  return {
    name,
    title: plain(sheet?.title, 80) || plain(words.site_name, 80) || spoken || name,
    description: plain(meta.description, 300),
    site: null, // the ink of a plain agent does not say where it came from
    agents: network.tools.filter((/** @type {any} */ a) => a.instructions && !a.class && !a.toolbox).map((/** @type {any} */ a) => plain(a.name, 64)),
    asks: (Array.isArray(meta.sample_queries) ? meta.sample_queries : []).map((/** @type {unknown} */ q) => plain(q, 160)).filter(Boolean).slice(0, 6),
    copies: Object.entries(copies || {}).map(([action, copy]) => ({ action: plain(action, 80), as_of: copy.as_of })),
  };
}

/**
 * Open a sheet. A list opens a sheet together with its name slip, in any order.
 * @param {string | Uint8Array | (string | Uint8Array)[]} input
 * @returns {Promise<Opened>} throws InkError, LineError or OpenError, each with a `code` and a sentence for people
 */
export async function open(input) {
  const parts = await Promise.all((Array.isArray(input) ? input : [input]).map((part) => unpack(part)));
  const ink = parts.find((part) => part.kind === "network");
  if (!ink) throw new OpenError("slip-alone", "This is a name slip. Scan the large square on the same page first.");
  checkShape(ink.network);
  const sheet = readSheet(ink.network);
  const partner = partnerOf(sheet, ink.seal);
  /** @type {Opened["dropped"]} */
  const dropped = [];
  for (const agent of ink.network.tools) {
    for (const ref of new Set(agent.tools || [])) {
      const kind = kindOf(ink.network, ref);
      if (kind === "agent" || kind === "action" || (kind === "site" && ref === partner)) continue;
      dropped.push({ agent: agent.name, ref: plain(typeof ref === "string" ? ref : JSON.stringify(ref), 200), kind });
    }
  }
  /** @type {Opened} */
  const opened = {
    digest: ink.digest, name: ink.name, network: ink.network, networkText: ink.networkText, sheet,
    card: cardOf(ink.network, ink.name, ink.copies, sheet), copies: ink.copies, seal: ink.seal, sizes: ink.sizes,
    slip: null, partner, dropped, sender: null,
  };
  const slip = parts.find((part) => part.kind === "slip");
  return slip ? withSlip(opened, slip) : opened;
}

/** Add the name from the corner of the page. @param {Opened} opened @param {string | Uint8Array | import("../ink/ink.js").UnpackedSlip} input */
export async function withSlip(opened, input) {
  const slip = typeof input === "string" || input instanceof Uint8Array ? await unpack(input) : input;
  if (slip.kind !== "slip" || slip.digest !== opened.digest) throw new OpenError("other-slip", "This name slip belongs to another sheet.");
  opened.slip = { person: slip.person };
  return opened;
}

/**
 * Is this sheet's key on the list its issuer publishes? The answer is only as good as the site
 * it came from, so `opened.sender` keeps the site's address, and a screen shows it with the name.
 * @param {Opened} opened @param {{ timeout?: number }} [options]
 * @returns {Promise<"listed" | "unlisted" | "offline">}
 */
export async function checkSender(opened, { timeout = 5000 } = {}) {
  const { seal, sheet, partner } = opened;
  const site = partner ? new URL(partner).origin : null;
  const found = (/** @type {Sender["state"]} */ state, /** @type {string | null} */ name = null) => { opened.sender = { state, site, name }; return state; };
  if (!sheet || !site || seal.state !== "good") return found("unlisted");
  let list;
  try {
    const reply = await fetch(`${site}/paper-keys.json`, { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(timeout) });
    if (!reply.ok) return found(reply.status === 404 ? "unlisted" : "offline");
    const text = await reply.text();
    list = text.length < 65536 ? JSON.parse(text)?.keys : null;
  } catch (error) {
    return found(error instanceof SyntaxError ? "unlisted" : "offline");
  }
  // One key may be listed more than once, each time for other dates.
  const listed = Array.isArray(list) && list.some((entry) => typeof entry?.key === "string" && entry.key.toLowerCase() === seal.key && entry.name === sheet.from
    && !(typeof entry.from === "string" && entry.from > sheet.printed) && !(typeof entry.until === "string" && entry.until < sheet.printed));
  return listed ? found("listed", sheet.from) : found("unlisted");
}
