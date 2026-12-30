// Which model answers free questions.
//   site    this site's own, free, over the network
//   own     the visitor's key, kept in this browser by the runtime's own byok.js
//   device  the one inside the browser, no network
//   none    code only: lines, limits, pills, who to call
import { deleteByokProfile, getSelectedByokProfile, upsertByokProfile } from "../runtime/byok.js";
import { DEVICE_PATH, deviceState } from "./device.js";

/** @typedef {"site" | "own" | "device" | "none"} Kind */
/** @typedef {{ key: string, model: string, router: string }} Setup */

const ASK_AGAIN = 60_000; // how long a "no" from the site's model is believed
const SLOW = 5_000; // a failure that took longer than this is not tried again at once

export class Models extends EventTarget {
  /** @type {Kind | null} */ #chosen = null;
  /** @type {(Setup & { id: string }) | null} */ #own = null;
  /** @type {{ up: boolean, at: number } | null} */ #site = null;
  /** @type {Promise<boolean> | null} */ #asking = null;
  #asked = 0; // which time the site was asked last; an answer to an earlier one is not kept

  /** @param {{ origin?: string, languageModel?: any }} [options] */
  constructor({ origin = location.origin, languageModel = /** @type {any} */ (globalThis).LanguageModel } = {}) {
    super();
    this.origin = origin;
    this.languageModel = languageModel; // null: do as if there were none
    const saved = getSelectedByokProfile();
    if (saved?.key) this.#own = { id: saved.id, key: saved.key, model: saved.model, router: saved.router };
  }

  /** The one that will be asked first. @returns {Promise<Kind>} */
  async current() { return (await this.order())[0] ?? "none"; }

  /**
   * Who to ask, best first. A chosen one comes first. After it only the model on the device may
   * step in: a question is never sent to a place the visitor did not pick.
   * @returns {Promise<Kind[]>}
   */
  async order() {
    const first = this.#chosen ?? (this.#own ? "own" : "site");
    if (first === "none") return [];
    /** @type {Kind[]} */
    const out = [];
    if (first === "own" && this.#own && navigator.onLine !== false) out.push("own");
    if (first === "site" && (await this.#siteUp())) out.push("site");
    if ((await deviceState(this.languageModel)) === "available") out.push("device");
    return out;
  }

  /** Choose one, or null to go back to the usual order. @param {Kind | null} kind */
  use(kind) { this.#chosen = kind; this.#changed(); }

  /** @returns {Promise<{ chosen: Kind | null, current: Kind, site: boolean, own: { model: string, router: string } | null, device: string }>} never the key */
  async status() {
    const [current, site, device] = await Promise.all([this.current(), this.#siteUp(), deviceState(this.languageModel)]);
    return { chosen: this.#chosen, current, site, own: this.#own && { model: this.#own.model, router: this.#own.router }, device };
  }

  /** Keep a key in this browser and use it. @param {{ key: string, model?: string, router?: string }} setup router: empty means the site's usual provider */
  saveKey({ key, model = "", router = "" }) {
    const clean = { key: String(key ?? "").trim(), model: String(model ?? "").trim(), router: String(router ?? "").trim() };
    if (!clean.key) throw new RangeError("The key is empty.");
    const { profile } = upsertByokProfile({ ...clean, id: this.#own?.id });
    this.#own = { ...clean, id: profile?.id || "" };
    this.use("own");
  }

  forgetKey() {
    if (this.#own?.id) deleteByokProfile(this.#own.id);
    this.#own = null;
    if (this.#chosen === "own") this.#chosen = null;
    this.#changed();
  }

  /** What the runtime's Engine needs to reach one of them. @param {Kind} kind @returns {{ byokKey?: string, modelOverride?: string, routerOverride?: string }} */
  engineOptions(kind) {
    // The site's own model takes no key and no choice of model: the runtime would treat either as the visitor paying.
    if (kind === "site") return {};
    // This address is answered inside the page (device.js). The key is only there because the runtime wants one.
    if (kind === "device") return { byokKey: "on-device", modelOverride: "on-device", routerOverride: `${this.origin}${DEVICE_PATH}` };
    if (kind === "own" && this.#own) return { byokKey: this.#own.key, modelOverride: this.#own.model, routerOverride: this.#own.router };
    throw new RangeError(`There is no model called ${kind} here.`);
  }

  /** A question did not get through. A quick refusal may be about that one agent, so the site is only
   * asked anew whether it is there. @param {Kind} kind @param {number} [ms] how long it took */
  failed(kind, ms = Infinity) {
    if (kind !== "site") return;
    this.#site = ms > SLOW ? { up: false, at: Date.now() } : null;
    this.#asked++;
    this.#asking = null;
    this.#changed();
  }

  /** @returns {Promise<boolean>} */
  #siteUp() {
    if (navigator.onLine === false) return Promise.resolve(false);
    if (this.#site && (this.#site.up || Date.now() - this.#site.at < ASK_AGAIN)) return Promise.resolve(this.#site.up);
    this.#asking ??= (async (mine) => {
      let up = false;
      try { up = (await fetch(`${this.origin}/api/llm/chat/completions`, { credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(4000) })).ok; } catch { /* no network */ }
      if (mine === this.#asked) { this.#site = { up, at: Date.now() }; this.#asking = null; }
      return up;
    })(++this.#asked);
    return this.#asking;
  }

  #changed() { this.dispatchEvent(new Event("change")); }
}
