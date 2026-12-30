// The site's own model for the agents on its paper. A web handler: it runs as a Vercel function
// and in tools/serve.mjs.
//
// It is not a free model for the world. It takes a request only from this site's own pages, only
// when it carries the opening words of one of our agents, and only so much of it, so often. It
// chooses the model and the length of the answer itself. It keeps nothing. When the
// provider fails, the owner's log gets the number and the name of the error, and never a question or a key.
//
//   UPSTREAM_BASE_URL  an OpenAI-compatible address, such as https://host/v1
//   UPSTREAM_KEY       its key. It is sent there and nowhere else
//   UPSTREAM_MODEL     the model's name there
//   UPSTREAM_EFFORT    optional: "none", or "low" and up for models that think before they speak
//   PER_MINUTE         optional: model calls one address may make in a minute (60)
import { LONG_ANSWER, OPENINGS } from "../../../site/reader/openings.js";

const MOST_BYTES = 24 * 1024;
const MOST_TOKENS = 500;
const MOST_TOKENS_LONG = 2500; // two dozen lines, each with the words of the note it came from
const THINKING = 1500; // on top, for a model that thinks before it speaks and counts that too
const MOST_MESSAGES = 60;
const PATIENCE = 60_000;
const BUSY = new Set([429, 500, 502, 503, 504, 529]); // often over in a moment
const PAUSES = [500, 1000]; // so a busy provider is asked twice more, and then it is said
const LONGEST_PAUSE = 3000;
const MINUTE = 60_000, DAY = 86_400_000;
const PER_DAY = 20; // times the limit for a minute
const MOST_ADDRESSES = 5000;

export const config = { maxDuration: 60 };

const say = (/** @type {number} */ status, /** @type {string} */ text, headers = {}) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

const setup = () => ({ url: (process.env.UPSTREAM_BASE_URL || "").replace(/\/$/, ""), key: process.env.UPSTREAM_KEY || "", model: process.env.UPSTREAM_MODEL || "" });

/** Is there a model here? The page asks before it offers one. */
export function GET() {
  const { url, key, model } = setup();
  return url && key && model ? new Response(null, { status: 204, headers: { "cache-control": "no-store" } }) : say(503, "The free helper is not switched on here.");
}

/** @param {Request} request */
export async function POST(request) {
  const { url, key, model } = setup();
  if (!url || !key || !model) return say(503, "The free helper is not switched on here.");
  if (!fromHere(request)) return say(403, "The free helper only answers this site's own pages.");
  const wait = tooOften(address(request));
  if (wait) return say(429, "The free helper has had many questions from here. Try again in a minute, or use your own key.", { "retry-after": String(wait) });

  const text = await readUpTo(request, MOST_BYTES);
  if (text === null) return say(413, "That is too long for the free helper.");
  const body = checked(text);
  if (typeof body === "string") return say(400, body);
  const opening = ours(body.messages);
  if (!opening) return say(403, "The free helper only runs the agents on this site's own paper. For any other agent, use your own key or the model in your browser.");

  const effort = process.env.UPSTREAM_EFFORT, most = (opening === LONG_ANSWER ? MOST_TOKENS_LONG : MOST_TOKENS) + (effort && effort !== "none" ? THINKING : 0);
  const question = JSON.stringify({ model, ...body, stream: true, temperature: 0, max_tokens: most, ...(effort ? { reasoning_effort: effort } : {}) });
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(PATIENCE)]);
  let reply;
  try {
    for (let tries = 0; ; tries++) {
      reply = await fetch(`${url}/chat/completions`, {
        method: "POST", redirect: "error", signal,
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: question,
      });
      const ms = pause(reply, tries);
      if (ms === null) break;
      await reply.body?.cancel().catch(() => {});
      await rest(ms, signal);
    }
  } catch {
    return say(502, "The service that runs the free model could not be reached.");
  }
  // What the provider says about a failure stays here: it may name the account or repeat the key. Its number and its name go to the owner's log.
  if (!reply.ok || !reply.body || !/^text\/event-stream\b/i.test(reply.headers.get("content-type") || "")) {
    console.error(`The provider of the free model answered ${[reply.status, ...await names(reply)].join(" ")}`);
    return reply.status === 429 ? say(429, "The free helper is busy. Try again in a minute, or use your own key.", { "retry-after": "60" }) : say(502, "The service that runs the free model reported an error.");
  }
  return new Response(reply.body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no", "x-content-type-options": "nosniff", "x-nsdeploy-llm-route": "site" } });
}

/** The names in an error, such as NOT_FOUND: capital letters only, so nothing else can come along. @param {Response} reply @returns {Promise<string[]>} */
async function names(reply) {
  const text = await reply.text().catch(() => "");
  return [...new Set([...text.slice(0, 8000).matchAll(/"(?:status|reason|code)"\s*:\s*"([A-Z][A-Z_]{2,50})"/g)].map((m) => m[1]))].slice(0, 4);
}

/** How long to wait before the provider is asked once more. Null when it has answered, or when that would not help. @param {Response} reply @param {number} tries so far @returns {number | null} */
function pause(reply, tries) {
  if (!BUSY.has(reply.status) || tries >= PAUSES.length) return null;
  const asked = Number(reply.headers.get("retry-after")) * 1000 || 0; // seconds; a date is taken as nothing
  return asked > LONGEST_PAUSE ? null : Math.max(asked, PAUSES[tries]);
}

/** @param {number} ms @param {AbortSignal} signal @returns {Promise<void>} */
const rest = (ms, signal) => new Promise((done, fail) => {
  const timer = setTimeout(() => { signal.removeEventListener("abort", stop); done(); }, ms);
  const stop = () => { clearTimeout(timer); fail(signal.reason); };
  if (signal.aborted) stop(); else signal.addEventListener("abort", stop, { once: true });
});

/** Browsers write these headers themselves; a page elsewhere cannot fake them. @param {Request} request */
function fromHere(request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || (site && site !== "same-origin")) return false;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host;
  try { return new URL(origin).host === host; } catch { return false; }
}

/** @param {Request} request */
const address = (request) => request.headers.get("x-real-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "here";

/** @type {Map<string, { minute: number, day: number, since: number, today: number }>} */
const seen = new Map();

/** Counts in the memory of one running copy: enough to stop one visitor using it all. Only what is let through counts. @param {string} who @returns {number} seconds to wait, 0 to go on */
function tooOften(who, now = Date.now()) {
  const most = Number(process.env.PER_MINUTE) || 60, day = most * PER_DAY;
  // Full: the quiet ones go. One that has used up its day is remembered for the day, unless even those are too many.
  if (seen.size >= MOST_ADDRESSES) for (const [key, count] of seen) if ((now - count.since > MINUTE && (count.day < day || now - count.today >= DAY)) || seen.size > MOST_ADDRESSES * 2) seen.delete(key);
  const count = seen.get(who) || { minute: 0, day: 0, since: now, today: now };
  if (now - count.since >= MINUTE) { count.minute = 0; count.since = now; }
  if (now - count.today >= DAY) { count.day = 0; count.today = now; }
  seen.set(who, count);
  if (count.day >= day) return Math.ceil((count.today + DAY - now) / 1000) || 1;
  if (count.minute >= most) return Math.ceil((count.since + MINUTE - now) / 1000) || 1;
  count.minute++; count.day++;
  return 0;
}

/** Reads no further than it has to. @param {Request} request @param {number} most */
async function readUpTo(request, most) {
  if (Number(request.headers.get("content-length")) > most) return null;
  if (!request.body) return "";
  const parts = [];
  let size = 0;
  for await (const part of /** @type {any} */ (request.body)) {
    size += part.length;
    if (size > most) return null;
    parts.push(part);
  }
  return Buffer.concat(parts).toString("utf8");
}

/** Only the fields we know go on. @param {string} text @returns {{ messages: any[], tools?: any[], tool_choice?: "auto" } | string} */
function checked(text) {
  let body;
  try { body = JSON.parse(text); } catch { return "That is not JSON."; }
  const { messages, tools } = body || {};
  if (!Array.isArray(messages) || !messages.length || messages.length > MOST_MESSAGES) return "That is not a chat request.";
  const clean = [];
  for (const m of messages) {
    if (!["system", "user", "assistant", "tool"].includes(m?.role) || !(typeof m.content === "string" || (m.content == null && m.role === "assistant"))) return "That is not a chat request.";
    clean.push({ role: m.role, content: m.content ?? null, ...(Array.isArray(m.tool_calls) ? { tool_calls: m.tool_calls } : {}), ...(typeof m.tool_call_id === "string" ? { tool_call_id: m.tool_call_id } : {}), ...(typeof m.name === "string" ? { name: m.name } : {}) });
  }
  if (tools !== undefined && (!Array.isArray(tools) || tools.length > 32 || tools.some((t) => t?.type !== "function" || typeof t.function?.name !== "string"))) return "That is not a chat request.";
  return { messages: clean, ...(tools?.length ? { tools: tools.map((/** @type {any} */ t) => ({ type: "function", function: t.function })), tool_choice: "auto" } : {}) };
}

/** One system message, at the front, that starts the way one of our agents does. @param {any[]} messages @returns {string | undefined} those first words */
function ours(messages) {
  const systems = messages.filter((m) => m.role === "system");
  return systems.length === 1 && messages[0] === systems[0] ? OPENINGS.find((opening) => systems[0].content.trimStart().startsWith(opening)) : undefined;
}
