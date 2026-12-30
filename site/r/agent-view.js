// A plain agent that came out of a square, such as the pizza magnet: what it is, what to ask, the age of what it knows, and the talk.
import { cardOf } from "../paper/card.js";
import { renderCard } from "../paper/paper.js";
import { el } from "../ui/dom.js";
import { sayDate, t } from "../ui/words.js";

/**
 * Text of a model as plain blocks: paragraphs, lists and bold. Everything else stays as the characters it is. Pure.
 * @param {string} text @returns {{ kind: "p" | "li", parts: { bold: boolean, text: string }[] }[]}
 */
export function blocks(text) {
  return text.split(/\n+/).map((row) => row.trim()).filter((row) => row && !/^[|:\-\s]+$/.test(row)).map((row) => {
    const item = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(row);
    const plain = (item ? item[1] : row).replace(/^#{1,6}\s+/, "").replace(/^\||\|$/g, "").replace(/\s*\|\s*/g, ", ").trim();
    const parts = plain.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) => (/^\*\*[^*]+\*\*$/.test(part) ? { bold: true, text: part.slice(2, -2) } : { bold: false, text: part }));
    return { kind: item ? "li" : "p", parts };
  });
}

/** @param {string} text */
function talk(text) {
  /** @type {HTMLElement[]} */ const out = [];
  for (const { kind, parts } of blocks(text)) {
    const inside = parts.map((p) => (p.bold ? el("b", {}, p.text) : p.text));
    if (kind === "p") out.push(el("p", {}, ...inside));
    else {
      if (out.at(-1)?.tagName !== "UL") out.push(el("ul", {}));
      out.at(-1)?.append(el("li", {}, ...inside));
    }
  }
  return out;
}

export class AgentView {
  /** @param {{ opened: any, photo: HTMLCanvasElement | null, code: any, lang: string, thread?: HTMLElement | null, onAsk: (text: string) => void, onAnother: () => void }} options thread: the talk so far, when only the language has changed */
  constructor({ opened, photo, code, lang, thread, onAsk, onAnother }) {
    this.lang = lang;
    const { card, copies, seal } = opened;
    this.heading = el("h1", { tabindex: "-1" }, card.title);
    this.thread = thread ?? el("ol", { class: "thread", role: "list", "aria-label": card.title });
    const dates = Object.values(copies || {}).map((/** @type {any} */ c) => c.as_of).sort();
    const picture = photo ? el("div", { class: "card-photo" }, photo) : renderCard(cardOf(opened.name, opened.network, copies), { code, sizes: opened.sizes, keyId: seal.keyId });
    const site = card.site ? String(card.site).replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
    this.node = el("div", { class: "agent-view" },
      el("figure", { class: "magnet", "aria-hidden": "true" }, picture),
      el("section", { class: "agent-about" },
        this.heading,
        el("p", { class: "agent-what", dir: "auto" }, card.description),
        el("p", { class: "agent-date" }, dates.length ? t("itKnows", lang, { date: sayDate(dates[0], lang) }) : t("itHasNoCopy", lang)),
        el("p", {}, t(site ? "goHome" : "goHomeNoSite", lang)),
        site ? el("p", {}, el("a", { class: "button quiet", href: card.site, rel: "noopener noreferrer", target: "_blank" }, t("visit", lang, { site }))) : null),
      card.asks?.length ? el("section", { class: "agent-asks" }, el("h2", {}, t("youCanAsk", lang)),
        el("ul", { role: "list" }, ...card.asks.map((/** @type {string} */ ask) => el("li", {}, el("button", { type: "button", class: "text-button", on: { click: () => onAsk(ask) } }, ask))))) : null,
      this.thread,
      el("section", { class: "standing" },
        el("p", { class: "sender" }, seal.state === "good" ? t("keyIs", lang, { key: seal.keyId }) : t("unsignedPlain", lang)),
        el("button", { type: "button", class: "text-button", on: { click: onAnother } }, t("another", lang))));
  }

  /** A question joins the talk. Returns the place its answer goes. @param {string} text */
  question(text) {
    const place = el("div", { class: "thread-answer" }, el("p", { class: "thinking", "aria-hidden": "true" }));
    this.thread.append(el("li", {}, el("p", { class: "thread-question", dir: "auto" }, text), place));
    return place;
  }

  /** @param {HTMLElement} place @param {{ words: string | null } | null} answer @param {string} otherwise the key of what is said when there is no answer @param {Node | null} more */
  answer(place, answer, otherwise, more) {
    place.replaceChildren(...(answer?.words ? talk(answer.words) : [el("p", { "data-t": otherwise }, t(otherwise, this.lang))]), ...(more ? [more] : []));
    for (const p of place.children) p.setAttribute("dir", "auto");
  }

  /** Where someone who cannot see the page starts. */
  focus() { this.heading.focus({ preventScroll: true }); }

  destroy() { this.node.remove(); }
}
