// A server for these tests only: the files of site/, sent with a strict policy, so that a page that needs more fails here first.
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { LOOK, WEIGH } from "../../../site/reader/openings.js";

const SITE = resolve(fileURLToPath(new URL("../../../site", import.meta.url)));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const POLICY = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob: data:; media-src 'self' blob: mediastream:; connect-src 'self' https:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** What a model says or does next, and how long it thinks first. @typedef {{ content?: string, tool_calls?: any[], wait?: number }} Turn */
let calls = 0;
/** @param {string} name @param {any} args @param {number} [wait] @returns {Turn} */
export const does = (name, args, wait = 0) => ({ wait, tool_calls: [{ index: 0, id: `c${++calls}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
/** @param {string} content @param {number} [wait] @returns {Turn} */
export const says = (content, wait = 0) => ({ wait, content });

/**
 * @param {number} [port] 0 picks a free one
 * @param {{ files?: Record<string, Buffer | string>, script?: Turn[] | null }} [options]
 *   files: there only in this test, by path, such as the sample pictures. script: what the site's own model says, turn by turn; without it the site has no model
 */
export function serveReader(port = 0, { files = {}, script = null } = {}) {
  const asked = /** @type {string[]} */ ([]);
  let doubt = "OK";
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url || "/", "http://x").pathname);
    const clean = normalize(path.endsWith("/") ? `${path}index.html` : path).replace(/^[/\\]+/, "").replaceAll("\\", "/");
    asked.push(clean);
    const headers = { "cache-control": "no-store", "content-security-policy": POLICY, "content-type": TYPES[/** @type {keyof typeof TYPES} */ (extname(clean))] || "application/octet-stream", "x-content-type-options": "nosniff" };
    if (script && clean === "api/llm/chat/completions") {
      if (request.method !== "POST") { response.writeHead(200, headers).end(); return; }
      const sent = [];
      for await (const part of request) sent.push(part);
      // The second look runs beside the agents and is not in the script. It finds what `doubt` says, or nothing.
      const { content } = JSON.parse(Buffer.concat(sent).toString("utf8")).messages[0], look = [LOOK, WEIGH].some((opening) => content.startsWith(opening));
      const { wait = 0, ...delta } = look ? says(doubt) : script.shift() ?? says("(the script is over)");
      setTimeout(() => response.writeHead(200, { ...headers, "content-type": "text/event-stream" }).end(`data: ${JSON.stringify({ model: "script", choices: [{ delta, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`), wait);
      return;
    }
    const file = join(SITE, clean);
    const body = files[clean] ?? (file.startsWith(SITE + sep) && existsSync(file) ? await readFile(file).catch(() => null) : null);
    if (body === null) response.writeHead(404, headers).end("Not found"); else response.writeHead(200, headers).end(body);
  });
  return new Promise((done) => server.listen(port, "localhost", () => done({
    /** What the model says from now on. @param {Turn[]} turns @param {string} [look] and what the second look finds: the number of a piece, or OK */ play: (turns, look = "OK") => { script = turns; doubt = look; },
    origin: `http://localhost:${/** @type {any} */ (server.address()).port}`,
    /** Every path asked for so far. */ asked,
    close: () => new Promise((end) => { server.closeAllConnections(); server.close(end); }),
  })));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { origin } = await serveReader(Number(process.argv[2] || 0));
  console.log(`${origin}/r/`);
}
