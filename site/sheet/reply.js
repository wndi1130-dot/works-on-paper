// "102 today, 100 yesterday." - "What is the unit?" - "Kilos." The reply is no question of its own. It belongs to the numbers
// that had no unit, and the two are read as one message.
import { hear, plain, unitOf } from "./hear.js";
import { measures } from "./units.js";

/** What people put around it. Folded text. */
const BEFORE = /^(?:it(?:'?s| is| was)?|they(?:'?re| are| were)|that(?:'?s| is)|all|in|oh|sorry|i mean(?:t)?|son|es|eran|era|en|perdon|digo|estan? en|用|是|單位是?|都是|我說的是|단위는|그건|아|tinh bang|tinh theo|la|la bang|don vi la|bang|в|во|это|все|ой|ну)(?=[\s,:]|[^a-zа-я]|$)[\s,:]*/;
const AFTER = /(?:[\s,]+(?:please|sorry|por favor|perdon|nha|nhe|ha|a|пожалуйста|конечно)|[\s,]*(?:이에요|예요|입니다|이었어요|였어요|이요|이야|이죠|(?<![킬키])(?:으)?로요|요|야|啦|喔|哦|的|啊|呢))$/;
/** The unit, when somebody typed that and nothing else. @param {string} text @returns {string | null} */
export function unitAlone(text) {
  let rest = plain(text).f.replace(/[.!。！]+$/, "").trim();
  if (rest.length > 40 || /\d/.test(rest)) return null;
  for (let i = 0; i < 4; i++) {
    const unit = unitOf(rest);
    if (unit) return ["mass", "volume"].includes(measures(unit) ?? "") ? unit : null;
    const less = AFTER.test(rest) ? rest.replace(AFTER, "") : rest.replace(BEFORE, "");
    if (less === rest || !less) return null;
    rest = less.trim();
  }
  return null;
}

/** @param {string[]} turns what was typed, one message after the other @returns {string[]} the same, or with the last two as one */
export function answered(turns) {
  const unit = turns.length > 1 ? unitAlone(turns[turns.length - 1]) : null;
  if (!unit) return turns;
  const { raw } = plain(turns[turns.length - 2]), ends = hear(turns[turns.length - 2]).amounts.filter((a) => a.unit === null && !a.aside && a.at !== undefined && /\d$/.test(a.text)).map((a) => /** @type {number} */ (a.at) + a.text.length);
  if (!ends.length) return turns;
  return [...turns.slice(0, -2), [...new Set(ends)].sort((a, b) => b - a).reduce((text, end) => `${text.slice(0, end)} ${unit}${text.slice(end)}`, raw)];
}
