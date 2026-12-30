// The tools an agent on paper can use. Every one is code of this reader, never of the sheet.
//   on a sheet:       doses_at, check_limit, call_line
//   on any network:   one read for each dated copy printed with it
//                     and, for each tool that only its home site has, one that says so
import { checkLimit, dialable, dosesAt, measured } from "../sheet/check.js";
import { quote } from "./pointer.js";

/** @typedef {import("./open.js").Opened} Opened */
/**
 * What a tool needs to know about the question it serves.
 * @typedef {{ said: string[], now: Date, dial: (tel: string) => void }} Desk
 */
/** @typedef {"doses" | "limit" | "call" | "copy" | "home"} Kind */
/** @typedef {{ name: string, kind: Kind, description: string, effect: "read" | "irreversible", inputSchema: any, execute: (args: any, desk: Desk) => any }} Tool */

const number = (/** @type {string} */ description) => ({ type: "number", description });
const text = (/** @type {string} */ description) => ({ type: "string", maxLength: 80, description });
const DISPUTED = "Your own count lies on the other side of the limit, so the answer stays open. Do not call this tool again for it. Point at the line.";
// The question often reaches a helper cut down to its number: "1.4 liters". So before it passes on good news it is shown all that was typed.
const LOOK = "Not over, as far as this number goes. Now read they_typed, all of it. Do some words there say that the number is not everything, or not to be trusted? Something they had is not in it or was not counted. Nobody knows the rest, or when it began. It is only what somebody allows them, or a goal. The scale or the thermometer is wrong. The fridge stood open, the food smells, the water did not boil, the generator is not outside. If there are such words, call this tool once more with the same numbers, and copy those words into but_they_said. If there are none, point at the line.";
const POINTED = "Those words leave the answer open. Do not call this tool again for it. Point at the line.";
const object = (/** @type {Record<string, any>} */ properties, /** @type {string[]} */ required = []) => ({ type: "object", properties, required, additionalProperties: false });

// What the model reads when a limit check cannot be done. It says what to do next.
const NEXT = {
  "not-said": "The person did not type that number, unit or time. Do not work anything out: the arithmetic is done here. Call this tool again with their words as typed: since for a clock time or a day (\"went out at 2 pm\" is since \"2 pm\"), over for a length they typed, was and is for two readings, amounts for what they typed as an amount. Leave out what they did not type.",
  "no-limit": "This sheet has no limit for that. Point at the line that says who to call.",
  "need-amount": "Ask the person how much it is.",
  "need-unit": "Ask the person which unit they mean.",
  "need-time": "Ask the person since when, or over how long.",
};

// Three sentences of a sheet hold a number people compare with, without looking like a limit.
const HINTS = {
  "insulin-temp": "insulin-temp is how hot insulin got: amounts in F or C.",
  "boil-time": "boil-time is how long water boiled: amounts in seconds or minutes.",
  "generator-distance": "generator-distance is how far a generator stands from the house: amounts in feet or meters.",
};

/** @param {Opened} opened @returns {Tool[]} */
function sheetTools({ sheet }) {
  if (!sheet) return [];
  /** @type {Tool[]} */
  const tools = [];
  if (sheet.lines.some((line) => line.type === "med")) tools.push({
    name: "doses_at", kind: "doses", effect: "read",
    description: "Which lines hold pills for a time of day. Gives line numbers. Use \"now\" when the person means this moment.",
    inputSchema: object({ slot: { type: "string", enum: ["morning", "noon", "evening", "bedtime", "now"] } }, ["slot"]),
    execute: ({ slot }, { now }) => dosesAt(sheet, slot, now),
  });
  const whats = measured(sheet);
  const hints = Object.entries(HINTS).filter(([what]) => whats.includes(what)).map(([, hint]) => hint).join(" ");
  if (whats.length) tools.push({
    name: "check_limit", kind: "limit", effect: "read",
    description: "Compares what the person measured with the limits on this sheet. The arithmetic is done here. Pass numbers, units and times exactly as the person typed them. Use amounts for a change or a total, or was and is for two readings. Use over for a length such as \"since yesterday\" or \"3 days\", and since for a clock time or a day." + (hints && ` ${hints}`),
    inputSchema: object({
      what: { type: "string", enum: whats },
      amounts: { type: "array", maxItems: 12, items: object({ amount: number("as typed"), unit: text("kg, lb, g, mg, L, mL, cups, oz, hours, days, F, C, seconds, minutes, feet or meters, as typed") }, ["amount"]) },
      was: number("the earlier reading"), is: number("the later reading"), unit: text("unit of was and is"),
      over: text("the length of time, in the person's words"), since: text("when it started, in the person's words"),
      comes_to: { ...object({ amount: number("the number"), unit: text("its unit") }, ["amount", "unit"]), description: "Always give this too: your own count of what the person had, did or measured in the end. One amount with its unit, after leaving out what was given away, taken back, misread, of another day or somebody else's, and after adding what was done twice. Never the number of the limit itself. Nobody is shown it. When it lies on the other side of the limit than the count made here, the answer stays open." },
      but_they_said: { type: "string", maxLength: 120, description: "Only when there is such a thing: the person's own words, copied exactly as typed, that keep the number from being the whole story. Something they had is not in it, or nobody counted it. Nobody knows the rest, or when it began. The number is only what somebody allows them, a goal, or the size of a bottle. The scale or the thermometer is wrong. Or what the line takes for granted was not so: the fridge stood open, the food smells, the water did not boil, the generator is indoors. Then nobody is told that it is not over. Leave it out when nothing they typed says so. Not knowing whether it is too much is no such thing." },
    }, ["what"]),
    execute: (args, { said, now }) => {
      const result = checkLimit(sheet, args, { said, now });
      if (!result.ok) return { ...result, next: NEXT[result.reason] };
      const { because, ...rest } = result, typed = because && quote(because, said), against = args.but_they_said && ["under", "notShort"].includes(result.word) ? quote(args.but_they_said, said) : null;
      // The helper may point at words that were typed, and they leave the answer open. It cannot close one.
      if (against) return { ...rest, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", because: against, disputed: true, then: null, next: POINTED };
      const calm = ["under", "notShort"].includes(result.word) && !args.but_they_said;
      return { ...rest, ...(typed && { because: typed }), ...(result.disputed && { next: DISPUTED }), ...(calm && { they_typed: said.join(" / ").slice(-700), next: LOOK }) };
    },
  });
  const reach = dialable(sheet);
  if (reach.length) tools.push({
    name: "call_line", kind: "call", effect: "irreversible",
    description: "Offers to call the number that a line of the sheet leads to. The page asks the person first, then opens the phone. Give the line number.",
    inputSchema: object({ line: { type: "integer", enum: reach.map((r) => r.n) } }, ["line"]),
    execute: ({ line }, { dial }) => {
      dial(/** @type {{ tel: string }} */ (reach.find((r) => r.n === line)).tel);
      return { ok: true, line, note: "The phone is open with the number. Nobody has answered yet." };
    },
  });
  return tools;
}

const NAME = /^[A-Za-z][\w-]{0,79}$/;

/** Every tool this network gets, by name. @param {Opened} opened @returns {Map<string, Tool>} */
export function toolsFor(opened) {
  /** @type {Map<string, Tool>} */
  const tools = new Map(sheetTools(opened).map((tool) => [tool.name, tool]));
  const add = (/** @type {Tool} */ tool) => { if (NAME.test(tool.name) && !tools.has(tool.name)) tools.set(tool.name, tool); };
  for (const [name, { as_of, result }] of Object.entries(opened.copies || {})) add({
    name, kind: "copy", effect: "read",
    description: `Reads ${name.replace(/_/g, " ")} from the copy printed with this agent on ${as_of}. It may have changed since. Say the date of the copy.`,
    inputSchema: object({}),
    execute: () => (typeof result === "object" && result !== null && !Array.isArray(result) ? { ...result, as_of } : { as_of, result }),
  });
  for (const agent of opened.network.tools) {
    if (typeof agent.toolbox !== "string" || !agent.toolbox.startsWith("website_") || agent.args?.url) continue;
    const name = agent.toolbox.slice("website_".length);
    add({
      name, kind: "home", effect: "read",
      description: `${name.replace(/[_-]+/g, " ")}: only the home site can do this. Calling it here changes nothing.`,
      inputSchema: object({ request: { type: "string", maxLength: 500, description: "What the person wants." } }),
      execute: () => ({ ok: false, reason: "This agent is running from paper, so nothing was done. It can only be done on the agent's own site. Tell the person that." }),
    });
  }
  return tools;
}
