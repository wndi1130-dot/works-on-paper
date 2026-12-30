// What a card can do away from home, said from what the reader itself makes of the square. Pure.
import { CARD_CODE, CODE } from "../paper/geometry.js";

/** @typedef {import("../reader/open.js").Opened} Opened */
/** @typedef {{ agents: string[], inReader: string[], copies: { action: string, as_of: string }[], home: string[], asks: string[], left: { what: string, kind: string }[] }} Report */

/** What the network itself calls another site, or its address without the https. @param {any} network @param {string} ref */
function siteName(network, ref) {
  const label = network.link_labels?.[ref];
  if (typeof label === "string" && label.trim() && label.length <= 60) return label.trim();
  try { const url = new URL(ref); return `${url.host}${url.pathname}`.replace(/\/$/, ""); } catch { return ref; }
}

/**
 * @param {Opened} opened the square as the reader opened it
 * @param {Map<string, { kind: string }>} tools what the reader gives it, from toolsFor()
 * @returns {Report}
 */
export function reportOf(opened, tools) {
  const of = (/** @type {(kind: string) => boolean} */ is) => [...tools].filter(([, tool]) => is(tool.kind)).map(([name]) => name);
  const seen = new Set();
  return {
    agents: opened.card.agents,
    inReader: of((kind) => kind !== "copy" && kind !== "home"),
    copies: opened.card.copies,
    home: of((kind) => kind === "home"),
    asks: opened.partner ? [siteName(opened.network, opened.partner)] : [],
    left: opened.dropped.map(({ ref, kind }) => ({ what: siteName(opened.network, ref), kind })).filter(({ what }) => !seen.has(what) && seen.add(what)),
  };
}

const LENS = 26, FILM = 24; // millimetres: the main camera of a phone sees about as much as a 26 mm lens on film 24 mm high
const QUIET = 8; // the white edge of a code, in dots, both sides together
const PAGE = 8.5; // inches, the width of the page in the scan test

/** The width of one dot on the card, in inches. @param {number} size dots along one side */
export const dot = (size) => CARD_CODE.size / (size + QUIET);

/**
 * How close a phone must be to read a card, in inches, worked out from the scan test. Pure.
 * The test says how small the page may be in the picture before a read fails. That gives the picture dots one code dot needs.
 * @param {any} results bench/scan/results.json @param {number} size dots along one side @returns {number | null} null when the test does not say
 */
export function nearest(results, size) {
  const test = results?.level_choice;
  const wide = Number(/^(\d+) x \d+/.exec(test?.frame ?? "")?.[1]);
  const version = Math.min(...(test?.codes ?? []).map((/** @type {any} */ c) => c[test.winner]));
  const fills = (test?.table ?? []).filter((/** @type {any} */ row) => row.ours?.[test.winner] === row.of)
    .map((/** @type {any} */ row) => Number(/^page fills (\d+)%/.exec(row.name)?.[1])).filter(Boolean);
  if (!wide || !Number.isFinite(version) || !fills.length) return null;
  const testDot = CODE.size / (17 + 4 * version + QUIET);
  const needs = ((wide * Math.min(...fills)) / 100 / PAGE) * testDot;
  return ((wide / needs) * dot(size) * LENS) / FILM;
}

const RUN = 32; // shorter runs than this are chance

/**
 * How much of a text stands word for word in another, in runs of 32 characters or more. Pure.
 * Every reader carries the primer, so what stands there is not news to it, and a small square proves nothing about the coder.
 * @param {string} text @param {string} primer @returns {number} characters
 */
export function known(text, primer) {
  /** @type {Map<string, number[]>} */
  const places = new Map();
  for (let i = 0; i + RUN <= primer.length; i += 1) {
    const run = primer.slice(i, i + RUN);
    const at = places.get(run);
    if (at) at.push(i);
    else places.set(run, [i]);
  }
  let sum = 0;
  for (let i = 0; i + RUN <= text.length; ) {
    let longest = 0;
    for (const at of places.get(text.slice(i, i + RUN)) ?? []) {
      let n = RUN;
      while (i + n < text.length && text[i + n] === primer[at + n]) n += 1;
      longest = Math.max(longest, n);
    }
    sum += longest;
    i += longest || 1;
  }
  return sum;
}

/** How much room a text takes, in Latin letters. A Korean, Chinese or Japanese character is as wide as two. @param {string} text */
export const room = (text) => [...text].reduce((sum, c) => sum + (/[\u1100-\u11FF\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFF60]/.test(c) ? 2 : 1), 0);

/** Whole sentences as far as they fit, or else whole words and an ellipsis. Pure. @param {string} text @param {number} most room, in Latin letters */
export function cut(text, most) {
  if (text.length <= most * 2 && room(text) <= most) return text;
  let out = "", letters = "";
  const start = [...text.slice(0, (most + 1) * 2)].slice(0, most + 1).join(""); // no letter is narrower than one, so what fits is in here
  for (const sentence of start.match(/[^.!?\u3002\uFF01\uFF1F]+[.!?\u3002\uFF01\uFF1F]+\s*/g) ?? []) {
    if (room((out + sentence).trimEnd()) > most) break;
    out += sentence;
  }
  if (room(out.trim()) >= most / 3) return out.trim();
  for (const c of start) { if (room(letters + c) > most - 1) break; letters += c; }
  const space = letters.lastIndexOf(" ");
  return `${(space > letters.length / 2 ? letters.slice(0, space) : letters).replace(/[\s,;:.]+$/, "")}\u2026`;
}
