// One wrapper around the page's fetch, shared by everything here that answers an address
// from inside the page: the files of a sheet (house.js) and the model on the device (device.js).
// When the last of them leaves, the page's own fetch is put back.

/** @typedef {{ url: URL, method: string, signal: AbortSignal | null, text: () => Promise<string> }} Ask */
/** @typedef {(ask: Ask) => Response | Promise<Response> | null} Route null: not mine */

/** @type {Set<Route>} */
const routes = new Set();
/** @type {typeof fetch | null} */
let real = null;
let inPlace = false; // also while something else is wrapped around it: then it is still reached, and put in once only

/** @type {typeof fetch} */
const wrapped = (input, init) => {
  const whole = typeof Request === "function" && input instanceof Request ? input : null;
  let url;
  try { url = new URL(whole ? whole.url : String(input), globalThis.location?.href); } catch { /* the real one says what is wrong */ }
  if (url) {
    const ask = {
      url,
      method: String(init?.method || whole?.method || "GET").toUpperCase(),
      signal: init?.signal || whole?.signal || null,
      text: async () => (init?.body != null ? new Response(init.body).text() : whole ? whole.clone().text() : ""),
    };
    for (const route of routes) {
      const answer = route(ask);
      if (answer) return Promise.resolve(answer);
    }
  }
  return /** @type {typeof fetch} */ (real).call(globalThis, input, init);
};

/** Answer some addresses from inside the page. @param {Route} route @returns {() => void} stop answering them */
export function serve(route) {
  if (!inPlace) {
    real = globalThis.fetch;
    globalThis.fetch = wrapped;
    inPlace = true;
  }
  routes.add(route);
  return () => {
    if (!routes.delete(route) || routes.size) return;
    // Something loaded later may have wrapped this wrapper. Then it stays, and passes everything on.
    if (globalThis.fetch !== wrapped || !real) return;
    globalThis.fetch = real;
    inPlace = false;
  };
}
