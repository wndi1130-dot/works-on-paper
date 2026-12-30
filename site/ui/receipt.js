// The receipt: what each agent did, in the order it happened, on thermal paper.
import { el, htmlLang } from "./dom.js";
import { sayTime, t } from "./words.js";

/** @typedef {import("../reader/steps.js").Step} Step */

/**
 * One step in plain words. The session already writes most of them. The question itself is at the top.
 * Of an answer the numbers of the lines are shown, such as [9]; a plain agent's own words are on the screen already. Pure.
 * @param {Step} step @param {string} lang
 */
export function stepWords({ did, what }, lang) {
  if (did === "heard") return t("didHeard", lang);
  if (did !== "said") return what;
  return /^[[“]/.test(what) ? `${t("didSaid", lang)}: ${what}` : t("didSaid", lang);
}

export class Receipt {
  /** @param {HTMLElement} host @param {{ lang?: string }} [options] */
  constructor(host, { lang = "en" } = {}) {
    this.lang = lang;
    this.list = el("ol", { class: "receipt-steps", role: "list" });
    this.head = el("p", { class: "receipt-head" });
    this.foot = el("p", { class: "receipt-foot" });
    this.node = el("section", { class: "receipt", lang: htmlLang(lang), "aria-label": t("receipt", lang), hidden: true }, this.head, this.list, this.foot);
    host.append(this.node);
  }

  /** A new question: a clean strip with the question at the top. @param {string} title */
  start(title) {
    this.clear();
    this.head.append(el("span", {}, sayTime(new Date(), this.lang)), el("q", { dir: "auto" }, title));
    this.node.hidden = false;
  }

  /** @param {Step} step */
  step(step) {
    const seconds = new Intl.NumberFormat(this.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(step.at / 1000);
    const row = el("li", { "data-did": step.did },
      el("span", { class: "receipt-who" }, step.who),
      el("span", { class: "receipt-at" }, seconds),
      el("span", { class: "receipt-did", dir: "auto" }, stepWords(step, this.lang)));
    row.style.setProperty("--depth", String(Math.min(3, Math.max(0, step.depth || 0))));
    this.list.append(row);
    this.node.hidden = false;
  }

  /** @param {{ by: "agents" | "code" } | null} answer null when it was stopped */
  end(answer) {
    this.foot.textContent = !answer ? t("stopped", this.lang) : t(answer.by === "agents" ? "byAgents" : "byCode", this.lang);
  }

  clear() {
    this.head.replaceChildren();
    this.list.replaceChildren();
    this.foot.replaceChildren();
    this.node.hidden = true;
  }
}
