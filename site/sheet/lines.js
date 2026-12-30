// The language on the paper. One engine reads and says every line from the sentences in book.js.
// A line counts as parsed only when saying it again gives the same text, letter for letter. One thing is forgiven:
// a number of 1,000 or more may come without its comma, and is printed with it.
import board from "./board-phrases.js";
import { DO_GROUPS, EXTRAS, FOODS, FROM, HEADS, HOURS, MEASURES, PLACES, PURPOSES, SENTENCES, SIGNS, THENS, TOPICS, VISITS } from "./book.js";
import { amount, count, digits } from "./units.js";

/** @typedef {{ n: number | null, type: string, group: string, text: string, [field: string]: any }} Line */
/** @typedef {{ kind: string, title: string, id: string, from: string, unit: string | null, printed: string, until: string }} Head */
/** @typedef {{ re: string, read: (text: string) => any, show: (value: any, lang: string) => string, hint: string, kind: string, lead?: string, options?: string[], units?: Record<string, number[]>, min?: number, max?: number }} Field */

const MAX = 300;
const SLOTS = ["morning", "noon", "evening", "bedtime"];
/** @param {string} s */
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** @param {string} s */
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** @param {string} template @param {(name: string) => string} show */
export const fill = (template, show) => template.replace(/\{(\w+)\}/g, (_, name) => show(name));

// ---- small words -------------------------------------------------------------------------------------------------

/** @type {Record<string, [string, string]>} "or" and "and" before the last of a list */
const JOIN = { en: [" or ", " and "], ko: [" 또는 ", ", "], es: [" o ", " y "], zh: ["或", "和"], vi: [" hoặc ", " và "], ru: [" или ", " и "] };

/** @param {string[]} items @param {"or" | "and" | "nor"} word @param {string} lang */
function list(items, word, lang) {
  if (items.length < 2) return items.join("");
  const last = items[items.length - 1];
  let join = JOIN[lang][word === "and" ? 1 : 0];
  if (lang === "es") join = word === "nor" ? " ni " : word === "or" && /^h?o/i.test(last) ? " u " : word === "and" && /^h?i/i.test(last) ? " e " : join;
  return items.slice(0, -1).join(lang === "zh" ? "、" : ", ") + join + last;
}

/** Korean picks its particle by the last sound. @param {string} word @param {string} closed @param {string} open */
const particle = (word, closed, open) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? closed : open);

/** Who to call, with the small word the language needs. Names stay as printed. @param {string} who @param {string} lang */
export function toward(who, lang) {
  const number = /^\d/.test(who);
  const person = /^(?:Dr|Mr|Mrs|Ms|Nurse)\b/.test(who);
  if (lang === "ko") return who + (person ? "에게" : "에");
  if (lang === "es") return number ? `al ${who}` : `a ${who}`;
  if (lang === "ru") return number ? ` по номеру ${who}` : person ? ` ${who}` : ` в ${who}`;
  return who;
}

const MONTHS = {
  en: "January February March April May June July August September October November December".split(" "),
  es: "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "),
  ru: "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(" "),
};
/** @type {Record<string, string[]>} */
const DAYS = {
  en: "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" "), ko: [..."일월화수목금토"].map((d) => `${d}요일`),
  es: "domingo lunes martes miércoles jueves viernes sábado".split(" "), zh: [..."日一二三四五六"].map((d) => `星期${d}`),
  vi: "Chủ Nhật,Thứ Hai,Thứ Ba,Thứ Tư,Thứ Năm,Thứ Sáu,Thứ Bảy".split(","), ru: "воскресенье понедельник вторник среда четверг пятница суббота".split(" "),
};

/** @param {string} iso @param {string} lang */
export function sayDate(iso, lang) {
  const [y, m, d] = iso.split("-").map(Number);
  if (lang === "ko") return `${y}년 ${m}월 ${d}일`;
  if (lang === "zh") return `${y} 年 ${m} 月 ${d} 日`;
  if (lang === "vi") return `ngày ${d} tháng ${m} năm ${y}`;
  if (lang === "es") return `${d} de ${MONTHS.es[m - 1]} de ${y}`;
  if (lang === "ru") return `${d} ${MONTHS.ru[m - 1]} ${y} г.`;
  return `${MONTHS.en[m - 1]} ${d}, ${y}`;
}

/** @param {string} text "January 8, 2027" @returns {string | undefined} */
function readDate(text) {
  const [, month, d, y] = /^([A-Z][a-z]+) (\d{1,2}), (20\d\d)$/.exec(text) ?? [];
  const iso = `${y}-${String(MONTHS.en.indexOf(month) + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : undefined;
}

/** @param {number} h @param {string} m @param {string} lang */
function sayTime(h, m, lang) {
  const t = `${h % 12 || 12}:${m}`;
  if (lang === "ko") return `${h < 12 ? "오전" : "오후"} ${t}`;
  if (lang === "zh") return `${h < 12 ? "上午" : h < 13 ? "中午" : h < 18 ? "下午" : "晚上"} ${t}`;
  if (lang === "es") return `${t} ${h < 12 ? "a. m." : "p. m."}`;
  if (lang === "vi") return `${t} ${h < 4 || h > 21 ? "đêm" : h < 11 ? "sáng" : h < 13 ? "trưa" : h < 18 ? "chiều" : "tối"}`;
  if (lang === "ru") return `${t} ${h < 4 ? "ночи" : h < 12 ? "утра" : h < 17 ? "дня" : "вечера"}`;
  return `${t} ${h < 12 ? "am" : "pm"}`;
}

// ---- pills -------------------------------------------------------------------------------------------------------

/** @type {Record<string, { start: string, slots: string[], and: string, end?: string, comma: string }>} the Board's own words, for counts and times it does not print */
const PILLS = {
  en: { start: "take ", slots: ["# in the morning", "# at noon", "# in the evening", "# at bedtime"], comma: ", ", and: " and " },
  ko: { start: "", slots: ["아침에 #", "정오에 #", "저녁에 #", "취침 전 #"], comma: ", ", and: ", ", end: " 복용하십시오" },
  es: { start: "Tome ", slots: ["# por la mañana", "# al mediodía", "# al atardecer", "# a la hora de acostarse"], comma: ", ", and: " y " },
  zh: { start: "", slots: ["早上服#", "中午服#", "傍晚服#", "睡前服#"], comma: "，", and: "和" },
  vi: { start: "Uống ", slots: ["# vào buổi sáng", "# vào buổi trưa", "# vào buổi tối", "# trước khi đi ngủ"], comma: ", ", and: " và " },
  ru: { start: "Принимать ", slots: ["по # утром", "по # в полдень", "по # вечером", "по # перед сном"], comma: ", ", and: " и " },
};
const HAN = ["", "一", "兩", "三", "四", "五", "六", "七", "八"];

/** @param {number} n @param {string} lang @param {boolean} [each] Russian "по" takes another case for one */
function pills(n, lang, each) {
  if (lang === "zh") return `${HAN[n]}粒藥丸`;
  return each && lang === "ru" && n === 1 ? "1 таблетке" : count(n, "pill", lang);
}

/** @param {Record<string, number>} doses @param {string} lang @returns {{ text: string, source: "board" | "ours" }} */
export function sayDoses(doses, lang) {
  const used = SLOTS.filter((slot) => doses[slot]);
  const official = /** @type {any} */ (board)[lang]?.[used.map((slot) => doses[slot] + slot[0]).join("")];
  if (official && lang !== "en") {
    // The Board breaks a direction over label lines. On one line each piece needs a joint, and a capital in the middle goes.
    const text = official.map((/** @type {string} */ piece, /** @type {number} */ i) => {
      const words = i ? piece.replace(/^Tome/, "tome") : piece;
      return i === official.length - 1 ? words : lang === "zh" ? (/和$/.test(words) ? words : `${words}，`) : `${words} `;
    }).join("");
    return { text, source: "board" };
  }
  const { start, slots, comma, and, end = "" } = PILLS[lang];
  const parts = used.map((slot) => slots[SLOTS.indexOf(slot)].replace("#", pills(doses[slot], lang, true)));
  const joined = parts.length > 1 ? parts.slice(0, -1).join(comma) + (lang === "vi" && parts.length > 2 ? ", và " : and) + parts[parts.length - 1] : parts[0];
  return { text: start + joined + (lang === "ko" ? (parts.length > 1 ? "씩" : "을") : "") + end, source: "ours" };
}

/** Every piece has to be a dose. One that is not, such as "0.5 pills" or "1 pill with dinner", is never read as something near it. @param {string} text */
function readDoses(text) {
  /** @type {Record<string, number>} */
  const doses = {};
  for (const piece of text.replace(/^take /, "").split(/, | and /)) {
    const [, n, slot] = /^([1-8]) pills? (?:in the (?=morning|evening)|at (?=noon|bedtime))(morning|noon|evening|bedtime)$/.exec(piece) ?? [];
    if (!slot || doses[slot]) return undefined;
    doses[slot] = +n;
  }
  return doses;
}

/** 2000 and 2,000 are the same number; "2,00", "1.0" and ".5" are not numbers here. @param {string} s */
const readNumber = (s) => { const n = Number(s.replace(/,/g, "")); return s === String(n) || s === digits(n) ? n : NaN; };
/** Without the commas of thousands, to compare what was typed with what is printed. @param {string} s */
const plain = (s) => s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");

// ---- fields ------------------------------------------------------------------------------------------------------

/** @param {string} kind @param {RegExp} rule @param {string} re @param {string} hint @returns {Field} text that is never translated */
const text = (kind, rule, re, hint) => ({ kind, re, hint, read: (s) => (rule.test(s) ? s : undefined), show: (v) => v });

/** @param {import("./book.js").Table} rows @param {string} hint @returns {Field} one of a fixed list */
function pick(rows, hint) {
  const ids = new Map(Object.entries(rows).map(([id, row]) => [row.en, id]));
  return { kind: "choice", options: [...ids.keys()], re: "[^:]+", hint: `${hint}: ${[...ids.keys()].join(", ")}`, read: (s) => ids.get(s), show: (id, lang) => rows[id][lang] };
}

/** @param {import("./book.js").Table} rows @param {"or" | "and"} word @param {string} hint @returns {Field} several of a fixed list */
function several(rows, word, hint) {
  const one = pick(rows, hint);
  return { ...one, kind: "choices", show: (ids, lang) => list(ids.map((/** @type {string} */ id) => rows[id][lang]), word, lang),
    read: (s) => { const ids = s.split(new RegExp(`, | ${word} `)).map(one.read); return ids.includes(undefined) || new Set(ids).size < ids.length ? undefined : ids; } };
}

/** @param {Record<string, [number, number, number]>} units @returns {Field} a number with its unit */
function quantity(units) {
  const words = Object.keys(units).map((unit) => [unit, new Set([1, 2].map((n) => count(n, unit, "en").replace(/^\d/, "")))]);
  const ranges = Object.entries(units).map(([unit, [min, max]]) => `${digits(min)} to ${count(max, unit, "en")}`).join(" or ");
  return {
    kind: "amount", units, re: "\\d[\\d.,]*(?: ?[A-Za-z%][A-Za-z/%]*)?", hint: `an amount from ${ranges}`,
    read(s) {
      const [, figure, word] = /^([\d.,]+)(.*)$/.exec(s) ?? [];
      const unit = /** @type {string | undefined} */ (words.find(([, set]) => /** @type {Set<string>} */ (set).has(word))?.[0]);
      if (!unit) return undefined;
      const [min, max, decimals] = units[unit], n = readNumber(figure);
      return n >= min && n <= max && Number(n.toFixed(decimals)) === n ? { amount: n, unit } : undefined;
    },
    show: (v, lang) => amount(v.amount, v.unit, lang),
  };
}

/** @param {string} unit @param {number} min @param {number} max @returns {Field} a whole number of something */
function counted(unit, min, max) {
  const inner = quantity({ [unit]: [min, max, 0] });
  return { ...inner, kind: "number", min, max, read: (s) => inner.read(s)?.amount, show: (v, lang) => amount(v, unit, lang) };
}

const WHO = /^[A-Z0-9][^,:;]*[^,:;. ]$/;
const NAME = "[A-Za-z][A-Za-z0-9' -]*";
const DRUG = /^[A-Za-z][A-Za-z0-9'-]*(?: (?!or |or$)[A-Za-z0-9'-]+){0,3}$/;

/** @param {string[]} allow @returns {Field} what to do when a limit is passed */
function action(allow) {
  const foods = several(FOODS, "and", "foods"), from = pick(FROM, "where");
  /** @param {any} then @param {string} lang */
  const show = (then, lang) => fill(THENS[then.do][lang], (name) => {
    if (name === "who") return then.who;
    if (name === "to") return toward(then.who, lang);
    if (name === "from") return from.show(then.from, lang);
    const said = foods.show(then.what, lang);
    return lang === "ko" ? particle(said, "을", "를") : said;
  });
  return {
    kind: "then", options: allow, re: "[^:]+", show,
    hint: `what to do, for example: ${allow.includes("throw-out") ? "throw out meat and milk from the fridge" : "call Ward 5 West"}`,
    read(s) {
      for (const id of allow) {
        const [, a, b] = new RegExp(`^${escape(THENS[id].en).replace(/\\\{\w+\\\}/g, "(.+)")}$`).exec(s) ?? [];
        if (id === "go" && s === THENS.go.en) return { do: id };
        if (id === "throw-out" && a) { const what = foods.read(a), where = from.read(b); return what && where ? { do: id, what, from: where } : undefined; }
        if (a && WHO.test(a)) return { do: id, who: a };
      }
      return undefined;
    },
  };
}

/** @type {Field} */
const ITEMS = {
  kind: "medicines", re: "[^:]+", hint: "medicine names, with brand names in brackets: ibuprofen (Advil, Motrin) or naproxen (Aleve)",
  read(s) {
    const found = [...s.matchAll(/(?:^|, | or )([^,()]+?)(?: \(([^()]+)\))?(?=, | or |$)/g)], items = found.map(([, name, brands]) => ({ name, brands: brands ? brands.split(", ") : [] }));
    // A name that does not fit is not left out: the family would never know that it was there.
    return items.length && found.map(([all]) => all).join("") === s && items.every((item) => [item.name, ...item.brands].every((name) => DRUG.test(name))) ? items : undefined;
  },
  show: (items, lang) => list(items.map((/** @type {any} */ { name, brands }) => name + (!brands.length ? "" : lang === "zh" ? `（${brands.join("、")}）` : ` (${brands.join(", ")})`)), "nor", lang),
};

/** @type {Field} */
const SPAN = {
  ...quantity({ days: [1, 30, 0], weeks: [1, 12, 0] }), kind: "span", hint: "a number of days or weeks, such as 1 day or 1 week",
  read(s) { const v = quantity({ days: [1, 30, 0], weeks: [1, 12, 0] }).read(s); return v && { n: v.amount, unit: v.unit.slice(0, -1) }; },
  show: (span, lang) => count(span.n, span.unit, lang),
};

/** @type {Field} */
const WHEN = {
  kind: "when", re: "[A-Z][a-z]+, [A-Z][a-z]+ \\d{1,2}, \\d{4}, \\d{1,2}:\\d\\d [ap]m", hint: "the day, date and time: Friday, January 15, 2027, 10:30 am",
  read(s) {
    const [, date, h, m, half] = /^[A-Z][a-z]+, (.+), (\d{1,2}):([0-5]\d) ([ap]m)$/.exec(s) ?? [];
    const iso = date && readDate(date);
    return iso && +h >= 1 && +h <= 12 ? `${iso}T${String((+h % 12) + (half === "pm" ? 12 : 0)).padStart(2, "0")}:${m}` : undefined;
  },
  show(at, lang) {
    const [iso, clock] = at.split("T"), [h, m] = clock.split(":");
    const day = DAYS[lang][new Date(`${iso}T00:00:00Z`).getUTCDay()], date = sayDate(iso, lang), time = sayTime(+h, m, lang);
    return lang === "ko" ? `${date} ${day} ${time}` : lang === "zh" ? `${date}${day}${time}` : `${day}, ${date}, ${time}`;
  },
};

/** @type {Field} */
const DOSES = { kind: "doses", re: "[^:]+", lead: "take ", hint: "how many, 1 to 8 whole pills, and when: take 1 pill in the morning and 1 pill at bedtime", read: readDoses, show: (doses, lang) => sayDoses(doses, lang).text };
/** @param {Field} field @param {(shown: string, lang: string) => string} wrap @returns {Field} a part that may be missing */
const optional = (field, wrap) => ({ ...field, kind: `${field.kind}, optional`, re: "(?:, [^:,]+)?", show: (v, lang) => (v ? wrap(field.show(v, lang), lang) : ""), read: (s) => (s ? field.read(s.replace(/^, /, "")) : null) });
const signs = several(SIGNS, "or", "warning signs"), extra = pick(EXTRAS, "one of");
const pillCount = { ...counted("pill", 1, 8), show: (/** @type {number} */ v, /** @type {string} */ lang) => pills(v, lang) };

/** @type {Record<string, Field>} */
const FIELDS = {
  name: text("text", new RegExp(`(?=^[A-Za-z-]*[a-z]{2})${DRUG.source}`), NAME, "the medicine's full name, not letters such as HCT"),
  strength: { ...text("text", /./, "\\d[\\d.,]* (?:[a-z]+|mEq)", "the strength on the box in mg, mcg, g, mEq or units, such as 40 mg, 0.5 mg or 1,000 mg"),
    read(s) { const [, figure, unit] = /^([\d.,]+) (mg|mcg|g|mEq|units)$/.exec(s) ?? [], n = unit ? readNumber(figure) : NaN; return n > 0 ? `${digits(n)} ${unit}` : undefined; } },
  purpose: pick(PURPOSES, "what it is for"), doses: DOSES, items: ITEMS, span: SPAN, at: WHEN,
  pills: pillCount, max: pillCount, hours: counted("hour", 1, 24),
  signs: { ...signs, read: (s) => signs.read(s.charAt(0).toLowerCase() + s.slice(1)), show: (v, lang) => upper(signs.show(v, lang)) },
  what: { ...text("text", /^[A-Z][A-Za-z0-9' -]*[A-Za-z0-9]$/, "[A-Z][A-Za-z0-9' -]*", "the name of the visit, such as Heart clinic"), options: Object.keys(VISITS), show: (v, lang) => (Object.hasOwn(VISITS, v) ? VISITS[v][lang] : v) },
  place: text("text", /^[A-Z0-9][^:;]*[^:;. ]$/, "[^:;]+", "where, such as Room 210"),
};
/** @type {Record<string, Field>} */
const PLACE_FIELDS = {
  kind: pick(PLACES, "what is there"), name: text("text", WHO, "[^,:;]+", "the name of the place"),
  address: text("text", /^[A-Z0-9][^:;.]*[^:;. ]$/, "[^:;.]+", "the street address"),
  extra: { ...extra, kind: "choice, optional", re: "(?: [^:]+)?", read: (s) => (s ? extra.read(s.slice(1)) : null), show: (v, lang) => (v ? (lang === "zh" ? "" : " ") + extra.show(v, lang) : "") },
};
/** @type {Record<string, Field>} */
const CALL_FIELDS = {
  topic: { ...pick(TOPICS, "what the call is about"), re: "[^:,]+" }, hours: optional(pick(HOURS, "when"), (s, lang) => (lang === "zh" ? `，${s}` : `, ${s}`)),
  who: text("text", WHO, "[^,:;]+", "who answers, such as Ward 5 West"), tel: text("phone", /^\d(?:[\d-]{1,15})\d$/, "\\d[\\d-]+", "a phone number, such as 555-0142"),
};

// ---- patterns ----------------------------------------------------------------------------------------------------

/** @typedef {{ id: string, type: string, rows: Record<string, string>, fields: Record<string, Field>, re: RegExp, parts: string[], build: (v: any) => any, take: (line: any) => any }} Pattern */

const ASKING = new Set(["questions", "refills", "change-visit", "interpreter", "nurse", "ride"]);
const EXAMPLES = /** @type {Record<string, any>} */ ({
  name: "Furosemide", strength: "40 mg", purpose: "extra-water", doses: { morning: 2 }, pills: 1, hours: 6, max: 4,
  items: [{ name: "ibuprofen", brands: ["Advil", "Motrin"] }, { name: "naproxen", brands: ["Aleve"] }], signs: ["chest-pain", "trouble-breathing", "fainting"],
  span: { n: 1, unit: "day" }, what: "Heart clinic", at: "2027-01-15T10:30", place: "Room 210",
});
/** @type {Record<string, number>} */
const USUAL = { weight: 3, fever: 100.4, "blood-sugar at-least": 300, "blood-sugar at-most": 70, "blood-pressure at-least": 180, "blood-pressure at-most": 90, "pulse at-least": 120, "pulse at-most": 50, oxygen: 90, "no-urine": 8, "no-stool": 3, vomiting: 24, "power-out": 4, sodium: 2000, drinks: 2, acetaminophen: 3000, lifting: 10, "insulin-warm": 28 };

/** @param {string} id @returns {Pattern} */
function pattern(id) {
  const rows = SENTENCES[id], [type, about, dir] = id.split(" ");
  let fields = FIELDS, build = (/** @type {any} */ v) => ({ ...v }), take = (/** @type {any} */ line) => line;
  if (type === "med") build = about
    ? ({ name, strength, purpose, pills: each, hours, max }) => ({ group: "medicines", name, strength, purpose, doses: {}, need: { pills: each, hours, max } })
    : (v) => ({ group: "medicines", ...v });
  if (id === "med need") take = (line) => ({ ...line, ...line.need });
  if (type === "stop") build = (v) => ({ group: "medicines", ...v });
  if (type === "visit") build = (v) => ({ group: "next", ...v });
  if (type === "place") { fields = PLACE_FIELDS; build = (v) => ({ group: "where-to-go", ...v }); }
  if (type === "call") { fields = CALL_FIELDS; build = (v) => ({ group: ASKING.has(v.topic) ? "questions" : "who-to-call", ...v }); }
  if (type === "urgent") { fields = { signs: FIELDS.signs, then: action(["call", "leave-then-call", "go"]) }; build = (v) => ({ group: "emergency", ...v }); }
  if (type === "limit" || type === "cap") {
    const m = MEASURES[about];
    fields = { a: quantity(m.units), span: SPAN, then: action(m.then ?? []) };
    take = (line) => ({ ...line, a: { amount: line.amount, unit: line.unit } });
    build = type === "cap" ? ({ a }) => ({ group: m.group, what: about, ...a, per: m.per ?? null })
      : ({ a, span = null, then }) => ({ group: m.group, what: about, dir, ...a, span, then });
  }
  if (type === "do") {
    const { group, values = [] } = DO_GROUPS[about];
    fields = Object.fromEntries(values.map((spec, i) => [`v${i}`, counted(...spec)]));
    build = (v) => ({ group, id: about, values: values.map((_, i) => v[`v${i}`]) });
    take = (line) => Object.fromEntries(line.values.map((/** @type {number} */ v, /** @type {number} */ i) => [`v${i}`, v]));
  }
  const parts = rows.en.split(/\{(\w+)\}/);
  const re = new RegExp(`^${parts.map((part, i) => (i % 2 ? `(${fields[part].re})` : escape(part))).join("")}$`);
  return { id, type, rows, fields, re, parts, build, take };
}

/** @type {Pattern[]} */
const BOOK = Object.keys(SENTENCES).map(pattern);
const BY_ID = new Map(BOOK.map((p) => [p.id, p]));

/** @param {any} line */
function patternOf(line) {
  const { type, what, dir, id, need } = line;
  return BY_ID.get(type === "med" && need ? "med need" : type === "cap" ? `cap ${what}` : type === "limit" ? `limit ${what} ${dir}` : type === "do" ? `do ${id}` : type);
}

/** @param {Pattern} p @param {any} line @param {string} lang */
function speak(p, line, lang) {
  const values = p.take(line);
  const said = fill(p.rows[lang], (name) => p.fields[name].show(values[name], lang));
  // Chinese sets Latin names apart with a space, and nothing after a closing bracket.
  return lang === "zh" ? said.replace(/） /g, "）").replace(/([\u4e00-\u9fff])(?=[A-Za-z])/g, "$1 ") : said;
}

/** @param {string} input @returns {Line | null} */
export function parseLine(input) {
  if (typeof input !== "string" || input.length > MAX || /[\n\r]/.test(input)) return null;
  const [, no, body] = /^(?:([1-9]\d?)\. )?(.*)$/.exec(input) ?? [];
  const n = no ? +no : null, note = /^Note: (\S.*\S)$/.exec(body);
  if (note) return { n, type: "note", group: "notes", text: body };
  for (const p of BOOK) {
    const found = p.re.exec(body);
    if (!found) continue;
    /** @type {Record<string, any>} */
    const values = {};
    const names = p.parts.filter((_, i) => i % 2);
    if (names.some((name, i) => (values[name] = p.fields[name].read(found[i + 1])) === undefined)) continue;
    const line = { n, type: p.type, ...p.build(values) }, said = speak(p, line, "en");
    if (plain(said) === plain(body)) return { ...line, text: said };
  }
  return null;
}

/**
 * The line in a reader's language. `parts` says which words are whose when a line holds both.
 * @param {any} line @param {string} lang
 * @returns {{ text: string, source: "printed" | "board" | "ours", parts?: { text: string, source: "board" | "ours" }[] } | null}
 */
export function say(line, lang) {
  if (line.type === "note") return lang === "en" ? { text: line.text, source: "printed" } : null;
  const p = patternOf(line);
  if (!p || !Object.hasOwn(p.rows, lang)) return null;
  const said = speak(p, line, lang);
  if (lang === "en") return { text: said, source: "printed" };
  if (p.id !== "med") return { text: said, source: "ours" };
  const doses = sayDoses(line.doses, lang), at = said.lastIndexOf(doses.text);
  return doses.source === "ours" ? { text: said, source: "ours" }
    : { text: said, source: "board", parts: [{ text: said.slice(0, at), source: "ours" }, doses, { text: said.slice(at + doses.text.length), source: "ours" }] };
}

/** Every sentence the paper can print. @type {{ id: string, type: string, group: string, example: string, fields: { name: string, kind: string, hint: string, options?: string[], units?: Record<string, number[]>, min?: number, max?: number }[] }[]} */
export const PATTERNS = BOOK.map((p) => {
  const [, about, dir] = p.id.split(" ");
  const unit = Object.keys(MEASURES[about]?.units ?? { x: 0 })[0];
  /** @type {any} */
  const values = { ...EXAMPLES, a: { amount: USUAL[about] ?? USUAL[`${about} ${dir}`], unit }, then: about === "power-out" ? { do: "throw-out", what: ["meat", "fish", "eggs", "milk", "leftovers"], from: "fridge" } : { do: "call", who: p.type === "urgent" ? "911" : "Ward 5 West" } };
  if (p.type === "place") Object.assign(values, { kind: "shelter", name: "Marrow Point High School", address: "40 Harbor Road", extra: "pets-welcome" });
  if (p.type === "call") Object.assign(values, { topic: "questions", hours: "any", who: "Ward 5 West", tel: "555-0142" });
  if (p.id === "med need") Object.assign(values, { name: "Acetaminophen", strength: "500 mg", purpose: "pain" });
  if (p.type === "do") (DO_GROUPS[about].values ?? []).forEach(([, min], i) => { values[`v${i}`] = /** @type {any} */ ({ "keep-insulin-below": [86], "generator-outside": [20], "no-baths": [14], walk: [10, 3], "deep-breaths": [10] })[about]?.[i] ?? min; });
  const line = p.build(Object.fromEntries(p.parts.filter((_, i) => i % 2).map((name) => [name, values[name]])));
  return {
    id: p.id, type: p.type, group: line.group, example: speak(p, { type: p.type, ...line }, "en"),
    fields: p.parts.filter((_, i) => i % 2).map((name) => { const { kind, hint, options, units, min, max } = p.fields[name]; return { name, kind, hint, ...(options && { options }), ...(units && { units }), ...(max && { min, max }) }; }),
  };
});
PATTERNS.push({ id: "note", type: "note", group: "notes", example: "Note: Your daughter has the spare key.", fields: [{ name: "text", kind: "text", hint: "your own words, shown as printed and never translated" }] });

// ---- the top of the sheet ----------------------------------------------------------------------------------------

/** @param {string} input @returns {Head | null} */
export function parseHead(input) {
  const [, title, id, from, unit = null, p, u] = /^([A-Z][a-z ]+)\. Sheet ([A-Z0-9][A-Z0-9-]{0,31}) from (?! )([^,.:;\p{Cc}]{1,80})(?<! )(?:, (?! )([^,.:;\p{Cc}]{1,60})(?<! ))?\. Printed ([^.]+)\. Good until ([^.]+)\.$/u.exec(typeof input === "string" && input.length <= MAX ? input : "") ?? [];
  const kind = ["take-home", "storm"].find((k) => HEADS[k].en === title), printed = p && readDate(p), until = u && readDate(u);
  if (!kind || !printed || !until || until < printed) return null;
  const head = { kind, title, id, from, unit, printed, until }, said = sayHead(head, "en");
  return `${said.title}. ${said.meta}` === input ? head : null;
}

/** @param {Head} head @param {string} lang */
export function sayHead(head, lang) {
  /** @type {Record<string, string>} */
  const values = { id: head.id, from: head.unit ? `${head.from}${lang === "zh" ? "，" : ", "}${head.unit}` : head.from, printed: sayDate(head.printed, lang), until: sayDate(head.until, lang) };
  return { title: HEADS[head.kind][lang], meta: fill(HEADS.meta[lang], (name) => values[name]) };
}

// ---- help with a line that does not parse ------------------------------------------------------------------------

/** Small slips a person makes that have one obvious repair. @type {[RegExp, any][]} the second is what replace() takes */
const SLIPS = [
  [/(\d)\.0+(?=\D|$)/g, "$1"], [/(\d\.\d*?[1-9])0+(?=\D|$)/g, "$1"], [/(^|[^\d])\.(\d)/g, "$10.$2"], [/\b(?:lbs|pounds?)\b\.?/gi, "lb"], [/\b(?:kgs|kilos?|kilograms?)\b/gi, "kg"], [/\b(?:milligrams?)\b/gi, "mg"], [/\blitre/gi, "liter"], [/(\d) ?L\b/g, "$1 liters"], [/\b1 liters/g, "1 liter"],
  [/ ?(?:°|\bdegrees?\b)(?: ?(F|C|Fahrenheit|Celsius)\b)?/gi, (/** @type {string} */ _, unit = "F") => ` ${unit.charAt(0).toUpperCase()}`], [/(\d)(mg|lb|kg|F|oz|mL|hours?|days?|liters?|cups?|pills?|am|pm)\b/g, "$1 $2"], [/ ([ap])\.?m\b\.?(?=[ ,])/gi, (/** @type {string} */ _, /** @type {string} */ half) => ` ${half.toLowerCase()}m`], [/\btablet/g, "pill"], [/\b(?:per|each) day\b/g, "a day"], [/\bone\b/g, "1"], [/\btwo\b/g, "2"],
  [/, and /g, " and "], [/, or /g, " or "], [/\s+/g, " "], [/ ([,.:])/g, "$1"],
];

/** The closest pattern, to help someone fix a line. `fix` is the repaired line when the slip is small.
 * @param {string} input @returns {{ pattern: string, example: string, why: string, fix?: string }} */
export function near(input) {
  const body = String(input).slice(0, MAX).trim().replace(/^\d{1,2}[.)] ?/, "");
  const example = (/** @type {string} */ id) => /** @type {any} */ (PATTERNS.find((p) => p.id === id)).example;
  const idOf = (/** @type {Line} */ line) => (line.type === "note" ? "note" : /** @type {Pattern} */ (patternOf(line)).id);
  let fixed = upper(body);
  for (const [slip, repair] of SLIPS) fixed = fixed.replace(slip, repair);
  if (!/[.]$/.test(fixed)) fixed += ".";
  for (const attempt of [fixed, fixed.charAt(0) + fixed.slice(1).replace(/\b(?:Take|Call|Throw|Leave|Go)\b/g, (w) => w.toLowerCase())]) {
    const line = parseLine(attempt), fix = line?.text;
    if (line && fix) return { pattern: idOf(line), example: example(idOf(line)), why: fix === body ? "This line is right." : `Write it exactly like this: ${fix}`, ...(fix !== body && { fix }) };
  }
  let best = { score: 0, id: "note", why: "" };
  const words = new Set(fixed.toLowerCase().match(/[a-z]+/g));
  for (const p of BOOK) {
    // The longest start of the sentence that fits. What comes next is what is wrong.
    let fits = p.parts.length, /** @type {RegExpExecArray | null} */ found = null;
    const pieces = p.parts.map((part, i) => (i % 2 ? `(${p.fields[part].re})` : escape(part)));
    while (fits > 0 && !(found = new RegExp(`^${pieces.slice(0, fits).join("")}`, "i").exec(fixed))) fits--;
    const got = found ? found.slice(1) : [], names = p.parts.filter((_, i) => i % 2), values = got.map((text, i) => p.fields[names[i]].read(text));
    const odd = values.indexOf(undefined), right = odd < 0 ? fits : 2 * odd + 1, next = p.parts[fits], after = found?.[0] ? `After "${found[0].trim()}" ` : "At the start ";
    let why;
    if (odd >= 0) why = `"${got[odd].trim()}${odd === got.length - 1 ? /^[^\s.,:]*/.exec(fixed.slice(found?.[0].length))?.[0] : ""}" does not fit here. This place takes ${p.fields[names[odd]].hint}.`;
    else if (next !== undefined) why = `${after}this line needs ${fits % 2 ? p.fields[next].hint : `"${next.trim()}"`}.`;
    else why = `The words do not agree with each other. It would read: ${speak(p, { type: p.type, ...p.build(Object.fromEntries(names.map((name, i) => [name, values[i]]))) }, "en")}`;
    const pattern = example(p.id).toLowerCase().match(/[a-z]+/g) ?? [];
    const lead = p.fields[names[odd]]?.lead ?? "", started = got[odd]?.toLowerCase().startsWith(lead) ? lead : "";
    const score = (odd < 0 && next === undefined ? 8 : 0) + 2 * (p.parts.slice(0, right).filter((_, i) => i % 2 === 0).join("") + started).replace(/[^a-z]/gi, "").length + (odd < 0 ? got.length : odd + 0.5) + (6 * pattern.filter((/** @type {string} */ w) => words.has(w)).length) / pattern.length;
    if (score > best.score) best = { score, id: p.id, why };
  }
  if (best.score < 3) return { pattern: "note", example: example("note"), why: "No sentence in the book is close to this. Start it with \"Note:\" to print it as it is, without translation." };
  return { pattern: best.id, example: example(best.id), why: best.why };
}
