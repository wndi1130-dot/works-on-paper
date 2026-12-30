/** When the ward makes its calls, every day, as hours on a 24-hour clock. Made up. */
export const CALL_WINDOWS = Object.freeze([
  Object.freeze({ from: 9, to: 11 }),
  Object.freeze({ from: 13, to: 15 }),
  Object.freeze({ from: 17, to: 19 }),
]);

/** A slot is offered only when it starts at least this many minutes from now. */
export const LEAD_MINUTES = 30;

/** How many slots a visitor is offered. */
export const SLOTS_OFFERED = 5;

/** The languages the ward calls in, each with its name in itself and in English. */
export const LANGUAGES = Object.freeze([
  { id: "en", name: "English", english: "English" },
  { id: "ko", name: "한국어", english: "Korean" },
  { id: "es", name: "Español", english: "Spanish" },
  { id: "zh", name: "繁體中文", english: "Chinese" },
  { id: "vi", name: "Tiếng Việt", english: "Vietnamese" },
  { id: "ru", name: "Русский", english: "Russian" },
]);

/** The ward's own telephone, as the sheet prints it. */
export const WARD_PHONE = "555-0142";
