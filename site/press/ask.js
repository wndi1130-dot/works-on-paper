// A question put to the person at the press. Focus starts on the heading, Escape means no, and focus goes back to where it was.
import { el, freshId } from "../ui/dom.js";

/**
 * @param {{ title: string, body: (Node | string)[], yes: string, no: string }} question
 * @returns {Promise<boolean>}
 */
export function ask({ title, body, yes, no }) {
  const before = /** @type {HTMLElement | null} */ (document.activeElement);
  const id = freshId("ask");
  return new Promise((resolve) => {
    const heading = el("h2", { id, tabindex: "-1" }, title);
    const dialog = /** @type {HTMLDialogElement} */ (el("dialog", { class: "question", "aria-labelledby": id }, heading,
      ...body.map((part) => (typeof part === "string" ? el("p", {}, part) : part)),
      el("div", { class: "question-buttons" },
        el("button", { type: "button", class: "button", on: { click: () => dialog.close("yes") } }, yes),
        el("button", { type: "button", class: "button quiet", on: { click: () => dialog.close("no") } }, no))));
    dialog.addEventListener("close", () => {
      dialog.remove();
      before?.focus?.({ preventScroll: true });
      resolve(dialog.returnValue === "yes");
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    heading.focus();
  });
}
