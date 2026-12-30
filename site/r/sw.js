// Keeps the reader on the device, so that a sheet opens with no network after one visit.
// There is no list of files to forget: it starts at the page and follows its imports, styles, fonts and workers.
// A new version is fetched whole beside the old one and takes over at the next visit, so parts of two versions never mix.
const POINTER = "reader-current";
const EVERY_MS = 10 * 60 * 1000;
const LATER_MS = 4000; // looking for a new version must not hold up the sheet that is being opened
// The page, and the files whose address is put together only when they are needed, so that nobody can follow it.
const START = ["./", "../runtime/engine.js", "../reader/actions.js", "../scan/vendor/zxing_reader.wasm"];
const MOST = 300;
// Answered by a model, or made in the page for the sheet that is open: /ink/<digest>/. The modules in /ink/ are files like any other.
const NOT_FILES = /^\/(api|device)\/|^\/ink\/[0-9a-f]{16,}\//;

const worker = /** @type {any} */ (self);
worker.addEventListener("install", (/** @type {any} */ event) => event.waitUntil(refresh().then(() => worker.skipWaiting())));
worker.addEventListener("activate", (/** @type {any} */ event) => event.waitUntil(worker.clients.claim()));
worker.addEventListener("fetch", (/** @type {any} */ event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (NOT_FILES.test(url.pathname)) return;
  const visit = request.mode === "navigate";
  if (visit && newer) { inUse = null; newer = false; }
  event.respondWith(answer(request, url));
  if (visit) event.waitUntil(new Promise((done) => setTimeout(done, LATER_MS)).then(refreshSometimes));
});

/** From the device when it is there, else from the network. @param {Request} request @param {URL} url */
async function answer(request, url) {
  const copy = await current();
  const kept = await copy?.match(url.origin + url.pathname);
  if (!kept) return fetch(request);
  // "?ink=<digest>" tells a module which sheet it is for. The file is the same, but a module reads its own address, and the
  // kept file would give it the one without the digest. A reply without an address takes the one that was asked for.
  return url.search ? new Response(kept.body, { status: kept.status, headers: kept.headers }) : kept;
}

/** The copy in use, looked up once for as long as this worker runs. @type {Promise<Cache | null> | null} */
let inUse = null;
let newer = false; // a newer copy is there and waits for the next visit
const current = () => (inUse ??= find());
async function find() {
  const pointer = await caches.open(POINTER);
  const name = await (await pointer.match("/name"))?.text();
  if (!name) inUse = null; // nothing yet: look again the next time
  return name ? caches.open(name) : null;
}

let last = 0;
async function refreshSometimes() {
  if (Date.now() - last < EVERY_MS) return;
  last = Date.now();
  try { await refresh(); } catch { /* no network: what is here stays */ }
}

/** Fetch everything the reader needs into a cache of its own, then point at it. Throws when a part is missing, and the old one stays. */
async function refresh() {
  await current(); // an open page goes on with the copy it started with, also if nothing was asked of this worker yet
  const name = `reader-${Date.now()}`;
  const cache = await caches.open(name);
  try {
    const seen = new Set();
    let wave = START.map((path) => new URL(path, location.href).href);
    while (wave.length) {
      wave.forEach((url) => seen.add(url));
      if (seen.size > MOST) throw new Error("More files than a reader can have");
      const found = await Promise.all(wave.map((url) => take(url, cache)));
      wave = [...new Set(found.flat())].filter((url) => !seen.has(url));
    }
  } catch (error) { await caches.delete(name); throw error; }
  await (await caches.open(POINTER)).put("/name", new Response(name));
  newer = true;
  for (const old of await caches.keys()) if (/^reader-\d+$/.test(old) && old !== name) await caches.delete(old);
}

/** Store one file and name the files it asks for. @param {string} url @param {Cache} cache @returns {Promise<string[]>} */
async function take(url, cache) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const type = response.headers.get("content-type") || "";
  const text = /javascript|css|html/.test(type) ? await response.clone().text() : "";
  await cache.put(url, response);
  return links(text, type, url);
}

/** The files of this site that a file names. @param {string} text @param {string} type @param {string} base */
function links(text, type, base) {
  const rules = type.includes("css") ? [/url\(\s*["']?([^"')]+)["']?\s*\)/g, /@import\s+["']([^"']+)["']/g]
    : type.includes("html") ? [/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"/g]
      : [/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g, /new URL\(\s*["'](\.{0,2}\/?[^"']+)["']\s*,\s*import\.meta\.url\s*\)/g];
  const out = [];
  for (const rule of rules) for (const [, path] of text.matchAll(rule)) {
    let url;
    try { url = new URL(path, base); } catch { continue; }
    url.hash = ""; url.search = "";
    if (url.origin === location.origin && /\.(js|mjs|css|woff2|wasm|json|svg)$/.test(url.pathname)) out.push(url.href);
  }
  return out;
}
