// The trials of the lower door. Each one gives a real picture or a real question to the real reader and reports what came back.
import { press, unpack } from "../ink/ink.js";
import { fromText } from "../ink/text.js";
import { CODE, PAGE } from "../paper/geometry.js";
import { DEVICE_PATH } from "../reader/device.js";
import { serve } from "../reader/fetching.js";
import { checkLimit } from "../sheet/check.js";
import { parseLine } from "../sheet/lines.js";
import { readSheet } from "../sheet/sheet.js";
import { convert } from "../sheet/units.js";
import { lookAt, readPicture } from "./look.js";

/** @typedef {import("./look.js").Seen} Seen */
/** @typedef {{ title: string, text: string, tone: "yes" | "no" | "none" }} Told */

const DPI = 100; // the page this picture is laid out on; the picture itself is sharper
export const SHEET = { x: 0, y: 0, w: PAGE.w * DPI, h: PAGE.h * DPI };

/** A sticky note over the square, a little askew, as a hand would put it. @param {HTMLImageElement} sticky @param {{ x: number, y: number, w: number, h: number }} ink the picture of a note, in inches from its corner */
export function noteOnSquare(sticky, ink) {
  const side = 2.75 * DPI, s = side / 2.6, middle = (/** @type {number} */ from) => (from + CODE.size / 2) * DPI - side / 2;
  return { box: { x: middle(CODE.x), y: middle(CODE.y), w: side, h: side }, turn: -2, color: "#FFE98A", image: sticky, imageBox: { x: -side / 2 + ink.x * s, y: -side / 2 + ink.y * s, w: ink.w * s, h: ink.h * s } };
}

/** Compose the picture and read it. The canvas that comes back is what the reader got, nothing else.
 * @param {HTMLImageElement} image @param {{ folded?: boolean, covers?: any[], ground: string }} options @returns {Promise<{ canvas: HTMLCanvasElement, seen: Seen }>} */
export async function lookAndRead(image, { folded = false, covers = [], ground }) {
  await image.decode();
  const { canvas } = lookAt(SHEET, { image, box: SHEET, folded }, covers, ground);
  return { canvas, seen: await readPicture(canvas) };
}

/** What the reader said, in words. It only knows what came back, not which trial it was. Pure. @param {Seen} seen @returns {Told} */
export function tell(seen) {
  if (seen.kind === "nothing") return { title: "No agent", text: `The reader looked for ${Math.round(seen.ms.scan)} ms and found no square, so there is no agent to answer.`, tone: "none" };
  const ms = Math.round(seen.ms.scan + seen.ms.open);
  if (seen.kind === "slip") return { title: "No agent", text: `The reader looked for ${ms} ms and found only the small square with the name. The large one, which holds the agents, is covered.`, tone: "none" };
  if (seen.kind === "refused") {
    return seen.error?.code === "broken-seal"
      ? { title: "Refused", text: `The words in the square do not match the words that were signed. The check took ${ms} ms, and no agent was started.`, tone: "no" }
      : { title: "Refused", text: `${seen.error?.message ?? "This is not a sheet."} That took ${ms} ms.`, tone: "no" };
  }
  const { card, sheet, seal } = seen.opened;
  const name = /** @type {any} */ (seen.others.find((other) => other.kind === "slip"))?.person;
  const inside = `${card.agents.length === 1 ? "1 agent" : `${card.agents.length} agents`}${sheet ? ` and ${sheet.lines.length} lines` : ""}, ${seal.state === "good" && sheet ? `signed by ${sheet.from}` : "not signed"}.`;
  return name
    ? { title: "It opens", text: `${inside} The small square adds a name: ${name}. That took ${ms} ms.`, tone: "yes" }
    : { title: "It opens, with no name", text: `The same ${inside} The name was stored only in the small square on the corner.`, tone: "yes" };
}

/**
 * Do something while every request of this page is refused. What the page answers from inside itself, the sheet and a model on this device, goes on.
 * @template T @param {string} origin @param {() => Promise<T>} work @returns {Promise<{ result: T, stopped: number }>}
 */
export async function unplugged(origin, work) {
  let stopped = 0;
  const plug = serve(({ url }) => {
    if (url.origin === origin && (url.pathname.startsWith("/ink/") || url.pathname.startsWith(DEVICE_PATH))) return null;
    stopped++;
    return Promise.reject(new TypeError("The network is off."));
  });
  try { return { result: await work(), stopped }; } finally { plug(); }
}

// ---- one sentence, three readers ----

/** The sheet with another number in one line. Null when the paper has no such sentence. Pure.
 * @param {string} networkText @param {string} line as printed, with its number @param {number} amount */
export function rewrite(networkText, line, amount) {
  const changed = line.replace(/(\bup )\d+(?:\.\d+)?/, `$1${amount}`);
  if (!parseLine(changed)) return null;
  const network = JSON.parse(networkText.replace(line, changed));
  return { network, sheet: readSheet(network), line: changed };
}

/** What the code finds for the same gain, whatever the line says now. Pure. @param {any} sheet @param {number} n @param {{ said: string, amount: number, unit: string, over: string }} gain */
export function compare(sheet, n, { said, amount, unit, over }) {
  const line = sheet.lines.find((/** @type {any} */ l) => l.n === n);
  const result = checkLimit(sheet, { what: "weight", amounts: [{ amount, unit }], over }, { said });
  const same = Number((convert(amount, unit, line.unit) ?? 0).toFixed(2));
  return { result, same, unit: line.unit, limit: line.amount };
}

/** What an agent is told, with the words of the sheet filled in. Pure. @param {any} network @param {string} agent @returns {string} */
export function told(network, agent) {
  const words = network.commondefs?.replacement_strings ?? {};
  const text = network.tools.find((/** @type {any} */ a) => a.name === agent)?.instructions ?? "";
  return text.replace(/\{(\w+)\}/g, (/** @type {string} */ whole, /** @type {string} */ key) => (Object.hasOwn(words, key) ? words[key] : whole));
}

/** Does the old signature still fit? The changed sheet is pressed with it, as a forger would, and given to the reader.
 * @param {any} network @param {string} name @param {string} ink the text of the signed square @returns {Promise<boolean>} */
export async function stillSigned(network, name, ink) {
  const bytes = fromText(ink);
  let at = 1;
  while (bytes[at++] & 0x80); // the length, seven bits at a time
  const publicKey = bytes.slice(at, at + 32), signature = bytes.slice(at + 32, at + 96);
  const forged = await press(network, { name, seal: { publicKey, sign: async () => signature }, draw: false });
  try { await unpack(forged.bytes); return true; } catch (error) {
    if (/** @type {any} */ (error)?.code === "broken-seal") return false;
    throw error;
  }
}

