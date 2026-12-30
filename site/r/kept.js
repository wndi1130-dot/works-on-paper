// The sheets a person chose to keep on this phone, and the language they chose. Nothing else is ever stored by this page.
const SHEETS = "wop-kept", LANG = "wop-lang", MOST = 12;

/** @typedef {{ ink: string, digest: string, title: string, id: string }} Kept */

/** @returns {Kept[]} */
export function keptSheets() {
  try {
    const list = JSON.parse(localStorage.getItem(SHEETS) || "[]");
    return Array.isArray(list) ? list.filter((k) => k && typeof k.ink === "string" && typeof k.digest === "string") : [];
  } catch { return []; }
}

/** @param {Kept[]} list */
function write(list) {
  try {
    if (list.length) localStorage.setItem(SHEETS, JSON.stringify(list)); else localStorage.removeItem(SHEETS);
    return true;
  } catch { return false; }
}

/** @param {Kept} sheet @returns {boolean} false when this browser keeps nothing */
export const keep = (sheet) => write([sheet, ...keptSheets().filter((k) => k.digest !== sheet.digest)].slice(0, MOST));
/** @param {string} digest */
export const forget = (digest) => write(keptSheets().filter((k) => k.digest !== digest));
/** @param {string} digest */
export const isKept = (digest) => keptSheets().some((k) => k.digest === digest);

export function keptLanguage() { try { return localStorage.getItem(LANG); } catch { return null; } }
/** @param {string} lang */
export function keepLanguage(lang) { try { localStorage.setItem(LANG, lang); } catch { /* the choice still holds for this visit */ } }
