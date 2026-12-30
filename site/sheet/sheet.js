// A network that claims to be a sheet becomes its parsed lines, or an error that names the line.
import { near, parseHead, parseLine } from "./lines.js";

export { near, parseHead, parseLine, say, sayHead, PATTERNS } from "./lines.js";

/** @typedef {import("./lines.js").Head & { partner: string | null, lines: import("./lines.js").Line[] }} Sheet */

export class LineError extends Error {
  /** @param {number | null} n @param {string} text @param {string} why */
  constructor(n, text, why) {
    super(n === null ? why : `Line ${n}: ${why}`);
    this.name = "LineError"; this.code = "line"; this.n = n; this.text = text; this.why = why;
  }
}

const KINDS = ["take-home", "storm"];
export const MAX_LINES = 40;

/** @param {any} network @returns {Sheet | null} null when it is not a sheet */
export function readSheet(network) {
  const claim = network?.metadata?.sheet;
  if (claim === undefined || claim === null) return null;
  const kind = KINDS.find((k) => claim === `${k}/1`);
  if (!kind) throw new LineError(null, String(claim).slice(0, 80), "This sheet uses a form this reader does not know.");
  const { head: top, lines: rows } = network.commondefs?.replacement_strings ?? {};
  if (typeof top !== "string" || typeof rows !== "string") throw new LineError(null, "", "The sheet has no printed lines.");
  const head = parseHead(top);
  if (!head || head.kind !== kind) throw new LineError(0, top.slice(0, 300), "The top line does not read as the top of a sheet.");
  const texts = rows.split("\n");
  if (texts.length > MAX_LINES) throw new LineError(null, "", `A sheet holds at most ${MAX_LINES} lines.`);
  const lines = texts.map((text, i) => {
    const line = parseLine(text);
    if (!line) throw new LineError(i + 1, text.slice(0, 300), near(text).why);
    if (line.n !== i + 1) throw new LineError(i + 1, text, `It should start with "${i + 1}."`);
    return line;
  });
  return { ...head, partner: partnerOf(network), lines };
}

/** The one other site the front agent may ask, as printed in its tool list. @param {any} network */
function partnerOf(network) {
  const front = Array.isArray(network.tools) ? network.tools[0] : null;
  const url = Array.isArray(front?.tools) ? front.tools.find((/** @type {unknown} */ tool) => typeof tool === "string" && /^https?:\/\//.test(tool)) : null;
  return url ?? null;
}
