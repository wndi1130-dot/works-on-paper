// Which sheets are current. The page's form, the assistant and the bridge all ask here.
import { SHEETS } from "../data/sheets.js";
import { WARD_PHONE } from "../data/calls.js";

const NUMBER = /^(\d[A-Z])(\d{4})(\d{2})$/;

/**
 * Put a typed sheet number in the printed form. People leave out the dashes, type spaces,
 * or paste the word "Sheet" with it.
 *
 * @param {unknown} typed
 * @returns {string | null} such as "5W-0108-07", or null when it is not a sheet number
 */
export function sheetNumber(typed) {
  const plain = String(typed ?? "").normalize("NFKC").toUpperCase().replace(/^\s*SHEET\b/, "").replace(/[\s\p{Pd}\u2212.]/gu, "");
  const parts = NUMBER.exec(plain);
  return parts ? `${parts[1]}-${parts[2]}-${parts[3]}` : null;
}

/** @param {string | null} sheet a number in the printed form */
export const findSheet = (sheet) => SHEETS.find((record) => record.sheet === sheet) || null;

/**
 * Say whether a sheet is still the one to follow.
 *
 * "Known" and "current" are separate on purpose: a number the ward does not have must never
 * read as an old sheet, and never as a good one.
 *
 * @param {unknown} typed
 * @returns {{ known: boolean, current: boolean, replaced_by?: string, note: string }}
 */
export function checkSheet(typed) {
  const sheet = sheetNumber(typed);
  if (!sheet) {
    return { known: false, current: false, note: "That is not a sheet number. It looks like 5W-0108-07 and is printed on the sheet." };
  }
  const record = findSheet(sheet);
  if (!record) {
    return { known: false, current: false, note: `The ward has no sheet ${sheet}. Check the number. If it is right, call Ward 5 West at ${WARD_PHONE}.` };
  }
  if (record.replacedBy) {
    return { known: true, current: false, replaced_by: record.replacedBy, note: `Sheet ${sheet} was replaced by sheet ${record.replacedBy}. Use the newer one. If you do not have it, call Ward 5 West at ${WARD_PHONE}.` };
  }
  return { known: true, current: true, note: `Sheet ${sheet} is current. The ward has not replaced it.` };
}
