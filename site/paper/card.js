// What a magnet card says about an agent, taken from its network file and nothing else.

/** "little_oven_assistant" -> "Little oven assistant" */
const plain = (/** @type {string} */ name) => { const s = name.replace(/[_-]+/g, " ").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

/**
 * @param {string} name the network's name
 * @param {any} network
 * @param {Record<string, { as_of: string }> | null} [copies]
 * @param {string} [site] where the agent lives, if known
 * @returns {{ title: string, description: string, site: string, agents: string[], asks: string[], copies: { action: string, as_of: string }[] }}
 */
export function cardOf(name, network, copies = null, site = "") {
  const words = network.commondefs?.replacement_strings ?? {};
  /** @type {string[]} */
  const samples = (Array.isArray(network.metadata?.sample_queries) ? network.metadata.sample_queries : []).filter((/** @type {unknown} */ q) => typeof q === "string" && q.trim());
  // A question can be answered from paper. "Order one" needs the agent's own site, so questions go first.
  const isQuestion = (/** @type {string} */ q) => /[?\uFF1F]\s*$/.test(q.slice(-20));
  const asks = [...samples.filter(isQuestion), ...samples.filter((q) => !isQuestion(q))].slice(0, 3);
  return {
    title: typeof words.site_name === "string" && words.site_name.length < 60 ? words.site_name : name.split(/[_-]+/).map(plain).join(" "),
    description: typeof network.metadata?.description === "string" ? network.metadata.description : "",
    site,
    agents: agentsOf(network).map(plain),
    asks,
    copies: Object.entries(copies ?? {}).map(([action, { as_of }]) => ({ action, as_of })),
  };
}

/** The entries that think, as opposed to the tools they call. */
export const agentsOf = (/** @type {any} */ network) => /** @type {any[]} */ (network.tools ?? []).filter((t) => typeof t.instructions === "string").map((t) => String(t.name));
