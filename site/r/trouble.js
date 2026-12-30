// One calm screen for each thing that can go wrong: what it is, what to do, and at most one way on.
import { callButton, glue, sayLine } from "../ui/answer.js";
import { el } from "../ui/dom.js";
import { sayDate, t } from "../ui/words.js";
import { dialable } from "../sheet/check.js";
import { ui } from "../sheet/words.js";

/** @typedef {{ again?: () => void, picture: () => void, anyway?: () => void }} Ways */

const HOW = { changed: "changedHow", past: "pastHow", unsigned: "unsignedHow" };

/**
 * @param {string} kind a result of troubleOf or gate, or "noSquare"
 * @param {string} lang @param {Ways} ways
 * @param {{ sheet?: any }} [about] the sheet, when it opened but is held back
 */
export function troubleView(kind, lang, ways, { sheet = null } = {}) {
  const title = kind === "changed" ? ui("changed", lang) : kind === "past" ? ui("pastDate", lang, { date: sayDate(sheet.until, lang) }) : kind === "unsigned" ? ui("notSigned", lang) : t(kind, lang);
  const how = t(HOW[/** @type {keyof typeof HOW} */ (kind)] || `${kind}How`, lang);
  // Each sentence starts a row of its own: what is wrong, then what to do.
  const heading = el("h1", { tabindex: "-1" }, ...glue(title).split(/(?<=\.\s|。)(?=\S)/).map((sentence) => el("span", { class: "sentence" }, sentence)));
  const buttons = [];
  if (kind === "refused" || kind === "noCamera") buttons.push(el("button", { type: "button", class: "button big", on: { click: ways.picture } }, ui("openPicture", lang)));
  else if (kind === "cameraBusy") {
    buttons.push(el("button", { type: "button", class: "button big", on: { click: ways.again } }, t("tryAgain", lang)));
    buttons.push(el("button", { type: "button", class: "button quiet", on: { click: ways.picture } }, ui("openPicture", lang)));
  } else if (kind === "broken") buttons.push(el("button", { type: "button", class: "button big", on: { click: () => location.reload() } }, t("tryAgain", lang)));
  else {
    buttons.push(el("button", { type: "button", class: "button big", on: { click: ways.again } }, t("openCamera", lang)));
    buttons.push(el("button", { type: "button", class: "button quiet", on: { click: ways.picture } }, ui("openPicture", lang)));
  }
  // An old or unsigned sheet still says whom to call: that is shown before anything else on it.
  const help = sheet && kind === "past" ? sheet.lines.filter((/** @type {any} */ l) => l.type === "urgent") : [];
  return {
    heading,
    node: el("section", { class: `trouble trouble-${kind}` },
      heading, el("p", { class: "trouble-how" }, how),
      el("div", { class: "empty-do" }, ...buttons),
      ...help.map((/** @type {any} */ line) => {
        const call = dialable(sheet).find((/** @type {any} */ d) => d.n === line.n);
        return el("div", { class: "trouble-urgent" }, el("p", {}, glue(sayLine(line, lang))), call ? callButton(call, lang) : null);
      }),
      ways.anyway ? el("button", { type: "button", class: "text-button", on: { click: ways.anyway } }, t("showAnyway", lang)) : null),
  };
}
