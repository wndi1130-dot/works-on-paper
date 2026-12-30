// Ordinary talk around a simple statement never turns its verdict round. A statement whose verdict is certain, over or not over, stands among sentences
// with ages, prices, doses, times and bags in them, a question that quotes the limit, and a total after its parts. The truth comes from the numbers put in, never from the code that is tested.
// TALK=n runs n mixes in every language, TALK_SEED=n takes another row of them, TALK_SHOW=n prints the first n that were left unsure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hearSheet } from "../../site/reader/local.js";

process.env.TZ = "America/New_York";
const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const home = read("take_home_sheet"), storm = read("storm_sheet"), LANGS = ["en", "ko", "es", "zh", "vi", "ru"];
const SHEET = { sodium: home, drinks: home, day: home, week: home, fridge: storm, freezer: storm, out: storm, heat: storm, boil: storm, far: storm };
const MIXES = Number(process.env.TALK || 3500), SEED = Number(process.env.TALK_SEED || 20261224);
/** How many of a hundred certain verdicts talk may turn into "unsure". Bring it down, never up. It was en 0.6, ko 0.6, es 1, zh 0.6, vi 0.6, ru 1 before the gate and the calm words had the last say. */
const MOST_UNSURE = { en: 26, ko: 27, es: 29, zh: 30, vi: 29, ru: 24 };

const rows = readFileSync(new URL("talk.cases.txt", import.meta.url), "utf8").split(/\r?\n/).filter((row) => row.trim() && !row.startsWith("#")).map((row) => {
  const m = /^(\w\w) (?:(ask|sum):)?(\w+)((?: -\w+)*) \| (.+)$/.exec(row);
  assert.ok(m, `not a case: ${row}`);
  return { lang: m[1], role: m[2] ?? (m[3] === "talk" ? "talk" : "say"), kind: m[3], not: m[4].split(" -").slice(1), parts: m[5].split(" / ") };
});
const of = (lang, role, kind) => rows.filter((r) => r.lang === lang && r.role === role && (role === "talk" ? !r.not.includes(kind) : !kind || r.kind === kind));

/** The same row of numbers every time. */
function dice(seed) {
  let s = seed;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647, whole = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, whole, tenth: (lo, hi) => whole(lo * 10, hi * 10) / 10, by: (lo, hi, step) => whole(lo / step, hi / step) * step, one: (list) => list[whole(0, list.length - 1)] };
}

const two = (n) => String(n).padStart(2, "0"), PART = { en: ["am", "pm"], ko: ["오전", "오후"], es: ["de la mañana", "de la tarde", "de la noche"], zh: ["上午", "下午", "晚上"], vi: ["sáng", "chiều", "tối"] };
/** A clock time with its part of the day. @param {number} minute of the day */
function clock(lang, minute) {
  const h = Math.floor(minute / 60) % 24, m = minute % 60, h12 = h % 12 || 12, part = PART[lang]?.[h < 12 ? 0 : h < 18 || PART[lang].length < 3 ? 1 : 2];
  return { en: `${h12}:${two(m)} ${part}`, ko: `${part} ${h12}시${m ? ` ${m}분` : ""}`, es: `${h12}:${two(m)} ${part}`, zh: `${part}${h12}點${m ? `${m}分` : ""}`, vi: `${h12} giờ${m ? ` ${m}` : ""} ${part}`, ru: `${h}:${two(m)}` }[lang];
}
const BOILED = { en: ["seconds", "minutes"], ko: ["초", "분"], es: ["segundos", "minutos"], zh: ["秒", "分鐘"], vi: ["giây", "phút"], ru: ["секунд", "минут"] };
const point = (n, lang) => (["es", "vi", "ru"].includes(lang) ? String(n).replace(".", ",") : String(n));

/** Numbers for a statement that is over, or not over, by its own arithmetic. */
function numbersFor(lang, over, d) {
  const mg = over ? d.by(2050, 3400, 10) : d.by(900, 1850, 10), ml = over ? d.by(2100, 3500, 50) : d.by(700, 1850, 50), mg1 = d.by(300, mg - 300, 10), ml1 = d.by(200, ml - 200, 50);
  const kg = over ? d.tenth(1.4, 2.6) : d.tenth(0.3, 1.2), was = d.tenth(52, 88), h = over ? d.whole(5, 20) : d.whole(1, 3), from = d.by(0, 1435, 5), length = over ? d.by(270, 700, 5) : d.by(45, 225, 5), n = (v) => point(v, lang);
  return {
    mg: d.next() < 0.5 && mg > 999 ? mg.toLocaleString(["es", "vi"].includes(lang) ? "de-DE" : "en-US") : mg, mg1, mg2: mg - mg1, ml, ml1, ml2: ml - ml1, l: n(ml / 1000),
    kg: n(kg), was: n(was), is: n(Math.round((was + kg) * 10) / 10), lb: n(over ? d.tenth(3, 6) : d.tenth(0.5, 2.7)), lbw: n(over ? d.tenth(5, 9) : d.tenth(0.5, 2.7)), kgw: n(over ? d.tenth(2.3, 4) : d.tenth(0.3, 1.2)),
    h, hf: over ? d.whole(25, 60) : d.whole(5, 22), from: clock(lang, from), to: clock(lang, (from + length) % 1440), days: over ? d.whole(29, 60) : d.whole(3, 26), f: over ? d.whole(87, 101) : d.whole(62, 84), c: over ? d.whole(31, 38) : d.whole(18, 28),
    boil: over ? `${d.by(10, 50, 5)} ${BOILED[lang][0]}` : `${d.whole(2, 10)} ${BOILED[lang][1]}`, ft: over ? d.whole(4, 18) : d.whole(22, 60), m: over ? d.whole(2, 5) : d.whole(7, 20),
  };
}
const smallTalk = (lang, d) => ({
  age: d.whole(31, 97), kid: d.whole(5, 19), price: d.whole(6, 480), won: d.whole(2, 19), dose: d.one([5, 10, 20, 25, 40, 50, 80, 100]), clock: clock(lang, d.by(0, 1425, 15)), few: d.whole(2, 9), steps: d.one([d.by(1000, 9000, 500), d.by(1000, 9000, 500).toLocaleString("en-US")]), minutes: d.by(5, 55, 5), tel: d.whole(100, 199),
  hours: d.whole(4, 9), sys: d.whole(105, 159), dia: d.whole(60, 95), pulse: d.whole(55, 98), bus: d.whole(2, 99), years: d.whole(2, 40), room: d.whole(101, 420), pets: d.whole(12, 70),
});
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => { assert.ok(key in values, `no number for {${key}}`); return String(values[key]); });

/** Sentences one after the other, as people join them. */
function joined(lang, sentences, d) {
  const roll = d.next(), stop = lang === "zh" ? (roll < 0.5 ? "。" : roll < 0.9 ? "，" : "；") : roll < 0.7 ? ". " : roll < 0.8 ? "; " : ", ";
  return sentences.map((s, i) => (/\?|？$/.test(s) ? `${s}${lang === "zh" ? "" : " "}` : i < sentences.length - 1 ? s + stop : s)).join("").trim();
}
const CLOCKS = [2, 7, 11, 15, 18, 21].map((hour) => new Date(2027, 0, 13, hour, 20));
/** What the reader is told: over, under, or neither. */
function told(kind, text, now) {
  const verdict = hearSheet(text, SHEET[kind], { now })?.answer.verdict;
  return !verdict || verdict.word === "unsure" ? "unsure" : verdict.over ? "over" : "under";
}

for (const lang of LANGS) {
  test(`${lang}: every statement by itself has its verdict`, () => {
    const d = dice(SEED + LANGS.indexOf(lang)), wrong = [];
    for (const say of of(lang, "say")) for (const over of [true, false]) for (let i = 0; i < 6; i++) {
      const numbers = numbersFor(lang, over, d), text = joined(lang, say.parts.map((part) => fill(part, numbers)), d);
      const got = told(say.kind, text, d.one(CLOCKS));
      if (got !== (over ? "over" : "under")) wrong.push(`${got} instead of ${over ? "over" : "under"}, ${say.kind}: ${text}`);
    }
    assert.deepEqual(wrong, [], `${wrong.length} wrong\n${wrong.slice(0, 40).join("\n")}`);
  });

  test(`${lang}: talk around it never turns it round`, (t) => {
    const d = dice(SEED * 7 + LANGS.indexOf(lang)), says = of(lang, "say"), turned = [], unsure = [], per = {};
    for (let i = 0; i < MIXES; i++) {
      const say = says[i % says.length], over = d.next() < 0.5, want = over ? "over" : "under", numbers = numbersFor(lang, over, d), now = d.one(CLOCKS);
      /** @type {string[]} */ const sentences = say.parts.map((part) => fill(part, numbers));
      const sums = of(lang, "sum", say.kind), asks = of(lang, "ask", say.kind);
      if (sums.length && d.next() < 0.4) sentences.push(fill(d.one(sums).parts[0], numbers));
      if (d.next() < 0.35) { const ask = d.one(asks).parts[0]; if (d.next() < 0.7) sentences.push(ask); else sentences.unshift(ask); }
      for (let extra = d.whole(1, 3); extra > 0; extra--) sentences.splice(d.whole(0, sentences.length), 0, fill(d.one(of(lang, "talk", say.kind)).parts[0], smallTalk(lang, d)));
      const text = joined(lang, sentences, d), got = told(say.kind, text, now);
      (per[say.kind] ??= [0, 0])[1]++;
      if (got === "unsure") { per[say.kind][0]++; unsure.push(`${want} ${say.kind}: ${text}`); } else if (got !== want) turned.push(`${got} instead of ${want}, ${say.kind}: ${text}`);
    }
    const share = Math.round((unsure.length / MIXES) * 1000) / 10;
    t.diagnostic(`${lang}: ${MIXES} mixes, ${turned.filter((row) => row.startsWith("under")).length} over called not over, ${turned.filter((row) => row.startsWith("over")).length} not over called over, ${share}% unsure (${Object.entries(per).map(([kind, [n, all]]) => `${kind} ${Math.round((n / all) * 100)}%`).join(", ")})`);
    for (const row of unsure.slice(0, Number(process.env.TALK_SHOW || 0))) t.diagnostic(`unsure, ${row}`);
    assert.deepEqual(turned, [], `${turned.length} turned round\n${turned.slice(0, 40).join("\n")}`);
    assert.ok(share <= MOST_UNSURE[lang], `${share}% unsure, at most ${MOST_UNSURE[lang]}%`);
  });
}
