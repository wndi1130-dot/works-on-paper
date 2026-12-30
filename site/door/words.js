// Words of the door itself. The door speaks English: it is what the visitor reads around the phone.
// The phone speaks the family's language, with the words of site/sheet/words.js and site/ui/words.js, and the few below.
// Those few are ours, drafted by machine and not yet reviewed by a professional, like the rest of our own translations.

const ORDER = ["en", "ko", "es", "zh", "vi", "ru"];

/** @type {Record<string, string[]>} */
const PHONE = {
  bytes: ["bytes in the square", "QR 코드 용량(바이트)", "bytes en el cuadro", "方塊裡的位元組", "byte trong ô vuông", "байт в квадрате"],
  helpers: ["helpers", "도우미", "asistentes", "小幫手", "trợ lý", "помощники"],
  lines: ["lines", "안내 항목", "líneas", "行說明", "dòng", "строки"],
  working: ["The helpers are working on it", "답변을 찾고 있습니다", "Los asistentes están en ello", "小幫手正在查", "Các trợ lý đang tìm", "Помощники ищут ответ"],
  nameGone: ["No name on this page", "이 안내문에는 이름이 없습니다", "No hay nombre en esta página", "這張紙上沒有姓名", "Không có tên trên trang này", "На этой странице нет имени"],
};

/** @param {keyof typeof PHONE} key @param {string} lang */
export const onPhone = (key, lang) => PHONE[key][Math.max(0, ORDER.indexOf(lang))];

/** Every string of one language, for the font maker. @param {string} lang */
export const allDoorWords = (lang) => Object.values(PHONE).map((row) => row[ORDER.indexOf(lang)]);

/** How the six languages are written on the phone's narrow bar. The full name is the button's name. */
export const SHORT = { en: "En", ko: "한", es: "Es", zh: "中", vi: "Vi", ru: "Ру" };

/** What to ask each thing on the door. One is in Spanish, because any language will do. */
export const QUESTIONS = {
  take_home_sheet: ["He gained 1.5 kg since yesterday", "¿Puede tomar ibuprofeno?", "What does he take now?"],
  storm_sheet: ["My insulin got to 90 degrees in the car", "The generator is 10 feet from the window", "Can I drink the tap water?"],
  little_oven_pizza: ["Which pizza is vegan?", "What is in the Garden Veggie?", "Are you open on Monday?"],
};

/** The language of such a question, for whoever hears the page. @param {string} question */
export const tongueOf = (question) => (question.startsWith("¿") ? "es" : "en");

export const NAMES = { take_home_sheet: "the hospital sheet", storm_sheet: "the storm sheet", little_oven_pizza: "the pizza magnet" };

/** What the door says to the visitor, one sentence at a time. */
// Each fits on one line on a computer. A second line would push the notes down, and a press on them would miss.
export const DOOR = {
  first: "Drag the phone, or ask on a note.",
  hold: "Hold the phone over the square.",
  reading: "Reading the square.",
  lens: "Drag it. The lines stay, the words change.",
  answered: "One printed line decided. It is marked.",
  covered: "Covered. No square, no agent.",
  refused: "It was read, and refused.",
  folded: "Folded. The helper lost the name too.",
  unfolded: "The corner is open again.",
  card: "Another agent, and the same reader.",
};

/** On a real phone there is no phone to drag, only a strip of glass. @type {Record<string, string>} */
export const ON_GLASS = {
  [DOOR.first]: "Slide the glass over the page, or ask below.",
  [DOOR.hold]: "Slide the glass over the square.",
  [DOOR.lens]: "Slide the glass. The lines stay, the words change.",
};
