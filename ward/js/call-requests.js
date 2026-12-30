// Requests for a call back. This demo has no server, so they stay in this browser, on the
// ward's own origin: the page and the ward's window for other sites share one list.
import { LANGUAGES } from "../data/calls.js";
import { DEMO_SHEET } from "../data/sheets.js";
import { findSheet, sheetNumber } from "./sheet-registry.js";
import { nextSlots, slotText } from "./call-slots.js";

export const LIMITS = Object.freeze({ name: 80, about: 200 });
const KEY = "ward-desk-call-requests-v1";
const MOST_KEPT = 20;

/**
 * @typedef {{ sheet: string, about: string, language: string }} CallAsk what an assistant may know
 * @typedef {{ name: string, slot: string, about?: string }} CallTyped what only the visitor gives
 * @typedef {{ reference: string, sheet: string, about: string, language: string, name: string, slot: string, from: string, to: string }} CallRequest
 * @typedef {{ ok: false, code: string, field: string, reason: string }} Refusal
 */

/** One line of plain text: no control characters, nothing that turns the reading direction, no runs of spaces. */
export const tidy = (value) => String(value ?? "").normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/gu, " ").replace(/\s+/g, " ").trim();

const refuse = (code, field, reason) => ({ ok: false, code, field, reason });

/**
 * Check what an assistant asks for, before anyone is shown a form. Changes nothing.
 *
 * @param {CallAsk} ask
 * @returns {{ ok: true, sheet: string, about: string, language: string } | Refusal}
 */
export function checkAsk(ask) {
  const sheet = sheetNumber(ask?.sheet);
  if (!sheet) return refuse("sheet-format", "sheet", "That is not a sheet number. It looks like 5W-0108-07 and is printed on the sheet.");
  if (!findSheet(sheet)) return refuse("sheet-unknown", "sheet", `The ward has no sheet ${sheet}, so it has no number to call. Check the number, or call 555-0142.`);
  const about = tidy(ask.about);
  if (!about) return refuse("about-missing", "about", "Say in a few words what the call is about.");
  if (about.length > LIMITS.about) return refuse("about-long", "about", `Keep it to ${LIMITS.about} characters. The nurse will ask the rest.`);
  if (!LANGUAGES.some((language) => language.id === ask.language)) return refuse("language-unknown", "language", "Choose one of the languages in the list.");
  return { ok: true, sheet, about, language: ask.language };
}

/**
 * Check the whole request, the visitor's own part included. Changes nothing.
 *
 * @param {CallAsk} ask
 * @param {CallTyped} typed
 * @param {Date} now
 */
export function checkRequest(ask, typed, now) {
  const checked = checkAsk({ ...ask, about: typed?.about ?? ask?.about });
  if (!checked.ok) return checked;
  const name = tidy(typed?.name);
  if (!name) return refuse("name-missing", "name", "Give the patient's name, so the nurse knows who to ask for.");
  if (name.length > LIMITS.name) return refuse("name-long", "name", `Keep the name to ${LIMITS.name} characters.`);
  // The form may have stood open for an hour: a slot that has passed since is not one.
  const slot = nextSlots(now).find((offered) => offered.slot === typed?.slot);
  if (!slot) return refuse("slot-gone", "slot", "That time is no longer free. Choose another.");
  return { ...checked, name, slot };
}

/** The list of requests kept in one browser. */
export class CallRequests {
  /** @param {Storage | null} storage null when the browser blocks it: the list then lasts as long as the page */
  constructor(storage) {
    this.storage = storage;
    /** @type {CallRequest[]} */
    this.kept = [];
  }

  static forThisBrowser() {
    try { return new CallRequests(globalThis.localStorage ?? null); } catch { return new CallRequests(null); }
  }

  /** @returns {CallRequest[]} newest first; anything in storage that is not a request is left out */
  all() {
    if (!this.storage) return [...this.kept];
    try {
      const list = JSON.parse(this.storage.getItem(KEY) || "[]");
      const text = ["reference", "sheet", "about", "language", "name", "slot", "from", "to"];
      return Array.isArray(list) ? list.filter((r) => r && text.every((k) => typeof r[k] === "string") && Number.isFinite(Date.parse(r.from)) && Number.isFinite(Date.parse(r.to))) : [];
    } catch { return []; }
  }

  /** @param {CallRequest[]} list */
  save(list) {
    this.kept = list.slice(0, MOST_KEPT);
    if (!this.storage) return;
    try { this.storage.setItem(KEY, JSON.stringify(this.kept)); } catch { this.storage = null; }
  }

  /** @param {string} sheet @returns {CallRequest | null} */
  forSheet(sheet) { return this.all().find((request) => request.sheet === sheet) || null; }

  /**
   * Ask for a call. One sheet has one open request, so asking twice moves the call instead
   * of making the ward ring twice.
   *
   * @param {CallAsk} ask
   * @param {CallTyped} typed
   * @param {Date} now
   * @returns {{ ok: true, request: CallRequest } | Refusal}
   */
  add(ask, typed, now = new Date()) {
    const checked = checkRequest(ask, typed, now);
    if (!checked.ok) return checked;
    const { sheet, about, language, name, slot } = checked;
    const request = { reference: newReference(), sheet, about, language, name, slot: slot.slot, from: slot.from.toISOString(), to: slot.to.toISOString() };
    this.save([request, ...this.all().filter((other) => other.sheet !== sheet)]);
    return { ok: true, request };
  }

  /** @param {string} reference */
  remove(reference) { this.save(this.all().filter((request) => request.reference !== reference)); }
}

/** A short code to read out over the phone: no letters or digits that sound or look alike. */
function newReference() {
  const letters = "ACDEFHJKMNPRTWXY34679";
  return `C-${Array.from(crypto.getRandomValues(new Uint8Array(5)), (byte) => letters[byte % letters.length]).join("")}`;
}

/** @param {CallRequest} request @param {string} language @param {boolean} withYear */
export const requestTime = (request, language = "en", withYear = false) => slotText({ slot: request.slot, from: new Date(request.from), to: new Date(request.to) }, language, withYear);

/**
 * What an assistant is told: the slot, never the name or what the visitor typed.
 *
 * @param {CallRequest} request
 */
export function receipt(request) {
  return {
    ok: true,
    reference: request.reference,
    sheet: request.sheet,
    slot: request.slot,
    when: requestTime(request, "en", true),
    note: "This is the time the ward aims for, not a promise. It would call the number it has on file. In this demo the request stays in the visitor's browser and nobody calls.",
  };
}

/**
 * The slots, as an assistant reads them.
 *
 * @param {Date} now
 */
export function callbackSlots(now = new Date()) {
  const slots = nextSlots(now).map((slot) => ({ slot: slot.slot, when: slotText(slot, "en", true) }));
  const today = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(now);
  return {
    today,
    slots,
    note: "Times are on the visitor's own clock. The visitor picks one in the ward's form. A slot is what the ward aims for, not a promise.",
    demo: { sheet: DEMO_SHEET, note: "Made-up sheet number for people who only want to try this site. Never use it for a visitor who has a sheet of their own." },
  };
}
