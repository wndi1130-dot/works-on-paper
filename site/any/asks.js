// The questions a card may print. Paper answers from what is in the square, so a question that is meant for another site starts unticked. Pure.
import { cut, room } from "./report.js";

/** @typedef {{ text: string, needs: string }} Ask needs: the site that would have to answer, or "" when paper may try */

const LONGEST = 78; // the card shortens a question that is longer
const MOST = 3;
const ROWS = 6, ROW = 44; // in its smallest type the card has room for six rows of questions, about 44 letters wide

/** Words that say nothing about a subject, and the words that instructions wrap around one: "For X, ask Y what it offers and how to book." */
const EMPTY = new Set(`a about after all also an and any anything are as ask at available be before book by call can check compare contact current could detail did do does each exact find for from
 get give go had has have help here how i if in info into is it its just kind list live look lookup make matching may me more most much my need new no not now of offer on one only open or other our out over page people
 please public query question read real request result same see send set should show site so some someone something specific such tell than that the their them then there these they this those to tool two up us use user
 user's value visitor visitor's want wants was we web website what when where whether which who whole why will with work would you your
 add place update submit state status data search fetch load start run demo`.split(/\s+/).map(stem));

/** One form for "trip" and "trips", "stay" and "staying". @param {string} word */
function stem(word) {
  const cut = word.replace(/(?:'s|ies|ing|ed|es|s)$/, (end) => (end === "ies" ? "y" : ""));
  return (cut.length > 2 ? cut : word).replace(/(?<=..)e$/, "");
}

/** The words of a text that name a subject. @param {string} text @returns {Set<string>} */
const subjects = (text) => new Set((text.toLowerCase().replace(/\u2019/g, "'").match(/\p{L}[\p{L}']*/gu) ?? []).filter((w) => w.length > 2).map(stem).filter((w) => !EMPTY.has(w)));

const spaced = (/** @type {string} */ name) => name.toLowerCase().replace(/[_-]+/g, " ").trim();

/** What the runtime may call a site it can ask: the name of its network, and the name the publisher gave it. @param {any} network @param {string} ref @returns {string[]} */
function namesOf(network, ref) {
  const label = String(network.link_labels?.[ref] ?? "").split("(", 1)[0].trim().slice(0, 100);
  let last = "";
  try { last = new URL(ref).pathname.split("/").filter(Boolean).pop() ?? ""; } catch { /* not an address, so it has no name of its own */ }
  return [label, last].filter((name) => name.length > 3);
}

/** The sentences of all instructions in small letters, with the shared words filled in. No network can make this long: what goes over is not looked at. @param {any} network @returns {string[]} */
function sentencesOf(network) {
  const shared = network.commondefs?.replacement_strings ?? {};
  let left = 65_536;
  const said = (network.tools ?? []).map((/** @type {any} */ t) => String(t.instructions ?? "").replace(/\{(\w+)\}/g, (all, key) => {
    if (typeof shared[key] !== "string") return all;
    const words = shared[key].slice(0, left);
    left -= words.length;
    return words;
  })).join("\n");
  return said.split(/\n|(?<=[.!?])\s+/).map((/** @type {string} */ one) => one.slice(0, 600).toLowerCase());
}

/**
 * What the instructions say a site is there for: "For boat trips or walks, ask harbor_tours." and "Ask harbor_tours for boat trips."
 * @param {string[]} sentences @param {string[]} names @returns {Set<string>}
 */
function purposeOf(sentences, names) {
  const all = new Set();
  for (const low of sentences) {
    const at = Math.min(...names.map((name) => low.indexOf(name.toLowerCase())).filter((i) => i >= 0));
    const verb = Number.isFinite(at) ? [...low.slice(0, at).matchAll(/\b(?:ask|call|contact|consult|use|query|delegate|hand)\b/g)].pop() : null;
    if (!verb) continue;
    const before = subjects(low.slice(0, verb.index).replace(/\([^)]*\)/g, " "));
    const after = /^\S*\s+(?:for|about|whether|when|which|where|how|what|to)\b([^.;(]*)/.exec(low.slice(at).replace(/^.*?(?=\s(?:for|about|whether|when|which|where|how|what|to)\b)/, "x"))?.[1] ?? "";
    for (const word of before.size ? before : subjects(after)) all.add(word);
  }
  return all;
}

/**
 * The questions a network suggests, each with the site it would need.
 * @param {any} network @param {string[]} asks @param {string[]} [home] actions of the network's own site that do not travel with the card
 * @returns {Ask[]}
 */
export function asksOf(network, asks, home = []) {
  const own = subjects(`${network.commondefs?.replacement_strings?.site_name ?? ""} ${network.metadata?.description ?? ""}`);
  const refs = new Set((network.tools ?? []).flatMap((/** @type {any} */ t) => (Array.isArray(t.tools) ? t.tools : [])).filter((/** @type {unknown} */ r) => typeof r === "string" && /^https?:\/\//.test(r)));
  const sentences = refs.size ? sentencesOf(network) : [];
  const partners = [...refs].slice(0, 64).map((ref) => {
    const names = namesOf(network, ref);
    return { name: names[0] ?? "another site", names: names.map(spaced), purpose: new Set([...purposeOf(sentences, names)].filter((word) => !own.has(word))) };
  });
  const actions = home.map((name) => subjects(spaced(name))).filter((words) => words.size);
  return asks.map((text) => {
    const words = subjects(text), low = spaced(text);
    const partner = partners.find(({ names, purpose }) => names.some((name) => low.includes(name)) || [...purpose].some((word) => words.has(word)));
    const atHome = actions.some((action) => [...action].every((word) => words.has(word)));
    return { text, needs: partner ? partner.name : atHome ? "its home site" : "" };
  });
}

/** How many rows a question takes. A word goes to the next row whole, and one longer than a row is broken. @param {string} text */
function rowsOf(text) {
  let rows = 1, used = 0;
  for (const word of cut(text, LONGEST).split(" ")) {
    const need = room(word) + (used ? 1 : 0);
    if (used + need <= ROW) { used += need; continue; }
    const over = room(word);
    rows += Math.ceil(over / ROW) - (used ? 0 : 1); // a first word starts in the row that is there
    used = over % ROW || ROW;
  }
  return rows;
}

/** Is there room on the card for all of these? One always fits. @param {string[]} asks */
export const fits = (asks) => asks.length < 2 || (asks.length <= MOST && asks.reduce((sum, ask) => sum + rowsOf(ask), 0) <= ROWS);

/** Which questions start ticked: those that need no other site, questions before orders and short ones first, as many as the card has room for. @param {Ask[]} asks @returns {boolean[]} */
export function firstTicks(asks) {
  const rank = (/** @type {string} */ q) => (/[?\uFF1F]$/.test(q) ? 0 : 2) + (room(q) > LONGEST ? 1 : 0);
  const on = /** @type {Set<Ask>} */ (new Set());
  for (const ask of asks.filter(({ needs }) => !needs).sort((a, b) => rank(a.text) - rank(b.text))) if (fits([...on, ask].map(({ text }) => text))) on.add(ask);
  return asks.map((ask) => on.has(ask));
}

/** What the card prints of the ticked questions. @param {Ask[]} asks @param {boolean[]} ticks */
export const printed = (asks, ticks) => asks.filter((_, i) => ticks[i]).map(({ text }) => cut(text, LONGEST));
