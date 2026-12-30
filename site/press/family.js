// Before a sheet is printed, it is asked what a family would ask on the first night at home.
// One agent writes the questions. The sheet's own agents answer them from the draft, the way they will from paper.
// A question the sheet has no line for is shown to the person at the press, while a line can still be added.
import { press } from "../ink/ink.js";
import { open } from "../reader/open.js";
import { Session } from "../reader/session.js";
import { setSheet } from "./draft.js";
import { SIGNS } from "./words.js";

/** @typedef {{ ask: string, open: boolean, lines: number[] }} Asked open: the sheet has no line for it. lines: the ones that answer, by their printed numbers */

const MOST_ASKS = 8, AT_ONCE = 4;

/** The questions the agent wrote: one to a row, short, without a number or a link of its own. @param {string} text @returns {string[]} */
export function readAsks(text) {
  /** @type {string[]} */ const asks = [];
  for (const row of String(text ?? "").split("\n")) {
    const ask = row.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/, "").replace(/[*_\x60"“”]/g, "").replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
    if (ask.endsWith("?") && ask.length >= 8 && ask.length <= 140 && !/\p{N}|https?:|[<>]/u.test(ask) && !asks.includes(ask)) asks.push(ask);
  }
  return asks.slice(0, MOST_ASKS);
}

/**
 * Has the sheet really answered? Who to call is what it says when it does not know, and 911 is the answer only to a sign.
 * @param {string} ask @param {import("../reader/local.js").Answer} answer @param {any} sheet @returns {Asked}
 */
export function judged(ask, answer, sheet) {
  const kinds = answer.lines.map((n) => ({ n, type: sheet.lines.find((/** @type {any} */ line) => line.n === n)?.type }));
  const sign = Object.values(SIGNS).some((re) => re.test(ask)), calling = /\b(?:call|phone|number|reach|ring)\b/i.test(ask);
  const lines = kinds.filter(({ type }) => (type === "call" ? calling : type === "urgent" ? sign : true)).map(({ n }) => n);
  return { ask, lines, open: answer.none || answer.about !== null || (!lines.length && !answer.verdict) };
}

/**
 * Put questions to the draft on the table. It is pressed without a seal for this and thrown away afterwards.
 * @param {import("./draft.js").Draft} draft @param {string[]} asks @param {import("../reader/models.js").Models} models
 * @param {{ signal?: AbortSignal, each?: (asked: Asked) => void }} [options] each: called as the answers come in
 * @returns {Promise<Asked[]>} in the order asked. Empty when there is nothing to ask or no model
 */
export async function askDraft(draft, asks, models, { signal, each = () => {} } = {}) {
  const { name, network, sheet } = setSheet(draft);
  const kind = await models.current();
  if (!network || kind === "none" || !asks.length) return [];
  const opened = await open((await press(network, { name })).text);
  /** @type {Asked[]} */
  const out = [];
  const waiting = asks.map((ask, i) => ({ ask, i }));
  const one = async () => {
    for (let next; (next = waiting.shift()) && !signal?.aborted;) {
      const session = new Session(opened, { models });
      const stop = () => session.stop();
      signal?.addEventListener("abort", stop, { once: true });
      try { each(out[next.i] = judged(next.ask, await session.ask(next.ask), sheet)); } catch (error) { if (!signal?.aborted) throw error; } finally { signal?.removeEventListener("abort", stop); await session.leave(); }
    }
  };
  // The model in the browser answers one at a time.
  await Promise.all(Array.from({ length: kind === "device" ? 1 : AT_ONCE }, one));
  return out.filter(Boolean);
}
