// The model inside the browser, behind the same kind of address as any other.
// The runtime posts an OpenAI-style request to <origin>/device/llm/chat/completions. It is
// answered here, in the page, with Chrome's LanguageModel. Nothing leaves the device.
//
// A small model that may choose freely forgets how to call a tool. So its answer is bound to a
// schema that allows two things only: one tool call, or a short answer.
import { serve } from "./fetching.js";

export const DEVICE_PATH = "/device/llm";
const SPOKEN = ["en", "es"]; // the ones of our six that Chrome's model says it speaks
const MOST_CALLS = 2; // of one tool in one answer; a small model likes to ask again
const KEPT = 4; // sessions kept with their instructions already read

/** @typedef {{ role: string, content?: string | null, name?: string, tool_calls?: { id?: string, function: { name: string, arguments: string } }[] }} Message */
/** @typedef {{ type: string, function: { name: string, description?: string, parameters?: any } }} ToolSchema */

const io = { expectedInputs: [{ type: "text", languages: SPOKEN }], expectedOutputs: [{ type: "text", languages: SPOKEN }] };

/** Is there a model here that can answer now? "downloadable" means the browser could fetch one, which is never done from here.
 * @param {any} model @returns {Promise<"available" | "downloadable" | "downloading" | "unavailable">} */
export async function deviceState(model = /** @type {any} */ (globalThis).LanguageModel) {
  try { return (await model?.availability(io)) || "unavailable"; } catch { return "unavailable"; }
}

/** Parts of a tool's schema that a constrained decoder may not know are left out. The runtime checks the full schema afterwards. @param {any} schema @returns {any} */
function simple(schema) {
  if (!schema || typeof schema !== "object") return { type: "string" };
  /** @type {any} */
  const out = { type: schema.type || (schema.properties ? "object" : "string") };
  if (schema.enum) out.enum = schema.enum;
  if (schema.description) out.description = schema.description;
  if (out.type === "array") { out.items = simple(schema.items); if (schema.maxItems) out.maxItems = schema.maxItems; }
  if (out.type === "object") {
    out.properties = Object.fromEntries(Object.entries(schema.properties || {}).map(([key, value]) => [key, simple(value)]));
    out.required = schema.required || [];
    out.additionalProperties = false;
  }
  return out;
}

/**
 * One OpenAI-style request as a prompt for LanguageModel.
 * @param {{ messages: Message[], tools?: ToolSchema[] }} request
 */
export function toPrompt({ messages, tools = [] }) {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content || "").join("\n\n");
  const turns = messages.filter((m) => m.role !== "system");
  /** @type {Map<string, number>} */
  const called = new Map();
  // Only the calls after the last thing the person wrote count.
  for (const message of turns.slice(turns.findLastIndex((m) => m.role === "user") + 1)) {
    for (const call of message.tool_calls || []) called.set(call.function.name, (called.get(call.function.name) || 0) + 1);
  }
  const open = tools.filter((tool) => (called.get(tool.function.name) || 0) < MOST_CALLS);
  const answer = { type: "object", properties: { answer: { type: "string", maxLength: 400 } }, required: ["answer"], additionalProperties: false };
  const calls = open.map(({ function: { name, parameters } }) => ({
    type: "object", properties: { tool: { type: "string", enum: [name] }, arguments: simple({ type: "object", ...parameters }) }, required: ["tool", "arguments"], additionalProperties: false,
  }));
  const how = open.length
    ? `You can use one tool at a time:\n${open.map(({ function: f }) => `- ${f.name}: ${f.description || ""}`).join("\n")}\nReply with JSON. To use a tool: {"tool": "<name>", "arguments": {...}}. To answer: {"answer": "<one or two short sentences>"}. Use a tool before you answer when one fits.`
    : 'Reply with JSON: {"answer": "<one or two short sentences>"}.';
  const said = turns.map((m) => {
    if (m.role === "tool") return `Result of ${m.name || "the tool"}: ${m.content || ""}`;
    if (m.role === "assistant") return m.tool_calls?.length ? m.tool_calls.map((c) => `You used ${c.function.name} with ${c.function.arguments}`).join("\n") : `You answered: ${m.content || ""}`;
    return `The person wrote: ${m.content || ""}`;
  });
  return { system, prompt: `${said.join("\n\n")}\n\n${how}`, schema: calls.length ? { anyOf: [...calls, answer] } : answer, names: open.map((tool) => tool.function.name) };
}

/** What the model wrote, as the delta of an OpenAI-style stream. Null when it is neither a call nor an answer. @param {string} text @param {string[]} names */
export function toDelta(text, names) {
  let value;
  try { value = JSON.parse(text); } catch { return null; }
  if (typeof value?.tool === "string" && names.includes(value.tool)) {
    return { tool_calls: [{ index: 0, id: `device_${Math.random().toString(36).slice(2, 10)}`, type: "function", function: { name: value.tool, arguments: JSON.stringify(value.arguments ?? {}) } }] };
  }
  return typeof value?.answer === "string" ? { content: value.answer } : null;
}

/** Wait for something no longer than the one who asked for it. The work itself goes on, for whoever asks next. @template T @param {Promise<T>} work @param {AbortSignal | null} signal @returns {Promise<T>} */
const whileWanted = (work, signal) => (signal ? new Promise((done, fail) => {
  const stop = () => fail(signal.reason);
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop, { once: true });
  work.then(done, fail).finally(() => signal.removeEventListener("abort", stop));
}) : work);

const sorry = (/** @type {number} */ status, /** @type {string} */ text) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

/**
 * Answer the device address in this page.
 * @param {string} origin
 * @param {{ model?: any }} [options] model: a stand-in for tests
 * @returns {() => void} stop, and free the model
 */
export function serveDevice(origin, { model = /** @type {any} */ (globalThis).LanguageModel } = {}) {
  /** @typedef {{ session: Promise<any>, users: number, gone: boolean }} Kept users: how many are copying it right now */
  /** The one used last is at the end. @type {Map<string, Kept>} */
  const kept = new Map();
  const free = (/** @type {Kept} */ one) => { if (one.gone && !one.users) one.session.then((s) => s.destroy?.(), () => {}); };
  /** A session that has read these instructions, and nothing else. @param {string} system @param {AbortSignal | null} signal */
  const copyOf = async (system, signal) => {
    const one = kept.get(system) ?? { session: model.create({ ...io, initialPrompts: [{ role: "system", content: system || "You are a helpful agent." }] }), users: 0, gone: false };
    if (!kept.delete(system)) one.session.catch(() => { if (kept.get(system) === one) kept.delete(system); });
    kept.set(system, one);
    if (kept.size > KEPT) {
      const [oldest, old] = /** @type {[string, Kept]} */ (kept.entries().next().value);
      kept.delete(oldest);
      old.gone = true;
      free(old);
    }
    one.users++;
    try { return await (await whileWanted(one.session, signal)).clone({ signal: signal || undefined }); } finally { one.users--; free(one); }
  };
  const stop = serve(({ url, method, signal, text }) => (url.origin !== origin || url.pathname !== `${DEVICE_PATH}/chat/completions` ? null : (async () => {
    if (method !== "POST") return sorry(405, "Post a chat request here.");
    if ((await deviceState(model)) !== "available") return sorry(503, "This browser has no model of its own that is ready.");
    const { system, prompt, schema, names } = toPrompt(JSON.parse(await text()));
    signal?.throwIfAborted();
    let session;
    try {
      // The instructions are read once. Each question starts from there and leaves no trace.
      session = await copyOf(system, signal);
      const delta = toDelta(await session.prompt(prompt, { responseConstraint: schema, signal: signal || undefined }), names);
      if (!delta) return sorry(502, "The model in this browser did not give an answer that can be used.");
      const chunk = { model: "on-device", choices: [{ index: 0, delta, finish_reason: "tool_calls" in delta ? "tool_calls" : "stop" }] };
      return new Response(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`, { headers: { "content-type": "text/event-stream", "X-Nsdeploy-LLM-Route": "device" } });
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      return sorry(502, /** @type {any} */ (error)?.name === "QuotaExceededError" ? "This sheet is too long for the model in this browser." : "The model in this browser stopped.");
    } finally {
      session?.destroy?.();
    }
  })()));
  return () => {
    stop();
    for (const one of kept.values()) { one.gone = true; free(one); }
    kept.clear();
  };
}
