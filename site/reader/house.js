// Gives a sheet an address, so that the challenge's runtime can load it the way it loads any
// agent site: /ink/<digest>/agent-manifest.json, <name>.network.json and links.json.
// The network file is the text from the ink, not one byte changed. The manifest is written here,
// so a sheet cannot choose its own code, its own model or a partner of its own.
import { serve } from "./fetching.js";
import { toolsFor } from "./tools.js";
import { find_front_man } from "../runtime/generated/graph.gen.mjs";

const STORE = "ink"; // the same files for the service worker, which shows them in a tab
/** How many open sheets stand at each address in the store: one sheet can be open twice. @type {Map<string, number>} */
const held = new Map();

/** @param {import("./open.js").Opened} opened @param {string} origin */
export function manifestFor(opened, origin) {
  const { name, network, card, digest, partner } = opened;
  return {
    brand: card.title,
    networks: [{ name, front_man: find_front_man(network), hocon: `./${name}.network.json`, description: card.description, sample_queries: card.asks }],
    llm_router: { base_url: `${origin}/api/llm`, mock: false, publisher_funded: true, byok_router: "https://api.otari.ai/api/v1" },
    allowed_peers: partner ? [new URL(partner).origin] : [],
    peer_policy: { mode: "closed", deny_origins: [], note: "Asks only the site of the sheet's issuer, after the visitor agrees." },
    actions: { version: 1, module: `/reader/actions.js?ink=${digest}`, agentTools: [...toolsFor(opened).keys()] },
    deployment: { mode: "static", self_contained_runtime: true, browser_mock: false, direct_byok: true },
  };
}

/**
 * @param {import("./open.js").Opened} opened
 * @param {{ origin?: string }} [options]
 * @returns {Promise<{ base: string, files: Map<string, string>, leave: () => Promise<void> }>}
 */
export async function house(opened, { origin = location.origin } = {}) {
  const base = `${origin}/ink/${opened.digest}`;
  const files = new Map([
    [`${base}/agent-manifest.json`, JSON.stringify(manifestFor(opened, origin))],
    [`${base}/${opened.name}.network.json`, opened.networkText],
    [`${base}/links.json`, JSON.stringify({ networks: {} })],
  ]);
  const reply = (/** @type {string} */ text) => new Response(text, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  // The runtime asks for "<base>/./name". URL has already made that "<base>/name".
  const stop = serve(({ url, method }) => {
    const text = files.get(`${url.origin}${url.pathname}`);
    return text === undefined || (method !== "GET" && method !== "HEAD") ? null : reply(method === "HEAD" ? "" : text);
  });
  for (const url of files.keys()) held.set(url, (held.get(url) || 0) + 1);
  try {
    const store = await globalThis.caches?.open(STORE);
    if (store) await Promise.all([...files].map(([url, text]) => store.put(url, reply(text))));
  } catch { /* private windows may refuse. The page itself does not need the store */ }
  let left = false;
  return {
    base, files,
    async leave() {
      if (left) return;
      left = true;
      stop();
      for (const url of files.keys()) held.set(url, (held.get(url) || 1) - 1);
      try {
        const store = await globalThis.caches?.open(STORE);
        // The last one out takes the files along. Asked again here: the sheet may have been opened anew meanwhile.
        if (store) await Promise.all([...files.keys()].filter((url) => !held.get(url)).map((url) => store.delete(url)));
      } catch { /* nothing was stored */ }
    },
  };
}
