// The servers of the screen tests: our site as tools/serve.mjs serves it, a model at an address of its own, and other people's sites.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { serve } from "../../../tools/serve.mjs";

const sample = (/** @type {string} */ name) => readFileSync(new URL(`../../../samples/${name}.network.json`, import.meta.url), "utf8");
export const pizza = sample("little_oven_pizza"), storm = sample("storm_sheet");

// Every server here listens on whatever port is free, so that test files can run at the same time.
export const start = () => serve({ folder: "site", host: "localhost", port: 0 });

/** @param {import("node:http").Server} server */
async function listen(server) {
  await new Promise((done, fail) => server.once("error", fail).listen(0, "localhost", () => done(undefined)));
  return { origin: `http://localhost:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`, close: async () => { server.closeAllConnections(); await new Promise((r) => server.close(r)); } };
}

/** Until the site has its own manifest, the one in this folder answers for it. A real one always wins. @param {any} page @param {string} origin @returns {Promise<void>} */
export async function manifestFor(page, origin) {
  const session = await page.createCDPSession();
  session.on("Fetch.requestPaused", async ({ requestId, responseStatusCode }) => {
    if (responseStatusCode !== 404) return void session.send("Fetch.continueRequest", { requestId }).catch(() => {});
    const body = (await readFile(new URL("./agent-manifest.json", import.meta.url))).toString("base64");
    session.send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }], body }).catch(() => {});
  });
  await session.send("Fetch.enable", { patterns: [{ urlPattern: `${origin}/agent-manifest.json`, requestStage: "Response" }] });
}

/** A provider of models. @param {(body: any, response: import("node:http").ServerResponse) => void} model */
export const provider = (model) => listen(createServer(async (request, response) => {
  response.setHeader("access-control-allow-origin", "*");
  response.setHeader("access-control-allow-headers", request.headers["access-control-request-headers"] ?? "*");
  if (request.method === "OPTIONS") return void response.writeHead(204).end();
  if (request.method !== "POST") return void response.writeHead(404).end();
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  model(JSON.parse(Buffer.concat(chunks).toString()), response);
}));

/** Somebody else's site: a manifest and its networks on another port. open: does it let other pages read it? @param {Record<string, string>} networks name to text @param {{ open?: boolean, pages?: Record<string, string> }} [options] pages: other files of theirs */
export async function theirs(networks, { open = true, pages = {} } = {}) {
  const manifest = { brand: "Their site", networks: Object.keys(networks).map((name) => ({ name, front_man: "guide", hocon: `./files/${name}.network.json` })) };
  const files = new Map([["/agent-manifest.json", JSON.stringify(manifest)], ...Object.entries(networks).map(([name, text]) => /** @type {[string, string]} */ ([`/files/${name}.network.json`, text])), ...Object.entries(pages)]);
  return listen(createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const text = files.get(pathname);
    const type = { ".html": "text/html; charset=utf-8", ".css": "text/css" }[extname(pathname)] ?? "application/json";
    response.writeHead(text === undefined ? 404 : 200, { "content-type": type, "content-security-policy": "default-src 'none'; style-src 'self'; script-src http://localhost:*", ...(open ? { "access-control-allow-origin": "*" } : {}) });
    response.end(text ?? "");
  }));
}
