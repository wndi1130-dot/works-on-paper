// The few words that belong to the printed page itself and not to any line: what the square is, the fold, the small print.
// Drafted by machine and cross-checked, like the rest of our own translations. docs/DESIGN.md §9 says so to the reader.

/** `size` is said when the number of bytes is known, `how` when it is not. @type {Record<string, Record<string, string>>} */
const WORDS = {
  en: {
    ask: "Scan it and ask in your language.",
    whole: "The whole helper is printed in this square.",
    size: "It takes {n} bytes, and after the first time it needs no signal.",
    how: "After the first time, it needs no signal.",
    name: "Name",
    fold: "Fold back to hide the name",
    madeUp: "Made-up example. Not for real patients.",
    madeUpStorm: "Made-up example. Not for a real storm.",
    key: "key {id}",
  },
  ko: {
    ask: "휴대폰으로 QR 코드를 찍고 질문하세요.",
    whole: "도우미 전체가 이 QR 코드에 들어 있습니다.",
    size: "용량은 {n}바이트이고, 한 번 연 뒤에는 인터넷 없이도 쓸 수 있습니다.",
    how: "한 번 연 뒤에는 인터넷 없이도 쓸 수 있습니다.",
    name: "이름",
    fold: "뒤로 접으면 이름을 가릴 수 있습니다",
    madeUp: "가상의 예시이며 실제 환자용이 아닙니다.",
    madeUpStorm: "가상의 예시이며 실제 재난용이 아닙니다.",
    key: "서명 키 {id}",
  },
  es: {
    ask: "Escanéelo y pregunte en su idioma.",
    whole: "Todo el asistente está impreso en este cuadro.",
    size: "Ocupa {n} bytes y, después de la primera vez, no necesita señal.",
    how: "Después de la primera vez, no necesita señal.",
    name: "Nombre",
    fold: "Doble hacia atrás para ocultar el nombre",
    madeUp: "Ejemplo inventado. No es para pacientes reales.",
    madeUpStorm: "Ejemplo inventado. No es una tormenta real.",
    key: "clave {id}",
  },
  zh: {
    ask: "用手機掃描，用您的語言發問。",
    whole: "整個助手都印在這個方塊裡。",
    size: "只有 {n} 位元組，開過一次之後，沒有訊號也能用。",
    how: "開過一次之後，沒有訊號也能用。",
    name: "姓名",
    fold: "往後摺，就看不到姓名",
    madeUp: "虛構範例，不供真實病人使用。",
    madeUpStorm: "虛構範例，不供真實災害使用。",
    key: "金鑰 {id}",
  },
  vi: {
    ask: "Quét mã rồi hỏi bằng ngôn ngữ của quý vị.",
    whole: "Toàn bộ trợ lý được in trong ô vuông này.",
    size: "Chỉ {n} byte, và sau lần đầu, không cần sóng vẫn dùng được.",
    how: "Sau lần đầu, không cần sóng vẫn dùng được.",
    name: "Tên",
    fold: "Gấp ra sau để che tên",
    madeUp: "Ví dụ hư cấu. Không dùng cho bệnh nhân thật.",
    madeUpStorm: "Ví dụ hư cấu. Không dùng khi có bão thật.",
    key: "khóa {id}",
  },
  ru: {
    ask: "Отсканируйте и спросите на своём языке.",
    whole: "Весь помощник напечатан в этом квадрате.",
    size: "Он занимает {n} байт, и после первого раза связь не нужна.",
    how: "После первого раза связь не нужна.",
    name: "Имя",
    fold: "Отогните назад, чтобы скрыть имя",
    madeUp: "Пример. Не для настоящих пациентов.",
    madeUpStorm: "Пример. Не для настоящей бури.",
    key: "ключ {id}",
  },
};

/** On the English page, for those who cannot read the rest of it: scan it and ask in Korean, in Spanish, and so on. @type {[string, string][]} */
export const TONGUES = [
  ["ko", "QR 코드를 찍고 한국어로 물어보세요"],
  ["es", "Escanee y pregunte en español"],
  ["zh-Hant", "用手機掃描，就能用中文發問"],
  ["vi", "Quét mã rồi hỏi bằng tiếng Việt"],
  ["ru", "Отсканируйте и спросите по-русски"],
];

/** @param {string} key @param {string} lang @param {Record<string, string | number>} [values] */
export function word(key, lang, values = {}) {
  const text = (WORDS[lang] || WORDS.en)[key];
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
