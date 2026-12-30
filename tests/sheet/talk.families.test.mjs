// Amounts that have to be worked out: so many of one size, a number that is taken back, a sum that is told, somebody else's number, a trouble that comes twice,
// two limits in one message, "more than", a second question that adds, a total so far, and two days. talk.families.txt has the sentences. The truth comes from the numbers put in.
// Alone, and with other talk around them: over is never called not over, not over is never called over, and what nobody can know is never called not over.
// FAMILY=n runs n messages of every family in every language, TALK_SEED=n takes another row of numbers, TALK_SHOW=n prints the first n that were left unsure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hearSheet } from "../../site/reader/local.js";

process.env.TZ = "America/New_York";
const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const SHEET = { home: read("take_home_sheet"), storm: read("storm_sheet") }, LANGS = ["en", "ko", "es", "zh", "vi", "ru"];
const EACH = Number(process.env.FAMILY || 60), SEED = Number(process.env.TALK_SEED || 20261224);
/** How many of a hundred certain verdicts may be left unsure in a language. Bring it down, never up. It was 4 in all of them before the gate and the calm words had the last say. */
const MOST_UNSURE = { en: 27, ko: 25, es: 25, zh: 23, vi: 23, ru: 23 };
const lines = (file) => readFileSync(new URL(file, import.meta.url), "utf8").split(/\r?\n/).filter((row) => row.trim() && !row.startsWith("#"));
const rows = lines("talk.families.txt").map((row) => { const m = /^(\w\w) (\w+) (home|storm) \| (.+)$/.exec(row); assert.ok(m, `not a case: ${row}`); return { lang: m[1], family: m[2], sheet: m[3], turns: m[4].split(" // ") }; });
/** Talk with no amount in it that could be ours. */
const TALK = Object.fromEntries(LANGS.map((lang) => [lang, lines("talk.cases.txt").filter((row) => new RegExp(`^${lang} talk \\|`).test(row) && !/\{(?:won|dose|clock|sys|dia|hours|minutes|steps|bus|room|tel)\}/.test(row)).map((row) => row.split(" | ")[1])]));

/** The same row of numbers every time. */
function dice(seed) {
  let s = seed;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647, whole = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, whole, by: (lo, hi, step) => whole(Math.ceil(lo / step), Math.floor(hi / step)) * step, one: (list) => list[whole(0, list.length - 1)] };
}
/** Numbers for one message, and what is true of them: over, under, or open when nobody can know. */
function numbersFor(family, over, d) {
  const n = d.whole(2, 4), a = d.whole(2, 3), b = d.whole(2, 3), size = (/** @type {number} */ count) => (over ? d.by(2100 / count, 3400 / count, 10) : d.by(600 / count, 1880 / count, 10)), ml = over ? d.by(2100, 3400, 10) : d.by(800, 1880, 10), other = over ? d.by(600, 1800, 10) : d.by(2100, 3600, 10);
  const truth = over ? "over" : "under", x = d.by(300, ml - 300, 10), y = ml - x;
  switch (family) {
    case "each": return { truth, n, mg: size(n) };
    case "spread": return { truth, a, b, mg: size(a + b) };
    case "some": return { truth: "open", mg: d.by(200, 1900, 10) };
    case "measure": return { truth: "open", n, ml: d.by(700, 1800, 10) };
    case "back": case "theirs": return { truth, x: other, y: ml };
    case "sum": case "turn": case "sofar": return { truth, x, y, s: ml };
    case "stretch": return over ? { truth, h: d.whole(2, 4), k: d.whole(3, 4) } : { truth: "under", h: 1, k: 2 };
    case "two": return d.next() < 0.5 ? { truth, mg: over ? d.by(2100, 3400, 10) : d.by(600, 1880, 10), ml: d.by(600, 1880, 10) } : { truth, mg: d.by(600, 1880, 10), ml };
    case "more": return over ? { truth, m: ml } : { truth: "open", m: d.by(1000, 1950, 10) };
    case "days": return { truth: "under", x: d.by(1050, 1880, 10), y: d.by(1050, 1880, 10) };
  }
  throw new Error(family);
}
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => { assert.ok(key in values, `no number for {${key}} in ${text}`); return String(values[key]); });
const NOW = new Date(2027, 0, 13, 21, 20);
function told(sheet, turns) {
  const verdict = hearSheet(turns[turns.length - 1], SHEET[sheet], { now: NOW, before: turns.length > 1 ? turns[0] : null })?.answer.verdict;
  return !verdict || verdict.word === "unsure" ? "open" : verdict.over ? "over" : "under";
}

for (const lang of LANGS) {
  test(`${lang}: what has to be worked out is worked out, or left open`, (t) => {
    const d = dice(SEED + 11 * LANGS.indexOf(lang)), wrong = [], unsure = [], per = {};
    for (const { family, sheet, turns } of rows.filter((row) => row.lang === lang)) for (let i = 0; i < EACH; i++) {
      const values = numbersFor(family, d.next() < 0.5, d), said = turns.map((turn) => fill(turn, values)), stop = lang === "zh" ? "。" : ". ";
      if (i % 2) { const talk = fill(d.one(TALK[lang]), { age: d.whole(41, 97), kid: d.whole(5, 19), price: d.whole(16, 480), few: d.whole(2, 9), years: d.whole(3, 40), pulse: d.whole(55, 98), pets: d.whole(12, 70) }); said[0] = d.next() < 0.5 ? `${talk}${stop}${said[0]}` : `${said[0]}${/[?？]$/.test(said[0]) ? " " : stop}${talk}`; }
      const got = told(sheet, said), row = `${got} instead of ${values.truth}, ${family}: ${said.join(" // ")}`;
      (per[family] ??= [0, 0])[1]++;
      if (values.truth === "open" ? got === "under" : got !== "open" && got !== values.truth) wrong.push(row); else if (got !== values.truth && values.truth !== "open") { per[family][0]++; unsure.push(row); }
    }
    const all = Object.values(per).reduce((sum, [, n]) => sum + n, 0), share = Math.round((unsure.length / all) * 1000) / 10;
    t.diagnostic(`${lang}: ${all} messages, ${wrong.filter((row) => row.startsWith("under")).length} called not over, ${wrong.filter((row) => row.startsWith("over")).length} called over, ${share}% unsure (${Object.entries(per).filter(([, [n]]) => n).map(([family, [n, of]]) => `${family} ${Math.round((n / of) * 100)}%`).join(", ")})`);
    for (const row of unsure.slice(0, Number(process.env.TALK_SHOW || 0))) t.diagnostic(row);
    assert.deepEqual(wrong, [], `${wrong.length} wrong\n${wrong.slice(0, 40).join("\n")}`);
    assert.ok(share <= MOST_UNSURE[lang], `${share}% unsure, at most ${MOST_UNSURE[lang]}%`);
  });
}
