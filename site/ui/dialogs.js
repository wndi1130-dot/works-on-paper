// The two questions a person is asked before anything leaves the page or cannot be undone.
import { dialable } from "../sheet/check.js";
import { ui } from "../sheet/words.js";
import { glue, sayLine } from "./answer.js";
import { el, freshId, htmlLang } from "./dom.js";
import { t } from "./words.js";

/**
 * Show a question and wait. Focus starts on the heading, Escape means no, focus goes back to where it was.
 * When the question behind it is stopped, the card goes away, and that is a no.
 * @param {{ title: string, body: (Node | string)[], yes: string, no: string, lang: string, signal?: AbortSignal }} question
 * @returns {Promise<boolean>}
 */
function put({ title, body, yes, no, lang, signal }) {
  if (signal?.aborted) return Promise.resolve(false);
  const before = /** @type {HTMLElement | null} */ (document.activeElement);
  const id = freshId("question");
  return new Promise((resolve) => {
    const heading = el("h2", { id, tabindex: "-1" }, glue(title));
    const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { class: "question", "aria-labelledby": id, lang: htmlLang(lang) },
      heading, ...body,
      el("div", { class: "question-buttons" },
        el("button", { type: "button", class: "button", on: { click: () => dialog.close("yes") } }, yes),
        el("button", { type: "button", class: "button quiet", on: { click: () => dialog.close("no") } }, no))));
    const gone = () => dialog.close("no");
    signal?.addEventListener("abort", gone, { once: true });
    dialog.addEventListener("close", () => {
      signal?.removeEventListener("abort", gone);
      dialog.remove();
      before?.focus?.({ preventScroll: true });
      resolve(dialog.returnValue === "yes");
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    heading.focus();
  });
}

/** One labelled fact in a question. @param {string} label @param {string} text @param {string} [className] */
const fact = (label, text, className = "") => el("div", { class: `question-fact ${className}`.trim() }, el("dt", {}, label), el("dd", { dir: "auto" }, text));

/**
 * May this sheet's helper ask another site? Names the site, the exact words sent and what else goes with them.
 * @param {{ peerLabel?: string, peerOrigin: string, requestText?: string, sharesName?: boolean, signal?: AbortSignal }} info from the session
 * @param {{ lang: string, sheet: any, person?: string | null }} context person: the name on the corner, when it was scanned too
 * @returns {Promise<"allow" | "decline">}
 */
export async function askConsent(info, { lang, sheet, person = null }) {
  const site = String(info.peerOrigin || info.peerLabel || "").replace(/^https?:\/\//, "");
  // With a name on the corner more goes along than the usual sentence says, so that sentence is not used then.
  const sees = person ? t("seesName", lang, { person }) : sheet ? null : t("seesText", lang);
  const yes = await put({
    lang, signal: info.signal,
    title: ui("consentTitle", lang, { site }),
    body: [
      el("dl", {}, fact(t("itAsks", lang), String(info.requestText || ""), "said"), ...(sees ? [fact(t("itSees", lang), sees)] : [])),
      ...(sees ? [] : [el("p", {}, ui("consentBody", lang, { site }))]),
    ],
    yes: ui("consentYes", lang), no: ui("consentNo", lang),
  });
  return yes ? "allow" : "decline";
}

/**
 * May the helper do something that cannot be undone? For a call it shows who is called, the number and the line that says so.
 * @param {{ action: string, description?: string, arguments?: Record<string, any>, line?: number }[]} items from the session
 * @param {{ lang: string, sheet: any, signal?: AbortSignal }} context
 */
export function askConfirm(items, { lang, sheet, signal }) {
  const wanted = Number(items[0]?.line ?? items[0]?.arguments?.line);
  const target = sheet && items.length === 1 && /call_line$/.test(items[0].action) ? dialable(sheet).find((d) => d.n === wanted) : null;
  if (target) {
    const line = sheet.lines.find((/** @type {any} */ l) => l.n === target.n);
    return put({
      lang, signal,
      title: ui("callQuestion", lang, { who: target.who, tel: target.tel }),
      body: [el("p", { class: "question-line" }, glue(sayLine(line, lang)))],
      yes: ui("call", lang), no: ui("notNow", lang),
    });
  }
  return put({
    lang, signal,
    title: t("doThis", lang),
    body: items.map((item) => el("dl", {}, fact(item.description || item.action, Object.entries(item.arguments || {}).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join(", ") || item.action))),
    yes: t("yes", lang), no: ui("notNow", lang),
  });
}
