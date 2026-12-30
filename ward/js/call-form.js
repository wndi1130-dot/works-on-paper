// The fields only the visitor fills in: whose sheet it is, what about, and when. The page's
// confirmation dialog and the ward's window for other sites both show these.
import { LIMITS } from "./call-requests.js";
import { nextSlots, slotText } from "./call-slots.js";
import { words } from "./call-words.js";

/** @param {string} tag @param {string} text @param {string} className */
export function make(tag, text = "", className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

/** Fill a time list with the slots that are free now. Keeps the choice when it is still there. */
export function fillSlots(select, language, now = new Date()) {
  const before = select.value;
  const slots = nextSlots(now);
  select.replaceChildren(...slots.map((slot) => {
    const option = make("option", slotText(slot, language));
    option.value = slot.slot;
    return option;
  }));
  select.value = slots.some((slot) => slot.slot === before) ? before : slots[0].slot;
}

/** One label, its control and its error line. */
function field(id, label, control) {
  const wrap = make("div", "", "field");
  const title = make("label", label);
  title.htmlFor = id;
  control.id = id;
  const error = make("p", "", "field-error");
  error.id = `${id}-error`;
  error.hidden = true;
  error.setAttribute("role", "alert"); // the focus may be in the field already, and then nothing else reads it out
  control.setAttribute("aria-describedby", error.id);
  wrap.append(title, control, error);
  return { wrap, control, error };
}

export class CallFields {
  /**
   * @param {{ about: string, language: string }} ask
   * @param {{ language?: string, name?: string, prefix?: string }} options language is the form's own
   */
  constructor(ask, { language = "en", name = "", prefix = "call-check" } = {}) {
    this.language = language;
    const who = document.createElement("input");
    Object.assign(who, { type: "text", autocomplete: "off", required: true, value: name });
    who.maxLength = LIMITS.name;
    const about = document.createElement("textarea");
    Object.assign(about, { rows: 2, required: true, value: ask.about });
    about.maxLength = LIMITS.about;
    const when = document.createElement("select");
    fillSlots(when, language);
    this.fields = {
      name: field(`${prefix}-name`, words("name", language), who),
      about: field(`${prefix}-about`, words("about", language), about),
      slot: field(`${prefix}-slot`, words("slot", language), when),
    };
    this.element = make("div", "", "call-fields");
    if (name) {
      const sent = make("p", words("nameSent", language), "small");
      sent.id = `${prefix}-name-sent`;
      who.setAttribute("aria-describedby", `${this.fields.name.error.id} ${sent.id}`);
      this.fields.name.wrap.append(sent);
    }
    this.element.append(...Object.values(this.fields).map((one) => one.wrap));
  }

  read() {
    return Object.fromEntries(Object.entries(this.fields).map(([key, one]) => [key, one.control.value]));
  }

  /**
   * Show why the ward refused, under the field it is about, and go there.
   *
   * @param {{ code: string, field: string, reason: string } | null} refusal
   */
  show(refusal) {
    if (refusal?.code === "slot-gone") fillSlots(this.fields.slot.control, this.language);
    for (const [key, one] of Object.entries(this.fields)) {
      const wrong = refusal?.field === key;
      one.error.textContent = wrong ? words(refusal.code, this.language) : "";
      one.error.hidden = !wrong;
      one.control.setAttribute("aria-invalid", String(wrong));
      if (wrong) one.control.focus();
    }
  }
}
