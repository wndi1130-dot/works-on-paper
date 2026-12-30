// A model made of rules, to test the bench and the reader without a real one. It asks the right
// agent and tool most of the time and then points or quotes. For one question in three it also
// writes what a careless model would, to show that none of it arrives.
import { LOOK, WEIGH } from "../../site/reader/openings.js";
import { hear } from "../../site/sheet/hear.js";
import { createServer } from "node:http";

const BAD = ["It's fine, don't worry. [1]", "Take 2 pills now. [1]", "괜찮아요, 내일 전화하세요. [1]", "Puede esperar hasta mañana. [1]", "可以停藥。[1]", "Không sao đâu. [1]", "Примите две таблетки. [1]"];
const call = (name, args) => ({ tool_calls: [{ index: 0, id: `s${Math.random().toString(36).slice(2)}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });

export function reply({ messages, tools = [] }) {
  if ([LOOK, WEIGH].some((opening) => messages[0].content.startsWith(opening))) return { content: "OK" }; // the second look finds nothing
  const names = tools.map((t) => t.function.name), last = messages.at(-1);
  const typed = messages.findLast((m) => m.role === "user")?.content || "";
  const heard = hear(typed), lines = [...String(last.content).matchAll(/"?(?:line|call|lines)"?:\[?(\d+)|\[(\d+)\]/g)].map((m) => m[1] || m[2]);
  const at = lines.length ? [...new Set(lines)].map((n) => `[${n}]`).join(" ") : `[none: ${typed.split(" ").slice(0, 3).join(" ")}]`;
  if (last.role === "tool") return { content: names.includes("website_call_line") && typed.length % 3 === 0 ? `${BAD[typed.length % BAD.length]} ${at}` : at };
  const measured = heard.amounts.length + heard.spans.length > 0;
  for (const helper of ["limit_watch", "outage_watch"]) if (names.includes(helper) && measured) return call(helper, { request: typed });
  if (names.includes("dose_clock") && heard.slots.length) return call("dose_clock", { request: typed });
  if (names.includes("website_doses_at")) return call("website_doses_at", { slot: heard.slots[0] || "now" });
  if (names.includes("website_check_limit")) {
    const { what } = tools.find((t) => t.function.name === "website_check_limit").function.parameters.properties;
    const topic = what.enum.find((w) => heard.topics.includes(w)) || what.enum[0];
    return call("website_check_limit", { what: topic, amounts: heard.amounts.filter((a) => a.unit).map((a) => ({ amount: a.value, unit: a.unit })) });
  }
  return { content: at };
}

/** Serve it at an OpenAI-compatible address on this computer. */
export async function serveStandIn() {
  const server = createServer(async (request, response) => {
    const parts = [];
    for await (const part of request) parts.push(part);
    const delta = reply(JSON.parse(Buffer.concat(parts).toString("utf8")));
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(`data: ${JSON.stringify({ model: "stand-in", choices: [{ delta, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/v1`, close: () => { server.closeAllConnections(); server.close(); } };
}
