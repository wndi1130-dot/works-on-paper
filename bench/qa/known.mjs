// Everyday messages whose answer is known beforehand, made by rule.
//   node bench/qa/known.mjs [how many of each] [seed] [-v]     -v prints every one that was left open
//
// No model takes part, neither in the writing nor in the answering. A power cut is given a beginning and an end, an insulin pen
// a day on which it was left out, a body two weights, and a day its drinks or its meals. Then each is put into words in six languages,
// the way people name hours, days and amounts there. What is right is worked out from the numbers that were drawn, never from the words.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { hearSheet } from "../../site/reader/local.js";

const sheet = (/** @type {string} */ name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8")), STORM = sheet("storm_sheet"), HOME = sheet("take_home_sheet");
export const LANGS = ["en", "es", "ko", "zh", "vi", "ru"], KINDS = ["cut", "still", "insulin", "weight", "drinks", "sodium"];
/** @typedef {{ said: string, sheet: any, now: Date, over: boolean, note: string }} Known */
/** @typedef {{ next: () => number, one: <T>(all: T[]) => T, whole: (from: number, to: number) => number }} Dice */

/** The same throws every time. @param {number} seed @returns {Dice} */
function dice(seed) {
  let state = seed >>> 0 || 1;
  const next = () => { state = (Math.imul(state, 1103515245) + 12345) >>> 0; return (state >>> 1) / 2147483648; };
  return { next, one: (all) => all[Math.floor(next() * all.length)], whole: (from, to) => from + Math.floor(next() * (to - from + 1)) };
}
const two = (/** @type {number} */ n) => String(n).padStart(2, "0"), upper = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
/** Midnight to midnight. @param {Date} from @param {Date} to */
const days = (from, to) => Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 864e5);

// ---- hours and days, the way they are said ---------------------------------------------------------------------------

/** @type {Record<string, (h: number, m: number, d: Dice) => string>} */
const CLOCK = {
  en: (h, m, d) => { const hour = `${h % 12 || 12}${m ? `:${two(m)}` : ""}`; return d.one([`${hour} ${h < 12 ? "am" : "pm"}`, `${h % 12 || 12}:${two(m)} ${h < 12 ? "am" : "pm"}`, `${hour} ${h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : h < 21 ? "in the evening" : "at night"}`]); },
  es: (h, m) => `${[1, 13].includes(h) ? "la" : "las"} ${h % 12 || 12}${m ? `:${two(m)}` : ""} ${h < 5 ? "de la madrugada" : h < 12 ? "de la mañana" : h < 19 ? "de la tarde" : "de la noche"}`,
  ko: (h, m, d) => `${h < 5 ? "새벽" : h < 12 ? "오전" : h < 18 ? "오후" : h < 21 ? "저녁" : "밤"} ${h % 12 || 12}시${m ? (m === 30 ? d.one([" 반", " 30분"]) : ` ${m}분`) : ""}`,
  zh: (h, m, d) => `${h < 5 ? "凌晨" : h < 12 ? d.one(["早上", "上午"]) : h < 18 ? "下午" : "晚上"}${h % 12 || 12}點${m ? (m === 30 ? d.one(["半", "30分"]) : `${m}分`) : ""}`,
  vi: (h, m) => `${h % 12 || 12} giờ${m ? ` ${m}` : ""} ${h < 11 ? "sáng" : h < 14 ? "trưa" : h < 18 ? "chiều" : h < 22 ? "tối" : "đêm"}`,
  ru: (h, m) => `${h}:${two(m)}`,
};
/** Today, yesterday, and the days of the week as they stand in "on Monday". @type {Record<string, { near: string[], week: string[] }>} */
const DAY = {
  en: { near: ["today", "yesterday"], week: ["on Sunday", "on Monday", "on Tuesday", "on Wednesday", "on Thursday", "on Friday", "on Saturday"] },
  es: { near: ["hoy", "ayer"], week: ["el domingo", "el lunes", "el martes", "el miércoles", "el jueves", "el viernes", "el sábado"] },
  ko: { near: ["오늘", "어제"], week: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"] },
  zh: { near: ["今天", "昨天"], week: ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"] },
  vi: { near: ["hôm nay", "hôm qua"], week: ["chủ nhật", "thứ hai", "thứ ba", "thứ tư", "thứ năm", "thứ sáu", "thứ bảy"] },
  ru: { near: ["сегодня", "вчера"], week: ["в воскресенье", "в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу"] },
};
/** @param {string} lang @param {Date} day @param {Date} now @param {boolean} byName the day of the week, even for yesterday */
const dayWord = (lang, day, now, byName) => { const back = days(day, now); return !byName && back < 2 ? DAY[lang].near[back] : DAY[lang].week[day.getDay()]; };
/** "at 3 pm", "ayer a las 3 de la tarde". @param {string} lang @param {string} day "" when it is not said @param {string} clock @param {Dice} d */
function moment(lang, day, clock, d) {
  if (lang === "en") return day ? d.one([`${day} at ${clock}`, `at ${clock} ${day}`]) : `at ${clock}`;
  if (lang === "es") return day ? d.one([`${day} a ${clock}`, `a ${clock} ${day.replace(/^el /, "del ").replace(/^(ayer|hoy)$/, "de $1")}`]) : `a ${clock}`;
  if (lang === "vi") return day ? d.one([`lúc ${clock} ${day}`, `${day} lúc ${clock}`]) : `lúc ${clock}`;
  if (lang === "ru") return day ? `${day} в ${clock}` : `в ${clock}`;
  return lang === "ko" ? `${day ? `${day} ` : ""}${clock}에` : `${day}${clock}`;
}

// ---- the power cut that is over, and the one that is not --------------------------------------------------------------

/** out: it went, back: it came again, join: what stands between, still: up to now. @type {Record<string, { out: string[], back: string[], join: string[], ask: string[], still: ((when: string, d: Dice) => string)[] }>} */
const CUT = {
  en: {
    out: ["the power went out", "we lost power", "the lights went out", "the electricity went off", "it went dark", "our power was cut"], back: ["it came back", "came back on", "it was restored", "we got power back", "the lights came back on", "it was back on"],
    join: [" and ", ", and ", ". ", ", then "], ask: ["Is the milk in the fridge ok?", "Can we still eat what is in the fridge?", "What about the leftovers in the fridge?"],
    still: [(w) => `Power went out ${w} and it's still out.`, (w) => `It went out ${w}, still nothing.`.replace("It", "The power"), (w) => `No power since ${w.replace(/^at /, "").replace(/^on /, "")}.`],
  },
  es: {
    out: ["se fue la luz", "nos quedamos sin luz", "se cortó la luz", "se apagó todo"], back: ["volvió", "regresó la luz", "volvió la luz", "la restablecieron", "nos la devolvieron"],
    join: [" y ", ", y ", ". "], ask: ["¿Sirve la leche de la nevera?", "¿Se puede comer lo del refrigerador?"],
    still: [(w) => `Se fue la luz ${w} y todavía no vuelve.`, (w) => `Se cortó la luz ${w} y seguimos sin luz.`],
  },
  ko: {
    out: ["전기가 나갔", "정전됐", "불이 나갔", "전기가 끊겼"], back: ["들어왔어요.", "다시 들어왔어요.", "복구됐어요.", "전기가 돌아왔어요."],
    join: ["고 ", "다가 ", "는데 "], ask: ["냉장고 우유 괜찮나요?", "냉장고 음식 먹어도 돼요?"],
    still: [(w) => `${w.replace(/에$/, "부터")} 정전이에요.`, (w) => `${w} 전기가 나갔는데 아직도 안 들어왔어요.`],
  },
  zh: {
    out: ["停電", "斷電", "沒電了", "跳電"], back: ["才來電，", "恢復供電，", "電就來了，", "復電，"],
    join: ["，"], ask: ["冰箱裡的牛奶還能喝嗎？", "冰箱的菜可以吃嗎？"],
    still: [(w) => `從${w}就停電了，`, (w) => `${w}停電，到現在還沒來電，`],
  },
  vi: {
    out: ["mất điện", "cúp điện", "bị cắt điện"], back: ["có lại.", "có điện lại.", "điện có lại."],
    join: [", ", ", đến ", " và "], ask: ["Sữa trong tủ lạnh còn uống được không?", "Đồ trong tủ lạnh ăn được không?"],
    still: [(w) => `Mất điện từ ${w.replace(/^lúc /, "").replace(/ lúc /, " ")}.`, (w) => `Cúp điện ${w} tới giờ chưa có lại.`],
  },
  ru: {
    out: ["отключили свет", "пропал свет", "вырубили электричество", "свет погас"], back: ["дали", "включили", "свет появился", "вернули"],
    join: [", ", ", а ", " и "], ask: ["Молоко в холодильнике можно пить?", "Еда в холодильнике годится?"],
    still: [(w) => `Свет отключили ${w}, до сих пор не дали.`, (w) => `Света нет, пропал ${w}.`],
  },
};
/** The fridge line: 4 hours. @param {string} lang @param {Dice} d @returns {Known | null} */
function cut(lang, d) {
  const now = new Date(2027, 0, 4 + d.whole(0, 20), 19, 5), hours = d.one([1, 1.5, 2, 2.5, 3, 3.5, 4.5, 5, 6, 7.5, 9, 11, 14, 18, 22, 25, 26, 28, 30, 49, 50]), end = new Date(now), ago = d.one([0, 0, 0, 1, 2]), words = CUT[lang];
  end.setDate(end.getDate() - ago); end.setHours(d.whole(0, ago ? 23 : 18), d.one([0, 30, 0, 30, 15, 45]), 0, 0);
  const start = new Date(end); start.setMinutes(start.getMinutes() - hours * 60);
  // One day for both, or a night between: there a listener needs no second day, and often gets none.
  const apart = days(start, end), later = start.getHours() * 60 + start.getMinutes() > end.getHours() * 60 + end.getMinutes(), plain = apart === 0 || (apart === 1 && later && days(start, now) === 1), style = d.one(plain ? ["both", "first", "none"] : ["both", "both", "names"]);
  if (days(start, now) > 6) return null;
  const a = style === "none" ? "" : dayWord(lang, start, now, style === "names"), b = style === "both" || style === "names" ? (apart ? dayWord(lang, end, now, style === "names") : "") : "";
  const [from, to] = [[start, a], [end, b]].map(([at, day]) => moment(lang, /** @type {string} */ (day), CLOCK[lang](/** @type {Date} */ (at).getHours(), /** @type {Date} */ (at).getMinutes(), d), d)), out = d.one(words.out), back = d.one(words.back), join = d.one(words.join), ask = d.one(words.ask);
  const said = lang === "en" || lang === "es" ? `${upper(out)} ${from}${join}${/\. $/.test(join) ? upper(back) : back} ${to}. ${ask}` : lang === "ko" ? `${from} ${out}${join}${to} ${back} ${ask}` : lang === "zh" ? `${from}${out}${join}${to}${back}${ask}` : lang === "vi" ? `${upper(out)} ${from}${join}${to} ${back} ${ask}` : d.one([`${upper(out)} ${from}${join}${back} ${to}. ${ask}`, `${upper(from)} ${out}${join}${to} ${back}. ${ask}`]);
  return { said, sheet: STORM, now, over: hours >= 4, note: `${hours} hours` };
}
/** Up to now. @param {string} lang @param {Dice} d @returns {Known | null} */
function still(lang, d) {
  const now = new Date(2027, 0, 4 + d.whole(0, 20), d.one([7, 10, 13, 16, 19, 22]), d.one([5, 20, 40])), start = new Date(now), words = CUT[lang];
  start.setMinutes(start.getMinutes() - d.one([1, 1.5, 2, 2.5, 3, 5, 6, 8, 10, 13, 17, 21, 26, 30, 40, 55, 80]) * 60); start.setMinutes(Math.round(start.getMinutes() / 30) * 30, 0, 0);
  const hours = (now.getTime() - start.getTime()) / 36e5, back = days(start, now), night = back === 1 && hours < 20 && start.getHours() > now.getHours();
  if (Math.abs(hours - 4) < 0.6 || back > 5) return null;
  const day = back === 0 || night ? d.one(["", DAY[lang].near[back]]) : dayWord(lang, start, now, false);
  return { said: `${d.one(words.still)(moment(lang, day, CLOCK[lang](start.getHours(), start.getMinutes(), d), d), d)}${lang === "zh" ? "" : " "}${d.one(words.ask)}`, sheet: STORM, now, over: hours >= 4, note: `${hours.toFixed(1)} hours up to ${now.getHours()}:${two(now.getMinutes())}` };
}

// ---- insulin that was left out since a date ---------------------------------------------------------------------------

/** @type {Record<string, string[]>} */
const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
};
const nth = (/** @type {number} */ n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
/** Every way to say the date that is true of it. @type {Record<string, (day: number, month: number, now: boolean, last: boolean) => string[]>} */
const DATE = {
  en: (day, m, now, last) => [`${MONTHS.en[m]} ${day}`, `${MONTHS.en[m]} ${nth(day)}`, `the ${nth(day)} of ${MONTHS.en[m]}`, `${m + 1}/${day}`, ...(last ? [`the ${nth(day)} of last month`] : []), ...(now ? [`the ${nth(day)}`] : [])],
  es: (day, m, now, last) => [`el ${day} de ${MONTHS.es[m]}`, ...(last ? [`el ${day} del mes pasado`] : []), ...(now ? [`el ${day} de este mes`] : [])],
  ko: (day, m, now, last) => [`${m + 1}월 ${day}일`, ...(last ? [`지난달 ${day}일`] : []), ...(now ? [`이번 달 ${day}일`] : [])],
  zh: (day, m, now, last) => [`${m + 1}月${day}號`, `${m + 1}月${day}日`, ...(last ? [`上個月${day}號`] : []), ...(now ? [`這個月${day}號`] : [])],
  vi: (day, m, now, last) => [`ngày ${day} tháng ${m + 1}`, ...(last ? [`ngày ${day} tháng trước`] : [])],
  ru: (day, m, now, last) => [`${day} ${MONTHS.ru[m]}`, ...(last ? [`${day} числа прошлого месяца`] : [])],
};
/** @type {Record<string, ((date: string) => string)[]>} */
const LEFT_OUT = {
  en: [(d) => `My insulin has been out of the fridge since ${d}. Is it still ok?`, (d) => `The insulin has been on the counter since ${d}`, (d) => `I took my insulin out of the fridge on ${d} and it has been in the kitchen since then. Can I use it?`],
  es: [(d) => `Mi insulina está fuera de la nevera desde ${d}, ¿todavía sirve?`, (d) => `Saqué la insulina del refri ${d} y sigue en la cocina, ¿la puedo usar?`],
  ko: [(d) => `인슐린이 ${d}부터 냉장고 밖에 있었어요. 써도 되나요?`, (d) => `인슐린을 ${d}에 냉장고에서 꺼내 놨어요. 아직 써도 돼요?`],
  zh: [(d) => `胰島素從${d}就放在冰箱外面，還能用嗎？`, (d) => `${d}把胰島素拿出冰箱，一直放在桌上，還可以打嗎？`],
  vi: [(d) => `Insulin để ngoài tủ lạnh từ ${d}, còn dùng được không?`, (d) => `Tôi lấy insulin ra khỏi tủ lạnh ${d}, để trên bàn tới giờ, còn dùng được không?`],
  ru: [(d) => `Инсулин лежит без холодильника с ${d}. Ещё годится?`, (d) => `Достали инсулин из холодильника ${d}, так и лежит на столе. Можно колоть?`],
};
/** 28 days. @param {string} lang @param {Dice} d @returns {Known} */
function insulin(lang, d) {
  const now = new Date(2027, d.one([0, 0, 1, 3, 11]), d.whole(1, 28), 15, 10), out = new Date(now), n = d.one([1, 3, 5, 9, 14, 20, 25, 27, 30, 31, 33, 36, 40, 45, 52, 60]);
  out.setDate(out.getDate() - n);
  return { said: d.one(LEFT_OUT[lang])(d.one(DATE[lang](out.getDate(), out.getMonth(), out.getMonth() === now.getMonth(), (out.getMonth() + 1) % 12 === now.getMonth()))), sheet: STORM, now, over: n > 28, note: `${n} days up to ${now.getMonth() + 1}/${now.getDate()}` };
}

// ---- two weights ------------------------------------------------------------------------------------------------------

/** @type {Record<string, ((day: string, was: string, is: string, unit: string) => string)[]>} */
const WEIGHED = {
  en: [(d, a, b, u) => `I weighed ${a} ${u} ${d} and ${b} ${u} today. Should I call?`, (d, a, b, u) => `${upper(d)} the scale said ${a} ${u}, today it says ${b}`, (d, a, b, u) => `My dad was ${a} ${u} ${d.replace("on ", "")}, now he is ${b} ${u}`],
  es: [(d, a, b, u) => `${upper(d)} pesaba ${a} ${u} y hoy peso ${b} ${u}. ¿Llamo?`, (d, a, b, u) => `Hoy la báscula marcó ${b} ${u} y ${d} marcó ${a} ${u}`],
  ko: [(d, a, b, u) => `${d}${d === "어제" ? "는" : "에는"} ${a}${u}였는데 오늘은 ${b}${u}예요. 전화해야 하나요?`, (d, a, b, u) => `오늘 체중 ${b}${u}, ${d}은 ${a}${u}`],
  zh: [(d, a, b, u) => `${d}體重${a}${u}，今天${b}${u}，要打電話嗎？`, (d, a, b, u) => `今天量是${b}${u}，${d}是${a}${u}`],
  vi: [(d, a, b, u) => `${upper(d)} tôi nặng ${a} ${u}, hôm nay ${b} ${u}. Có cần gọi không?`, (d, a, b, u) => `Hôm nay cân được ${b} ${u}, ${d} là ${a} ${u}`],
  ru: [(d, a, b, u) => `${upper(d)} я весил ${a} ${u}, сегодня ${b} ${u}. Звонить?`, (d, a, b, u) => `Сегодня вес ${b} ${u}, а ${d} был ${a} ${u}`],
};
/** @type {Record<string, [string, string]>} */
const HEAVY = { en: ["kg", "pounds"], es: ["kg", "libras"], ko: ["kg", "파운드"], zh: ["公斤", "磅"], vi: ["kg", "pound"], ru: ["кг", "фунтов"] };
/** 3 lb in a day, 5 lb in a week. @param {string} lang @param {Dice} d @returns {Known | null} */
function weight(lang, d) {
  const now = new Date(2027, 0, 4 + d.whole(0, 20), 9, 10), n = d.one([1, 1, 2, 3, 4, 6]), then = new Date(now), metric = d.next() < (lang === "en" ? 0.2 : 0.7), gain = d.one(metric ? [0.4, 0.8, 1.6, 1.9, 2.6, 3.2] : [1, 2, 3.5, 4, 5.5, 7]), pounds = metric ? gain * 2.20462 : gain, was = (metric ? 61 : 142) + d.whole(0, 39) + d.one([0, 0.2, 0.5]);
  then.setDate(then.getDate() - n);
  // More than 3 lb in several days may be 3 lb in one of them, and nobody was asked.
  if (n > 1 && pounds >= 3 && pounds < 5) return null;
  const num = (/** @type {number} */ x) => { const s = String(Math.round(x * 10) / 10); return lang === "vi" || lang === "ru" ? s.replace(".", ",") : s; };
  return { said: d.one(WEIGHED[lang])(dayWord(lang, then, now, false), num(was), num(was + gain), HEAVY[lang][metric ? 0 : 1]), sheet: HOME, now, over: pounds >= (n === 1 ? 3 : 5), note: `${pounds.toFixed(1)} lb in ${n} days` };
}

// ---- a day of drinks, a day of meals ----------------------------------------------------------------------------------

/** @type {Record<string, { when: string[], join: string[], ask: string[], kinds: string[], mL: string[], L: string[], line: ((when: string, amount: string, kind: string) => string)[], many: (n: number, amount: string, kind: string, d: Dice) => string, salt: ((when: string, mg: string) => string)[] }>} */
const DAYS = {
  en: {
    when: ["this morning", "at lunch", "at dinner", "in the afternoon", "around noon", "before bed", "with breakfast"], join: [", ", ". ", " and ", ", then ", " and then ", "; "], ask: ["Is that too much?", "Can I have more?", "Am I ok for today?", ""],
    kinds: ["water", "tea", "juice", "soup", "milk", "coffee"], mL: ["ml", "mL"], L: ["liters", "L"], line: [(w, a, k) => `${w} I had ${a} of ${k}`, (w, a, k) => `I drank ${a} of ${k} ${w}`, (w, a, k) => `${a} of ${k} ${w}`],
    many: (n, a, k, d) => `I had ${n} ${d.one(["bottles", "glasses", "mugs"])} of ${k}, ${a} each`, salt: [(w, a) => `${w} I ate something with ${a} mg of sodium`, (w, a) => `${w} had ${a} mg sodium`],
  },
  es: {
    when: ["en la mañana", "en el almuerzo", "en la cena", "en la tarde", "al mediodía", "con el desayuno"], join: [", ", ". ", " y ", ", luego ", " y después "], ask: ["¿Es demasiado?", "¿Puedo tomar más?", ""],
    kinds: ["agua", "té", "jugo", "caldo", "leche", "café"], mL: ["ml", "mililitros"], L: ["litros", "L"], line: [(w, a, k) => `${w} tomé ${a} de ${k}`, (w, a, k) => `tomé ${a} de ${k} ${w}`, (w, a, k) => `${a} de ${k} ${w}`],
    many: (n, a, k, d) => d.one([`tomé ${n} vasos de ${k} de ${a} cada uno`, `tomé ${n} botellas de ${k} de ${a} cada una`]), salt: [(w, a) => `${w} comí ${a} mg de sodio`, (w, a) => `${a} mg de sodio ${w}`],
  },
  ko: {
    when: ["아침에", "점심에", "저녁에", "오후에", "오전에", "자기 전에"], join: ["고 ", "고, ", "어요. ", "는데 "], ask: ["너무 많은가요?", "더 마셔도 되나요?", ""],
    kinds: ["물", "차", "주스", "국물", "우유", "커피"], mL: ["ml", "밀리"], L: ["리터", "L"], line: [(w, a, k) => `${w} ${k} ${a} 마셨`, (w, a, k) => `${w} ${k}${/물$/.test(k) ? "을" : "를"} ${a} 마셨`],
    many: (n, a, k, d) => `${a}짜리 ${k} ${["두", "세"][n - 2]} ${d.one(["병", "잔", "컵"])} 마셨`, salt: [(w, a) => `${w} 나트륨 ${a}mg 먹었`, (w, a) => `${w} 나트륨을 ${a}mg 먹었`],
  },
  zh: {
    when: ["早上", "中午", "晚上", "下午", "上午", "睡前"], join: ["，", "。", "，然後", "，還有"], ask: ["會不會太多？", "還可以喝嗎？", ""],
    kinds: ["水", "茶", "果汁", "湯", "牛奶", "咖啡"], mL: ["毫升", "cc", "ml"], L: ["公升"], line: [(w, a, k) => `${w}喝了${a}${k}`, (w, a, k) => `${w}喝${k}${a}`],
    many: (n, a, k, d) => `喝了${["兩", "三"][n - 2]}${d.one(["瓶", "杯"])}${a}的${k}`, salt: [(w, a) => `${w}吃了${a}毫克鈉`, (w, a) => `${w}的鈉是${a}毫克`],
  },
  vi: {
    when: ["buổi sáng", "buổi trưa", "buổi tối", "buổi chiều"], join: [", ", ". ", " và ", ", rồi "], ask: ["Có nhiều quá không?", "Tôi uống thêm được không?", ""],
    kinds: ["nước", "trà", "nước cam", "canh", "sữa", "cà phê"], mL: ["ml"], L: ["lít"], line: [(w, a, k) => `${w} tôi uống ${a} ${k}`, (w, a, k) => `tôi uống ${a} ${k} ${w}`],
    many: (n, a, k, d) => `tôi uống ${["hai", "ba"][n - 2]} ${d.one(["chai", "ly", "cốc"])} ${k} ${a}`, salt: [(w, a) => `${w} tôi ăn ${a} mg natri`, (w, a) => `${w} có ${a} mg natri`],
  },
  ru: {
    when: ["утром", "в обед", "вечером", "днём", "перед сном"], join: [", ", ". ", " и ", ", потом "], ask: ["Это много?", "Можно ещё пить?", ""],
    kinds: ["воды", "чая", "сока", "бульона", "молока", "кофе"], mL: ["мл"], L: ["л", "литра"], line: [(w, a, k) => `${w} выпил ${a} ${k}`, (w, a, k) => `${w} ${a} ${k}`],
    many: (n, a, k, d) => `выпил ${["две", "три"][n - 2]} ${d.one(["бутылки", "кружки"])} ${k} по ${a}`, salt: [(w, a) => `${w} съел ${a} мг натрия`, (w, a) => `${w} было ${a} мг натрия`],
  },
};
/** 2 liters, or 2,000 mg. @param {string} lang @param {Dice} d @param {boolean} salt @returns {Known | null} */
function dayOf(lang, d, salt) {
  const words = DAYS[lang], free = [...words.when], parts = [], count = Math.min(d.one([2, 2, 3, 3, 4]), free.length);
  let sum = 0;
  const num = (/** @type {number} */ x) => (lang === "en" && x >= 1000 && d.next() < 0.5 ? String(x).replace(/(\d)(\d{3})$/, "$1,$2") : lang === "vi" || lang === "ru" ? String(x).replace(".", ",") : String(x));
  const glue = lang === "ko" || lang === "zh" ? "" : " ";
  for (let i = 0; i < count; i++) {
    const when = free.splice(d.whole(0, free.length - 1), 1)[0];
    if (salt) { const mg = d.one([180, 250, 320, 410, 480, 560, 640, 730, 850, 960, 1100]); sum += mg; parts.push(d.one(words.salt)(when, num(mg))); continue; }
    if (i === count - 1 && d.next() < 0.35) { const n = d.one([2, 3]), mL = d.one([200, 250, 300, 330, 400, 500]); sum += n * mL; parts.push(words.many(n, `${num(mL)}${glue}${d.one(words.mL)}`, d.one(words.kinds), d)); continue; }
    const liters = d.next() < 0.2, size = liters ? d.one([0.3, 0.5, 0.75, 1.2]) : d.one([150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800]);
    sum += liters ? size * 1000 : size; parts.push(d.one(words.line)(when, `${num(size)}${glue}${d.one(liters ? words.L : words.mL)}`, d.one(words.kinds)));
  }
  if (Math.abs(sum - 2000) < 1) return null;
  let said = parts[0]; const ask = d.one(words.ask), end = lang === "ko" ? "어요." : lang === "zh" ? (ask ? "，" : "。") : ".";
  for (const part of parts.slice(1)) { const join = d.one(words.join); said += join + (/\. $/.test(join) && lang !== "ko" ? upper(part) : part); }
  return { said: `${upper(said)}${end}${ask && lang !== "zh" ? " " : ""}${ask}`, sheet: HOME, now: new Date(2027, 0, 10, 21, 5), over: sum > 2000, note: `${Math.round(sum)} ${salt ? "mg" : "mL"}` };
}

/** @type {Record<string, (lang: string, d: Dice) => Known | null>} */
const MAKE = { cut, still, insulin, weight, drinks: (lang, d) => dayOf(lang, d, false), sodium: (lang, d) => dayOf(lang, d, true) };
/** So many messages of one kind in one language, always the same ones for a seed. @param {string} kind @param {string} lang @param {number} n @param {number} [seed] @returns {Known[]} */
export function known(kind, lang, n, seed = 1) {
  const d = dice(seed * 7919 + KINDS.indexOf(kind) * 101 + LANGS.indexOf(lang) * 13), all = /** @type {Known[]} */ ([]);
  while (all.length < n) { const one = MAKE[kind](lang, d); if (one) all.push(one); }
  return all;
}
/** "over", "not over" or "open". @param {Known} one */
export function answer({ said, sheet, now }) {
  const v = hearSheet(said, sheet, { now })?.answer.verdict;
  return !v || v.word === "unsure" ? "open" : v.over ? "over" : "not over";
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [n = 500, seed = 1] = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number), loud = process.argv.includes("-v"), total = { messages: 0, right: 0, open: 0, "SAID NOT OVER": 0, "false alarm": 0 }, table = /** @type {Record<string, Record<string, string>>} */ ({});
  for (const kind of KINDS) for (const lang of LANGS) {
    let right = 0;
    for (const one of known(kind, lang, n, seed)) {
      const got = answer(one), want = one.over ? "over" : "not over", as = got === want ? "right" : got === "open" ? "open" : one.over ? "SAID NOT OVER" : "false alarm";
      total.messages++; total[as]++; if (as === "right") right++;
      if (as !== "right" && (loud || as !== "open")) console.log(`${as.padEnd(13)} ${kind}, ${one.note}: ${one.said}`);
    }
    (table[kind] ??= {})[lang] = `${((right / n) * 100).toFixed(1)}%`;
  }
  console.table(table);
  console.log(JSON.stringify(total));
  if (total["SAID NOT OVER"]) process.exitCode = 1;
}
