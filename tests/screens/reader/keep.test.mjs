// The part that keeps the reader on the device: does it find every file by following the page, without a list?
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { extname } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const SITE = new URL("../../../site/", import.meta.url), ORIGIN = "https://works.example";
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".wasm": "application/wasm", ".woff2": "font/woff2", ".json": "application/json" };

/** The file behind a path. @param {string} path */
const fileOf = (path) => new URL(`.${path.endsWith("/") ? `${path}index.html` : path}`, SITE);

/**
 * Run the worker with a cache and a network made of plain objects.
 * @param {{ missing?: string, stores?: Map<string, Map<string, any>>, added?: string }} [options]
 *   missing: a path the server has lost. stores: what an earlier worker left. added: put at the end of every script, as a new version would
 */
function worker({ missing = "", stores = new Map(), added = "" } = {}) {
  const net = { asked: /** @type {string[]} */ ([]), up: true };
  const key = (/** @type {any} */ r) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;
  const caches = {
    open: async (/** @type {string} */ name) => { const store = stores.get(name) || stores.set(name, new Map()).get(name); return { put: async (/** @type {any} */ k, /** @type {any} */ v) => { store?.set(key(k), v); }, match: async (/** @type {any} */ k) => store?.get(key(k))?.clone() }; },
    keys: async () => [...stores.keys()], delete: async (/** @type {string} */ name) => stores.delete(name),
  };
  const fetch = async (/** @type {any} */ what) => {
    const { pathname } = new URL(key(what)), file = fileOf(pathname);
    net.asked.push(pathname);
    if (!net.up) throw new TypeError("Failed to fetch");
    if (pathname === missing || !existsSync(file)) return new Response("", { status: 404 });
    const type = TYPES[/** @type {keyof typeof TYPES} */ (extname(fileURLToPath(file)))] || "application/octet-stream", bytes = readFileSync(file);
    return new Response(added && type === "text/javascript" ? `${bytes}${added}` : bytes, { headers: { "content-type": type, "x-content-type-options": "nosniff" } });
  };
  /** @type {Record<string, (event: any) => void>} */ const on = {};
  const self = { addEventListener: (/** @type {string} */ type, /** @type {any} */ then) => { on[type] = then; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  const soon = (/** @type {() => void} */ then) => setTimeout(then, 0);
  vm.runInNewContext(readFileSync(new URL("r/sw.js", SITE), "utf8"), { self, caches, fetch, location: new URL(`${ORIGIN}/r/sw.js`), URL, Response, Blob, TextDecoder, setTimeout: soon, console, Date });
  /** What an event is answered with, once everything it started is done. */
  const fire = async (/** @type {string} */ type, event = {}) => {
    /** @type {any} */ let reply;
    const work = /** @type {any[]} */ ([]);
    on[type]({ ...event, waitUntil: (/** @type {any} */ p) => { work.push(p); }, respondWith: (/** @type {any} */ p) => { reply = p; } });
    await Promise.all(work);
    return reply;
  };
  const get = (/** @type {string} */ path, mode = "cors") => fire("fetch", { request: { url: ORIGIN + path, method: "GET", mode } });
  return { fire, get, stores, net };
}

test("following the page finds every part of the reader, also the ones that are only fetched later", async () => {
  const { fire, net } = worker();
  await fire("install");
  const kept = [...new Set(net.asked)];
  assert.equal(kept.length, net.asked.length, "each file is fetched once");
  for (const need of ["/r/", "/r/app.js", "/r/opener.js", "/r/camera.js", "/r/land.js", "/reader/session.js", "/reader/open.js", "/reader/models.js", "/reader/actions.js", "/ink/primer.js", "/ui/settings.js", "/ui/receipt.js", "/ui/dialogs.js", "/scan/worker.js", "/scan/vendor/zxing_reader.wasm", "/runtime/engine.js", "/paper/paper.css", "/ui/fonts.css", "/fonts/noto-hangul.woff2", "/fonts/atkinson-next.woff2"]) assert.ok(kept.includes(need), `${need} is not kept`);
  assert.ok(kept.length < 200, `${kept.length} files`);
  const bytes = kept.reduce((sum, path) => sum + readFileSync(fileOf(path)).length, 0);
  console.log(`${kept.length} files, ${(bytes / 1e6).toFixed(2)} MB`);
});

test("a new version with a part missing does not replace the one that works", async () => {
  const broken = worker({ missing: "/scan/worker.js" });
  await assert.rejects(broken.fire("install"));
  assert.deepEqual([...broken.stores.keys()].filter((name) => /\d/.test(name)), [], "nothing half fetched is left behind");
  assert.equal(broken.stores.get("reader-current")?.size ?? 0, 0, "and nothing points at it");
});

test("with no network every kept file comes back whole, from this worker and from one that starts later", async () => {
  const first = worker();
  await first.fire("install");
  const paths = [...first.net.asked];
  for (const it of [first, worker({ stores: first.stores })]) {
    it.net.up = false;
    for (const path of paths) {
      const reply = await it.get(path);
      assert.ok(Buffer.from(await reply.arrayBuffer()).equals(readFileSync(fileOf(path))), path);
      assert.equal(reply.headers.get("x-content-type-options"), "nosniff", "the rules the server sent stay with the file");
    }
  }
});

test("an open page keeps its version; the new one comes with the next visit", async () => {
  const first = worker();
  await first.fire("install");
  const later = worker({ stores: first.stores, added: "\n// the next version" });
  const isNew = async () => (await (await later.get("/r/camera.js")).text()).endsWith("next version");
  await later.get("/r/", "navigate"); // a moment after the page is up the worker looks for a new version, and finds one
  assert.equal(await isNew(), false);
  await later.get("/r/", "navigate");
  assert.equal(await isNew(), true);
  assert.equal([...later.stores.keys()].length, 2, "the pointer and one copy");
});

test("questions to a model, and what the page makes for a sheet, are never kept", async () => {
  const { fire, get } = worker();
  await fire("install");
  assert.equal(await get("/api/llm/chat"), undefined);
  assert.equal(await get("/ink/0123456789abcdef/facts"), undefined);
  assert.equal(await fire("fetch", { request: { url: `${ORIGIN}/r/`, method: "POST", mode: "cors" } }), undefined);
  assert.equal(await fire("fetch", { request: { url: "https://other.example/x", method: "GET", mode: "cors" } }), undefined);
});
