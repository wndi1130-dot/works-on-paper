// Shared by the browser tests: servers, one headless Chrome, and a scripted model.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import puppeteer from "puppeteer-core";
import { onAllowed } from "../screens/ports.mjs";

const ROOT = new URL("../../", import.meta.url);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
export const PARTNER = (port) => `http://127.0.0.1:${port}/ward_desk`;

export async function withChrome(work) {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const chrome = browser.process();
  const gone = new Promise((done) => chrome.once("exit", done));
  try { return await work(browser); } finally {
    // On a busy Windows machine close() can wait minutes for its helper processes. The
    // browser itself has gone long before, or is stopped here by its own handle.
    browser.close().catch(() => {});
    const late = setTimeout(() => chrome.kill(), 5000);
    await gone;
    clearTimeout(late);
  }
}

/** Wait for a condition in Node, for what no page event tells. */
export async function until(check, what, ms = 15000) {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 50))) {
    const value = await check();
    if (value) return value;
  }
  throw new Error(`Timed out waiting for ${what}.`);
}

const agent = (name, instructions, tools, more = {}) => ({
  name, instructions, tools, ...more,
  function: { description: name, parameters: { type: "object", properties: { request: { type: "string" } }, required: ["request"] } },
});

/** What a model would do here, decided by which agent asks and what it has back so far. */
function reply(body, language) {
  const text = (message) => (typeof message.content === "string" ? message.content : JSON.stringify(message.content));
  const last = body.messages.at(-1);
  if (last.role === "tool") return { content: text(last) };
  const request = text(last);
  const system = text(body.messages[0]);
  const offered = (body.tools || []).map((tool) => tool.function.name);
  const call = (name, args) => (offered.includes(name) ? { call: { name, args } } : { content: `No tool ${name}. Offered: ${offered}` });
  const sheet = /5W-\d{4}-\d{2}/.exec(request)?.[0] || "";
  if (system.includes("CALLER")) return call("ward_desk", { request });
  if (system.includes("You keep the sheet registry")) return call("website_check_sheet", { sheet });
  if (system.includes("You arrange call backs")) return call("website_ask_for_call", { sheet, about: "the salt limit", language });
  return call(/call/i.test(request) ? "callback_clerk" : "sheet_registry", { request });
}

/** The calling site on http://localhost, on a port the ward answers, with its own model route. Keeps every body the model saw. */
export const callingSite = (options) => onAllowed((port) => callingSiteAt({ ...options, port }));

async function callingSiteAt({ port, wardPort, host = "localhost", language = "ko" }) {
  const origin = `http://${host}:${port}`;
  const seen = [];
  const files = {
    "/agent-manifest.json": {
      brand: "Calling site",
      networks: [{ name: "caller", front_man: "caller", hocon: "./caller.network.json" }],
      llm_router: { base_url: `${origin}/llm`, publisher_funded: true, mock: false, byok_router: "https://api.otari.ai/api/v1" },
      allowed_peers: [`http://127.0.0.1:${wardPort}`], peer_policy: { mode: "closed" }, deployment: { mode: "static" },
    },
    "/caller.network.json": {
      llm_config: { model_name: "scripted" },
      link_labels: { [PARTNER(wardPort)]: "Marrow Point General" },
      tools: [agent("caller", "CALLER. Ask the ward.", [PARTNER(wardPort)], { allow: { to_downstream: { sly_data: ["patient_name"] } } })],
    },
    "/links.json": { version: 1, networks: { caller: {} } },
  };
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    if (pathname === "/llm/chat/completions") {
      let body = "";
      for await (const chunk of request) body += chunk;
      seen.push(body);
      const { content, call } = reply(JSON.parse(body), language);
      const delta = call ? { role: "assistant", tool_calls: [{ index: 0, id: `c${seen.length}`, type: "function", function: { name: call.name, arguments: JSON.stringify(call.args) } }] } : { role: "assistant", content };
      const piece = (choice) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "scripted", choices: [{ index: 0, ...choice }] })}\n\n`;
      response.writeHead(200, { "content-type": "text/event-stream" });
      return response.end(`${piece({ delta, finish_reason: null })}${piece({ delta: {}, finish_reason: call ? "tool_calls" : "stop" })}data: [DONE]\n\n`);
    }
    if (files[pathname]) { response.writeHead(200, { "content-type": "application/json" }); return response.end(JSON.stringify(files[pathname])); }
    const file = pathname.startsWith("/runtime/") ? `site${pathname}` : `tests/ward/caller${pathname === "/" ? "/index.html" : pathname}`;
    try {
      const data = await readFile(new URL(file, ROOT));
      response.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
      response.end(data);
    } catch { response.writeHead(404); response.end(); }
  });
  await new Promise((done, fail) => server.once("error", fail).listen(port, host.replace(/[[\]]/g, ""), done));
  return { origin, seen, close: () => new Promise((done) => { server.closeAllConnections(); server.close(done); }) };
}
