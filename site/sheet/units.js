// Units, conversions and plural forms. All arithmetic on amounts starts here.
import { table } from "./book.js";

/** What each unit measures and how much of the base unit it is. Cups and ounces are the label sizes of 21 CFR 101.9: 240 mL and 30 mL.
 * @type {Record<string, [string, number]>} */
const UNITS = {
  kg: ["mass", 1000], lb: ["mass", 453.59237], g: ["mass", 1], mg: ["mass", 0.001],
  L: ["volume", 1000], mL: ["volume", 1], gallons: ["volume", 3785.412], quarts: ["volume", 946.353], pints: ["volume", 473.176], cups: ["volume", 240], oz: ["volume", 30],
  seconds: ["time", 1 / 3600], minutes: ["time", 1 / 60], hours: ["time", 1], days: ["time", 24], weeks: ["time", 168],
  feet: ["length", 30.48], m: ["length", 100], yards: ["length", 91.44], inches: ["length", 2.54], cm: ["length", 1],
  F: ["heat", 1], C: ["heat", 1], "mg/dL": ["sugar", 1], "mmol/L": ["sugar", 18.016], mmHg: ["pressure", 1], bpm: ["pulse", 1], "%": ["share", 1],
};

/** Rounds away the dust of binary fractions, so 71.4 - 70 is 1.4. @param {number} n */
export const tidy = (n) => Math.round(n * 1e6) / 1e6;

/** @param {number} amount @param {string} from @param {string} to @returns {number | null} null when the two do not measure the same thing */
export function convert(amount, from, to) {
  if (from === to) return amount;
  const a = UNITS[from], b = UNITS[to];
  if (!a || !b || a[0] !== b[0]) return null;
  if (a[0] === "heat") return tidy(from === "F" ? (amount - 32) / 1.8 : amount * 1.8 + 32);
  return tidy((amount * a[1]) / b[1]);
}

/** @param {string} unit */
export const measures = (unit) => UNITS[unit]?.[0] ?? null;

// one;many, or one;few;many in Russian. "#" is the number.
const FORMS = table(`
second | # second;# seconds | #초 | # segundo;# segundos | # 秒 | # giây | # секунду;# секунды;# секунд
minute | # minute;# minutes | #분 | # minuto;# minutos | # 分鐘 | # phút | # минуту;# минуты;# минут
hour | # hour;# hours | #시간 | # hora;# horas | # 小時 | # tiếng | # час;# часа;# часов
day | # day;# days | #일 | # día;# días | # 天 | # ngày | # день;# дня;# дней
week | # week;# weeks | #주 | # semana;# semanas | # 週 | # tuần | # неделю;# недели;# недель
time | # time;# times | #번 | # vez;# veces | # 次 | # lần | # раз;# раза;# раз
pill | # pill;# pills | # 알 | # pastilla;# pastillas | #粒藥丸 | # viên | # таблетку;# таблетки;# таблеток
foot | # foot;# feet | #피트 | # pie;# pies | # 英尺 | # bộ | # фут;# фута;# футов
m | # meter;# meters | #미터 | # metro;# metros | # 公尺 | # mét | # метр;# метра;# метров
yard | # yard;# yards | #야드 | # yarda;# yardas | # 碼 | # yard | # ярд;# ярда;# ярдов
inch | # inch;# inches | #인치 | # pulgada;# pulgadas | # 英寸 | # inch | # дюйм;# дюйма;# дюймов
cm | # cm | # cm | # cm | # cm | # cm | # см
gallon | # gallon;# gallons | #갤런 | # galón;# galones | # 加侖 | # ga-lông | # галлон;# галлона;# галлонов
quart | # quart;# quarts | #쿼트 | # cuarto de galón;# cuartos de galón | # 夸脫 | # quart | # кварта;# кварты;# кварт
pint | # pint;# pints | #파인트 | # pinta;# pintas | # 品脫 | # pint | # пинта;# пинты;# пинт
L | # liter;# liters | #리터 | # litro;# litros | # 公升 | # lít | # литр;# литра;# литров
cups | # cup;# cups | #컵 | # taza;# tazas | # 杯 | # cốc | # чашка;# чашки;# чашек
oz | # oz | #온스 | # onza;# onzas | # 盎司 | # oz | # унция;# унции;# унций
mL | # mL | # mL | # mL | # mL | # mL | # мл
kg | # kg | # kg | # kg | # kg | # kg | # кг
g | # g | # g | # g | # g | # g | # г
mg | # mg | # mg | # mg | # mg | # mg | # мг
lb | # lb | # lb | # lb | # lb | # lb | # lb
F | # F | #°F | # °F | #°F | # °F | # °F
C | # C | #°C | # °C | #°C | # °C | # °C
mg/dL | # mg/dL | # mg/dL | # mg/dL | # mg/dL | # mg/dL | # мг/дл
mmol/L | # mmol/L | # mmol/L | # mmol/L | # mmol/L | # mmol/L | # ммоль/л
mmHg | # | # | # | # | # | #
bpm | # | # | # | # | # | #
% | #% | #% | #% | #% | #% | #%
`);
FORMS.hours = FORMS.hour; FORMS.days = FORMS.day; FORMS.weeks = FORMS.week; FORMS.minutes = FORMS.minute; FORMS.gallons = FORMS.gallon;
FORMS.seconds = FORMS.second; FORMS.feet = FORMS.foot; FORMS.yards = FORMS.yard; FORMS.inches = FORMS.inch; FORMS.quarts = FORMS.quart; FORMS.pints = FORMS.pint;

/** A number as a dose may be printed (ISMP): 2,000 with its comma, 0.5 with its zero, never 1.0. The same in every language. @param {number} n */
export const digits = (n) => String(n).replace(/^\d{4,}/, (whole) => whole.replace(/\B(?=(?:\d{3})+$)/g, ","));

/** @param {number} n @param {string} unit @param {string} lang */
export function count(n, unit, lang) {
  const forms = FORMS[unit][lang].split(";");
  let at = n === 1 ? 0 : 1;
  if (forms.length === 3) {
    const ten = n % 10, hundred = n % 100;
    at = !Number.isInteger(n) ? 1 : ten === 1 && hundred !== 11 ? 0 : ten > 1 && ten < 5 && (hundred < 12 || hundred > 14) ? 1 : 2;
  }
  return (forms[at] ?? forms[0]).replace("#", digits(n));
}

/** @type {Record<string, [string, (n: number) => number]>} */
const FAMILIAR = {
  lb: ["kg", (n) => n * 0.45359237], F: ["C", (n) => (n - 32) / 1.8], foot: ["m", (n) => n * 0.3048], feet: ["m", (n) => n * 0.3048],
  gallon: ["L", (n) => n * 3.785412], gallons: ["L", (n) => n * 3.785412], quarts: ["L", (n) => n * 0.946353], pints: ["L", (n) => n * 0.473176], cups: ["L", (n) => n * 0.24], oz: ["L", (n) => n * 0.03],
};

/** The same amount in the unit families outside the United States use, or null. @param {number} n @param {string} unit @param {string} lang */
export function familiar(n, unit, lang) {
  if (lang === "en") return null;
  if (unit === "mg/dL" && ["zh", "vi", "ru"].includes(lang)) return { value: Number((n / 18.016).toFixed(1)), unit: "mmol/L" };
  const [to, turn] = FAMILIAR[unit] ?? [];
  return to && turn ? { value: Number(turn(n).toFixed(1)), unit: to } : null;
}

/** An amount as a reader of `lang` sees it: 3 lb (1.4 kg). @param {number} n @param {string} unit @param {string} lang */
export function amount(n, unit, lang) {
  const main = count(n, unit, lang), also = familiar(n, unit, lang);
  if (!also) return main;
  const short = also.unit === "L" ? `${also.value} ${lang === "ru" ? "л" : "L"}` : also.unit === "m" ? `${also.value} ${lang === "ru" ? "м" : "m"}` : count(also.value, also.unit, lang);
  return lang === "zh" ? `${main}（${short}）` : lang === "ko" ? `${main}(${short})` : `${main} (${short})`;
}

/** Letters of the scripts that put blanks between their words. */
const LETTER = /[a-zа-яё\u00c0-\u024f\u1e00-\u1eff]/i;
/** The last so many letters before a place, and never the end of a word that was cut in two: "casino" holds no "no". Only the word right before the place may be cut, when it is longer than that. @param {string} s @param {number} end @param {number} most */
export function wordsBefore(s, end, most) {
  const from = Math.max(0, end - most);
  let at = from;
  if (from > 0 && LETTER.test(s[from - 1] ?? "")) while (at < end && LETTER.test(s[at])) at++;
  return s.slice(/\S/.test(s.slice(at, end)) ? at : from, end);
}
