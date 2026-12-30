// Local server: the home site on localhost and the ward's site on 127.0.0.1, so the browser treats them as two origins.
//   node tools/serve.mjs [--port 8787] [--published]
// Headers come from each site's vercel.json, so a policy that breaks a page breaks it here first.
// The only change: the two loopback origins are added where the policy allows https, since local sites have no https.
// Files in .dev/site and .dev/ward win: samples pressed for these local addresses go there. With --published they are left out.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, posix, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";

const LOCAL_ORIGINS = "http://localhost:* http://127.0.0.1:*";
const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm",
  ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json", ".mp4": "video/mp4",
};

/** Turn a vercel.json "source" (/ink/(.*), /:path*, /((?!bridge/).*)) into a test on the pathname. Groups are regular expressions already. */
function matcher(source) {
  let pattern = "", depth = 0, group = "";
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "(" || depth > 0) {
      group += c;
      if (c === "(") depth++;
      if (c === ")" && --depth === 0) { pattern += group; group = ""; }
    } else if (c === ":") {
      const [, name, star] = source.slice(i).match(/^:(\w+)(\*?)/) || [];
      if (!name) throw new Error(`Cannot read the source ${source}`);
      pattern += star ? ".*" : "[^/]+";
      i += name.length + star.length;
    } else pattern += c.replace(/[.*+?^${}|[\]\\]/g, "\\$&");
  }
  const re = new RegExp(`^${pattern}$`);
  return (pathname) => re.test(pathname);
}

function headerRules(folder) {
  // The home site deploys from the repository root, so that api/ goes with it. The ward deploys from its own folder.
  const file = folder === "site" ? join(ROOT, "vercel.json") : join(ROOT, folder, "vercel.json");
  if (!existsSync(file)) return [];
  const config = JSON.parse(readFileSync(file, "utf8"));
  return (config.headers || []).map((rule) => ({ test: matcher(rule.source), headers: rule.headers }));
}

/** The one spelling of a path, so that a header is chosen for the same file that is sent. Null when it cannot be read. @param {string} pathname */
function plain(pathname) {
  try { return posix.normalize(`/${decodeURIComponent(pathname).replaceAll("\\", "/")}`); } catch { return null; }
}

async function find(folder, pathname, published) {
  const clean = pathname.slice(1);
  for (const base of published ? [join(ROOT, folder)] : [join(ROOT, ".dev", folder), join(ROOT, folder)]) {
    let file = join(base, clean);
    if (!(file + sep).startsWith(base + sep)) continue;
    if (pathname.endsWith("/") || clean === "") file = join(file, "index.html");
    try { return { file, body: await readFile(file) }; } catch { /* try the next place */ }
  }
  return null;
}

/** Run a Vercel-style web handler from api/ for the home site. */
async function runApi(request, response, pathname, origin) {
  const file = join(ROOT, `${pathname.replace(/^\//, "")}.js`);
  if (!file.startsWith(join(ROOT, "api") + sep) || !existsSync(file)) return false;
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const init = { method: request.method, headers: request.headers };
  if (!["GET", "HEAD"].includes(request.method)) init.body = Buffer.concat(chunks);
  const module = await import(pathToFileURL(file).href);
  const handler = module[request.method] || module.default;
  if (!handler) { response.writeHead(405, { allow: ["GET", "HEAD", "POST", "OPTIONS"].filter((method) => module[method]).join(", ") }).end(); return true; }
  const answer = await handler(new Request(origin + request.url, init));
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  if (answer.body) for await (const chunk of answer.body) response.write(chunk);
  response.end();
  return true;
}

export function serve({ folder, host, port, published = false }) {
  let origin = `http://${host}:${port}`; // port 0: any that is free, known once it listens
  const rules = headerRules(folder);
  const server = createServer(async (request, response) => {
    try {
      const { pathname: asked, search } = new URL(origin + request.url), pathname = plain(asked);
      if (pathname === null) return void response.writeHead(400, { "content-type": "text/plain; charset=utf-8" }).end("This address cannot be read");
      if (folder === "site" && pathname.startsWith("/api/") && (await runApi(request, response, pathname, origin))) return;
      const headers = { "cache-control": "no-store" };
      for (const rule of rules) if (rule.test(pathname)) for (const h of rule.headers) headers[h.key.toLowerCase()] = h.value;
      const policy = headers["content-security-policy"];
      if (policy) headers["content-security-policy"] = policy.replace(/(connect-src|frame-src)([^;]*\bhttps:[^;]*)/g, `$1$2 ${LOCAL_ORIGINS}`);
      headers["cache-control"] = "no-store";
      const found = await find(folder, pathname, published);
      if (!found) {
        if (!extname(pathname) && !pathname.endsWith("/") && (await find(folder, `${pathname}/`, published))) {
          response.writeHead(308, { location: `${pathname}/${search}` });
          return response.end();
        }
        response.writeHead(404, { ...headers, "content-type": "text/plain; charset=utf-8" });
        return response.end("Not found");
      }
      headers["content-type"] = headers["content-type"] || TYPES[extname(found.file)] || "application/octet-stream";
      // Text goes out packed, as it does from the real host, so that a slow phone can be tried here.
      if (/^text\/|json|javascript|svg|wasm/.test(headers["content-type"]) && /\bbr\b/.test(String(request.headers["accept-encoding"]))) {
        found.body = brotliCompressSync(found.body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
        Object.assign(headers, { "content-encoding": "br", vary: "accept-encoding" });
      }
      response.writeHead(200, headers);
      response.end(request.method === "HEAD" ? undefined : found.body);
    } catch (error) {
      if (response.headersSent) return response.destroy(); // a stream that broke off half way
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end(`Server error: ${error.message}`);
    }
  });
  return new Promise((done, fail) => server.once("error", fail).listen(port, host === "localhost" ? "localhost" : host, () => { origin = `http://${host}:${server.address().port}`; done({ origin, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }) }); }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf("--port");
  const port = at > 0 ? Number(process.argv[at + 1]) : 8787, published = process.argv.includes("--published");
  const home = await serve({ folder: "site", host: "localhost", port, published });
  const ward = await serve({ folder: "ward", host: "127.0.0.1", port: port + 1, published });
  console.log(`home ${home.origin}\nward ${ward.origin}`);
}
