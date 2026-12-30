// The times the ward can call back, worked out from the clock each time they are asked for:
// a page left open past midnight must not offer yesterday.
import { CALL_WINDOWS, LEAD_MINUTES, SLOTS_OFFERED } from "../data/calls.js";

/** @typedef {{ slot: string, from: Date, to: Date }} Slot */

const two = (n) => String(n).padStart(2, "0");

/** @param {Date} date the day on the visitor's own clock, as YYYY-MM-DD */
export const dayOf = (date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/**
 * List the next slots. The id is the start in local time, so it reads the same to a person,
 * a model and a form field.
 *
 * @param {Date} now
 * @param {number} count
 * @returns {Slot[]}
 */
export function nextSlots(now, count = SLOTS_OFFERED) {
  const earliest = now.getTime() + LEAD_MINUTES * 60_000;
  const slots = [];
  for (let ahead = 0; slots.length < count; ahead += 1) {
    for (const window of CALL_WINDOWS) {
      const at = (hour) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, hour);
      const from = at(window.from);
      if (from.getTime() >= earliest && slots.length < count) {
        slots.push({ slot: `${dayOf(from)}T${two(window.from)}:00`, from, to: at(window.to) });
      }
    }
  }
  return slots;
}

/**
 * Write a slot out for a person, in their language.
 *
 * @param {Slot} slot
 * @param {string} language one of LANGUAGES' ids
 * @param {boolean} withYear for a model, which has no calendar of its own
 */
export function slotText(slot, language = "en", withYear = false) {
  const locale = { en: "en-US", zh: "zh-Hant-TW" }[language] || language;
  return new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}), hour: "numeric", minute: "2-digit" })
    .formatRange(slot.from, slot.to).replace(/[\u2009\u202f]/g, " ");
}
