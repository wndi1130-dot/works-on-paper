// A model that says what this script says. It answers at an address of the test server the way a provider does, so the page,
// the runtime and the agents of paper_press all run for real. `heard` keeps what each agent was sent.

/** What a careless clerk would do with the heart note: a dose that is off by half, a sentence outside the book, a ward from somewhere else, and most of the note left out. */
const FIRST = [
  { text: "Furosemide 40 mg, for extra water: take 1 pill in the morning.", from: "furosemide 40 mg tab, 80 mg PO qAM" },
  { text: "Lisinopril 10 mg, for blood pressure: take 1 pill in the morning.", from: "lisinopril 10 mg PO qAM" },
  { text: "Salt: keep it under 2 g.", from: "2 g Na" },
  { text: "Weight up 3 lb or more in 1 day: call Ward 2 North.", from: "Call if ≥3 lb/24h" },
  { text: "Chest pain, trouble breathing or fainting: call 911.", from: "911: CP, SOB, syncope" },
];
const MENDED = [
  { text: "furosemide 40 mg, for extra water: take 2 pills in the morning.", from: "furosemide 40 mg tab, 80 mg PO qAM" },
  { text: "Sodium: no more than 2,000 mg a day.", from: "2 g Na" },
  { text: "Weight up 3 lb or more in 1 day: call 5 West.", from: "Call if ≥3 lb/24h" },
];
/** What the family asks. The sixth is no question, and the seventh has a number of its own. */
export const ASKS = ["How much salt may go in the soup?", "Can she take a warm shower tonight?", "What do we do when her chest hurts?", "What if she forgets a pill?"];
const FAMILY = `1. ${ASKS[0]}\n- ${ASKS[1]}\n${ASKS[2]}\n“${ASKS[3]}”\nTake 3 pills.\nMay she take 3 pills?`;
/** What the sheet's own agent says to each, with the numbers of the draft on the table. */
const SAYS = /** @type {Record<string, string>} */ ({ [ASKS[0]]: "[3]", [ASKS[1]]: "[none: a warm shower]", [ASKS[2]]: "[5]", [ASKS[3]]: "[none: forgets a pill]" });

export function scripted() {
  /** @type {{ agent: string, text: string, results: any[] }[]} */
  const heard = [];
  let calls = 0;

  /** @param {any} body */
  function decide(body) {
    const tools = (body.tools ?? []).map((/** @type {any} */ t) => t.function.name);
    const tool = (/** @type {string} */ part) => tools.find((/** @type {string} */ name) => name.includes(part));
    const turns = body.messages.filter((/** @type {any} */ m) => m.role !== "system");
    const last = turns.findLastIndex((/** @type {any} */ m) => m.role === "user");
    const text = String(turns[last]?.content ?? "");
    const results = turns.slice(last + 1).filter((/** @type {any} */ m) => m.role === "tool").map((/** @type {any} */ m) => String(m.content));
    const system = String(body.messages.find((/** @type {any} */ m) => m.role === "system")?.content ?? ""), clerk = Boolean(tool("put_lines"));
    const family = system.trimStart().startsWith("You are the family of this patient");
    heard.push({ agent: clerk ? "press_clerk" : family ? "family_at_home" : "sheet_guide", text, results });
    const call = (/** @type {string} */ name, /** @type {any} */ args) => ({ tool_calls: [{ index: 0, id: `call_${(calls += 1)}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
    if (family) return { content: FAMILY };
    if (!clerk) return { content: SAYS[text] ?? "[none]" };
    if (/press/i.test(text.split("\n")[0]) && !/^Turn/.test(text)) return results.length ? { content: results[0].includes("\"ok\":true") || /digest/.test(results[0]) ? "It is pressed." : "Nothing was pressed." } : call(/** @type {string} */ (tool("press_sheet")), {});
    if (results.length === 0) return call(/** @type {string} */ (tool("put_lines")), { lines: FIRST });
    if (results.length === 1) return call(/** @type {string} */ (tool("put_lines")), { lines: MENDED });
    if (results.length === 2) return call(/** @type {string} */ (tool("family_at_home")), { request: text });
    return { content: "Take 9 pills. The lines are on the table." };
  }

  /** @param {any} body @param {import("node:http").ServerResponse} response */
  const model = (body, response) => {
    const delta = decide(body);
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
    response.write(`data: ${JSON.stringify({ id: "s", object: "chat.completion.chunk", model: "scripted", choices: [{ index: 0, delta: { role: "assistant", ...delta }, finish_reason: null }] })}\n\n`);
    response.write(`data: ${JSON.stringify({ id: "s", object: "chat.completion.chunk", model: "scripted", choices: [{ index: 0, delta: {}, finish_reason: "tool_calls" in delta ? "tool_calls" : "stop" }] })}\n\n`);
    response.end("data: [DONE]\n\n");
  };
  return { model, heard };
}
