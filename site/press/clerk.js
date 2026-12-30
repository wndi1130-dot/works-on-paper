// The clerk: the network paper_press, run by the challenge's unmodified engine at the root of this site.
// Everything it may do goes through the two actions in actions.js. What it says in words is not shown.
import { Engine } from "../runtime/engine.js";
import { TraceBus } from "../runtime/trace.js";
import { serveDevice } from "../reader/device.js";

const NETWORK = "paper_press";
const MANIFEST = "/agent-manifest.json";

/**
 * The engine runs the first network a manifest names. The site publishes several, so for this page the press stands first.
 * Nothing else about the manifest changes, and only this page sees it. Pure.
 * @param {any} manifest
 */
export function pressFirst(manifest) {
  const networks = Array.isArray(manifest?.networks) ? manifest.networks : [];
  const mine = networks.find((/** @type {any} */ n) => n?.name === NETWORK);
  if (!mine) throw new Error("This site's manifest does not publish the press.");
  return { ...manifest, networks: [mine, ...networks.filter((/** @type {any} */ n) => n !== mine)] };
}

/** Run `work` while this page's own manifest reads with the press first. Every other request passes untouched. @template T @param {() => Promise<T>} work */
async function withPressFirst(work) {
  const real = globalThis.fetch;
  const mine = new URL(MANIFEST, location.origin).href;
  globalThis.fetch = async (input, init) => {
    const address = new URL(input instanceof Request ? input.url : String(input), location.href).href;
    const answer = await real.call(globalThis, input, init);
    if (address !== mine || !answer.ok) return answer;
    return new Response(JSON.stringify(pressFirst(await answer.json())), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    return await work();
  } finally {
    globalThis.fetch = real;
  }
}

const DOES = /** @type {Record<string, string>} */ ({ put_lines: "put lines on the table", press_sheet: "asked to press the sheet" });

/** One row of the receipt for an event of the runtime's trace, or null. Pure. @param {any} event @param {Map<string, string>} agents span id to agent name @param {number} [began] when the question was asked, by the same clock */
export function stepOf(event, agents, began = 0) {
  const at = event.wall - began, tool = String(event.tool).replace(/^website_/, "");
  if (event.kind === "agent" && event.phase === "start") {
    agents.set(event.id, event.agent);
    return event.isTopFrontMan ? { at, depth: 0, who: event.agent, did: "heard" } : null;
  }
  if (event.kind !== "tool") return null;
  const who = agents.get(event.parent) ?? NETWORK;
  const depth = who === "press_clerk" ? 0 : 1;
  if (event.phase === "start" && event.toolKind === "agent") return { at, depth, who, did: "asked", what: `asked ${event.tool}` };
  if (event.phase !== "end") return null;
  if (event.status === "error") return { at, depth, who, did: "failed", what: `${tool} did not work` };
  if (event.toolKind === "agent") return { at, depth: 1, who: event.tool, did: "said" };
  return { at, depth, who, did: "ran", what: DOES[tool] ?? tool };
}

export class Clerk extends EventTarget {
  /** @type {Engine | null} */
  #engine = null;
  #key = "";
  #began = 0;
  /** Stops the model in this browser from being answered for. @type {(() => void) | null} */
  #leave = null;

  /**
   * @param {{ route: () => Promise<{ kind: string, options: { byokKey?: string, routerOverride?: string, modelOverride?: string } }>, confirm: () => Promise<boolean> }} options
   *   route: which model answers, as the engine takes it. confirm: puts the question of the press to the person.
   */
  constructor({ route, confirm }) {
    super();
    this.route = route;
    this.confirm = confirm;
  }

  async #ready() {
    const { kind, options } = await this.route();
    if (kind === "none") throw new Error("No model is answering here.");
    if (kind === "device") this.#leave ??= serveDevice(location.origin);
    const key = JSON.stringify(options);
    if (this.#engine && this.#key === key) return this.#engine;
    const trace = new TraceBus();
    const engine = new Engine({ originUrl: location.origin, trace, ...options });
    engine.onConsent = async () => "decline"; // this network has no partner, so nothing may leave through one
    /** @type {any} */ (engine).onActionConfirm = async (/** @type {any[]} */ items) => items.every((item) => item.action === "press_sheet") && this.confirm();
    const agents = new Map();
    trace.addEventListener("event", (/** @type {any} */ { detail }) => {
      const step = stepOf(detail, agents, this.#began);
      if (step) this.dispatchEvent(new CustomEvent("step", { detail: step }));
      if (detail.kind === "agent_result" && detail.agent === "family_at_home") this.dispatchEvent(new CustomEvent("asks", { detail: detail.text }));
    });
    await withPressFirst(() => engine.loadTop());
    this.#key = key;
    return (this.#engine = engine);
  }

  /** Give the clerk a note. A new note starts a new conversation. @param {string} note */
  async read(note) {
    const engine = await this.#ready();
    engine.resetHistory();
    this.#began = Date.now();
    await engine.runTurn(`Turn this note into lines for the family.\n\nThe note:\n${note}`);
  }

  /** Tell the clerk something about the lines on the table. @param {string} text @param {{ note: string, lines: string[] }} table */
  async tell(text, { note, lines }) {
    const engine = await this.#ready();
    const seen = engine.history.length ? "" : `\n\nThe note:\n${note}`;
    this.#began = Date.now();
    await engine.runTurn(`${text}${seen}\n\nThe lines on the table now:\n${lines.join("\n") || "none"}`);
  }
}
