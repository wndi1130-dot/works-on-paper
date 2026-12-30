// The tools of the two made-up sheets, for agents that run without the paper: at this address, on
// another agent's site, or in the challenge's own check. From paper the same agents get the same
// tools bound to the one sheet that was scanned and to what the person typed (reader/session.js).
import { toolsFor } from "./reader/tools.js";
import { readSheet } from "./sheet/sheet.js";

const NAMES = ["take_home_sheet", "storm_sheet"];

/** @typedef {{ name: string, description: string, effect: "read" | "irreversible", inputSchema: any, execute: (args: any) => any }} Action */

/** @param {string} name @returns {Promise<any>} */
async function published(name) {
  const reply = await fetch(new URL(`./${name}.network.json`, import.meta.url));
  if (!reply.ok) throw new Error(`${name} could not be read: ${reply.status}.`);
  return reply.json();
}

/** What a claim is about, in words: a time or a distance by itself says nothing. @type {Record<string, string>} */
const ABOUT = { "power-out": "Power out", "insulin-warm": "Insulin out of the fridge", "insulin-temp": "Insulin", "boil-time": "Boiled the water", "generator-distance": "Generator" };

/** What a caller claims, in words. From paper a number that nobody typed is refused. Here nobody can see what was typed, so the caller's own numbers are taken at their word. Some models write null for what they leave out. @param {any} args */
export const claimed = ({ what, amounts, was, is, unit, over, since }) => {
  const numbers = [...(Array.isArray(amounts) ? amounts : []).map((a) => `${a?.amount ?? ""} ${a?.unit || (what === "insulin-temp" ? "degrees" : "")}`), ...[was, is].filter((n) => n != null).map((n) => `${n} ${unit ?? ""}`), over, since].map((part) => String(part ?? "").trim()).filter(Boolean).join(", ");
  return numbers && ABOUT[what] ? `${ABOUT[what]}: ${numbers}` : numbers;
};
/** The same claim without what was left out as null. @param {any} args */
const given = (args) => Object.fromEntries(Object.entries(args || {}).filter(([, value]) => value !== null));

/** @param {(name: string) => Promise<any>} [read] @returns {Promise<Action[]>} */
export async function publishedActions(read = published) {
  const sheets = await Promise.all(NAMES.map(async (name) => /** @type {import("./sheet/sheet.js").Sheet} */ (readSheet(await read(name)))));
  const sets = sheets.map((sheet) => toolsFor(/** @type {any} */ ({ sheet, network: { tools: [] }, copies: null })));
  const all = (/** @type {string} */ name) => sets.flatMap((set) => set.get(name) ?? []);
  const desk = (/** @type {string[]} */ said) => ({ said, now: new Date(), dial: (/** @type {string} */ tel) => { location.href = `tel:${tel.replace(/[^\d+*#]/g, "")}`; } });

  // The sheets measure different things, so what was measured tells which sheet is meant.
  const limits = all("check_limit"), whats = (/** @type {any} */ tool) => tool.inputSchema.properties.what.enum;
  const [limit] = limits, hints = limits.map((tool) => tool.description.slice(limit.description.length)).join("");
  const calls = sheets.flatMap((sheet, i) => { const tool = sets[i].get("call_line"); return tool ? [{ id: sheet.id, tool }] : []; });
  const { name, effect, description } = calls[0].tool;
  return [
    ...all("doses_at").map((tool) => ({ ...tool, execute: (/** @type {any} */ args) => tool.execute(args, desk([])) })),
    {
      ...limit, description: limit.description + hints,
      inputSchema: { ...limit.inputSchema, properties: { ...limit.inputSchema.properties, what: { type: "string", enum: limits.flatMap(whats) } } },
      execute: (/** @type {any} */ args) => (limits.find((tool) => whats(tool).includes(args?.what)) ?? limit).execute(given(args), desk([claimed(args ?? {})])),
    },
    {
      name, effect, description,
      inputSchema: {
        type: "object", additionalProperties: false, required: ["sheet", "line"],
        properties: { sheet: { type: "string", enum: calls.map((c) => c.id), description: "The number of the sheet." }, line: { type: "integer", minimum: 1, maximum: 99, description: "The number of the line." } },
      },
      execute: (/** @type {any} */ args) => {
        const { sheet, line } = args || {};
        const tool = calls.find((c) => c.id === sheet)?.tool;
        if (!tool?.inputSchema.properties.line.enum.includes(line)) return { ok: false, reason: "That line has no number to call." };
        return tool.execute({ line }, desk([]));
      },
    },
  ].map(({ name, description, effect, inputSchema, execute }) => ({ name, description, effect, inputSchema, execute }));
}
