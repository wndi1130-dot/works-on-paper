// The ward's page. Its forms and its assistant call the same methods here, so both follow
// one set of rules. The page works when the assistant does not.
import { LANGUAGES } from "../data/calls.js";
import { fillSlots, make } from "./call-form.js";
import { CallRequests, callbackSlots, checkAsk, checkRequest, receipt, requestTime } from "./call-requests.js";
import { languageName } from "./call-words.js";
import { checkSheet, sheetNumber } from "./sheet-registry.js";

const byId = (id) => document.getElementById(id);
const plain = (id) => byId(id).textContent.replace(/\s+/g, " ").trim();
const CALL_FIELDS = ["sheet", "name", "about", "language", "slot"];

export class WardPage {
  /** @type {WardPage} the one page object, shared with site.js and site-actions.js */
  static page;

  constructor(requests = CallRequests.forThisBrowser()) {
    this.requests = requests;
    /** What the visitor typed in the assistant's dialog, until the call it belongs to runs. */
    this.typed = null;
    byId("call-language").replaceChildren(...LANGUAGES.map((language) => {
      const option = make("option", language.id === "en" ? language.name : `${language.name} (${language.english})`);
      option.value = language.id;
      return option;
    }));
    byId("call-language").value = "en";
    fillSlots(byId("call-slot"), "en");
    byId("sheet-form").addEventListener("submit", (event) => this.submitSheet(event));
    byId("call-form").addEventListener("submit", (event) => this.submitCall(event));
    // Slots go by while the page stays open.
    byId("call-slot").addEventListener("focus", () => fillSlots(byId("call-slot"), "en"));
    // The ward's window for other sites keeps its requests in the same list.
    globalThis.addEventListener?.("storage", () => this.showRequests());
    this.showRequests();
  }

  // Reads. None of them changes the page.

  /** The facts that only the page holds, read from the page so there is one copy. */
  facts() {
    return {
      ward: plain("about-ward"),
      visiting_hours: plain("visiting-hours"),
      visiting_rules: plain("visiting-rules"),
      way_here: plain("way-steps"),
      also: plain("way-more"),
      phone: plain("ward-phone"),
      emergency: plain("call-urgent"),
      made_up: plain("made-up"),
    };
  }

  /** The free slots, and what this visitor has asked for here. No names. */
  slots(now = new Date()) {
    const asked = this.requests.all().map((request) => ({ reference: request.reference, sheet: request.sheet, when: requestTime(request, "en", true) }));
    return { ...callbackSlots(now), asked };
  }

  /** @param {{ sheet: string, about: string, language: string }} ask */
  checkAsk(ask) { return checkAsk(ask); }

  // The one change.

  /**
   * Keep what the visitor typed in the assistant's dialog for the call they just confirmed.
   * It goes this way, not through the assistant, so no model sees the name.
   *
   * @returns {import("./call-requests.js").Refusal | null}
   */
  confirmTyped(ask, typed, now = new Date()) {
    const checked = checkRequest(ask, typed, now);
    if (!checked.ok) return checked;
    this.typed = { ask: JSON.stringify(ask), typed };
    return null;
  }

  /** The assistant's call, once the visitor has confirmed it in the dialog. */
  askFromAssistant(ask) {
    const ready = this.typed;
    this.typed = null;
    const checked = checkAsk(ask);
    if (!checked.ok) return checked;
    if (!ready || ready.ask !== JSON.stringify(ask)) {
      return { ok: false, code: "not-confirmed", field: "name", reason: "The ward's form was not filled in, so nothing was asked. The form on this page does the same." };
    }
    const result = this.askForCall(ask, ready.typed);
    return result.ok ? receipt(result.request) : result;
  }

  /**
   * @param {{ sheet: string, about: string, language: string }} ask
   * @param {{ name: string, slot: string, about?: string }} typed
   */
  askForCall(ask, typed, now = new Date()) {
    const result = this.requests.add(ask, typed, now);
    if (!result.ok) return result;
    this.showCallErrors(null);
    const done = byId("call-done");
    done.textContent = `The request is in: ${requestTime(result.request)}. Reference ${result.request.reference}. It is kept in this browser only.`;
    done.hidden = false;
    this.showRequests();
    return result;
  }

  // What the page shows.

  showSheet(result) {
    const box = byId("sheet-result");
    const title = result.current ? "Yes, it is current" : result.known ? "No, there is a newer sheet" : "The ward does not know this number";
    box.className = `result ${result.current ? "good" : result.known ? "old" : ""}`.trim();
    box.replaceChildren(make("strong", title), make("p", result.note));
    box.hidden = false;
  }

  /** @param {{ field: string, reason: string } | null} refusal */
  showCallErrors(refusal) {
    for (const name of CALL_FIELDS) {
      const wrong = refusal?.field === name;
      byId(`call-${name}-error`).textContent = wrong ? refusal.reason : "";
      byId(`call-${name}-error`).hidden = !wrong;
      byId(`call-${name}`).setAttribute("aria-invalid", String(wrong));
    }
  }

  showRequests() {
    const list = this.requests.all();
    byId("call-kept").hidden = list.length === 0;
    byId("call-list").replaceChildren(...list.map((request) => {
      const item = make("li");
      const text = make("p");
      text.append(make("strong", requestTime(request)), make("span", `Sheet ${request.sheet}, for ${request.name}, in ${languageName(request.language)}`), make("span", request.about), make("span", `Reference ${request.reference}`));
      const remove = make("button", "Remove", "plain");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove the request for ${requestTime(request)}`);
      remove.addEventListener("click", () => this.removeRequest(request.reference));
      item.append(text, remove);
      return item;
    }));
  }

  // The page's own forms. Only these move focus: the assistant may act while someone types.

  submitSheet(event) {
    event.preventDefault();
    const input = byId("sheet-number");
    const wrong = sheetNumber(input.value) === null;
    const result = checkSheet(input.value);
    byId("sheet-number-error").textContent = wrong ? result.note : "";
    byId("sheet-number-error").hidden = !wrong;
    input.setAttribute("aria-invalid", String(wrong));
    if (wrong) {
      byId("sheet-result").hidden = true;
      input.focus();
    } else {
      this.showSheet(result);
    }
  }

  submitCall(event) {
    event.preventDefault();
    const value = (name) => byId(`call-${name}`).value;
    const result = this.askForCall({ sheet: value("sheet"), about: value("about"), language: value("language") }, { name: value("name"), slot: value("slot") });
    if (result.ok) {
      for (const name of ["sheet", "name", "about"]) byId(`call-${name}`).value = "";
      return;
    }
    byId("call-done").hidden = true;
    if (result.code === "slot-gone") fillSlots(byId("call-slot"), "en");
    this.showCallErrors(result);
    byId(`call-${result.field}`).focus();
  }

  removeRequest(reference) {
    this.requests.remove(reference);
    byId("call-done").hidden = true;
    this.showRequests();
    // The button that had focus is gone. Stay near it.
    if (byId("call-kept").hidden) byId("call-sheet").focus(); else byId("call-kept-heading").focus();
  }
}

// Node tests import the modules around this one. There is no page there.
if (typeof document !== "undefined") WardPage.page = new WardPage();
