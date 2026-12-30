// The square of the sheet that is open, drawn again from its own text, so that a second phone can read it from this screen.
import { HOME } from "../config.js";
import { makeCode } from "../ink/code.js";

/** The last one drawn: one sheet is open at a time, and another language needs the same square. */
let last = { ink: "", code: /** @type {any} */ (undefined) };

/** @param {string} ink the text form @returns {any | null} the code, or null when it does not fit */
export function drawPaperCode(ink) {
  if (last.ink !== ink) last = { ink, code: makeCode(`${HOME}/r/#`, ink, 40) };
  return last.code;
}

/** The square if it was drawn before, else undefined. @param {string} ink */
export const drawnCode = (ink) => (last.ink === ink ? last.code : undefined);
