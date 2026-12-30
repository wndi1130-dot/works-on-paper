// Weight that came over several days, on a sheet with a limit for one day and one for a week. Whether it came in one day,
// nobody can know: under the limit of a day it cannot have, from the limit of a week on it does not matter, between them it is open.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { checkLimit } from "../../site/sheet/check.js";
import { parseLine } from "../../site/sheet/lines.js";
import { readSheet } from "../../site/sheet/sheet.js";

const home = readSheet(JSON.parse(readFileSync(new URL("../../samples/take_home_sheet.network.json", import.meta.url), "utf8"))), now = new Date("2027-01-09T19:05:00"); // a Saturday
const sheetOf = (/** @type {string[]} */ ...texts) => /** @type {any} */ ({ ...home, lines: texts.map((text, i) => ({ ...parseLine(text), n: i + 1 })) });
const says = (/** @type {string} */ said, sheet = home) => answerLocally(said, sheet, { now });
const word = (/** @type {string} */ said, sheet = home) => { const v = says(said, sheet).verdict; return !v || v.word === "unsure" ? "open" : v.over ? "over" : "not"; };
/** @param {[string, string, string][]} rows */
const all = (rows, sheet = home) => assert.deepEqual(rows.flatMap(([want, said]) => { const got = word(said, sheet); return got === want ? [] : [`${got} instead of ${want}: ${said}`]; }), []);

/** So much in so many days, as people say it. @type {Record<string, (kg: string, lb: string) => string[]>} */
const SAID = {
  en: (kg, lb) => [`He gained ${lb} lb in 3 days`, `Mom gained ${kg} kg in 4 days`, `Dad gained ${lb} lb this week`, `She is up ${lb} pounds since Wednesday`],
  es: (kg, lb) => [`Subió ${lb} libras en 3 días`, `Mi mamá subió ${kg} kilos en 4 días`, `Mi papá subió ${lb} libras esta semana`],
  ko: (kg, lb) => [`3일 동안 ${kg}kg 늘었어요`, `아버지가 4일 만에 ${kg}킬로 늘었어요`, `이번 주에 ${lb}파운드 늘었어요`],
  zh: (kg, lb) => [`三天胖了${kg}公斤`, `爸爸4天重了${lb}磅`, `這個禮拜胖了${kg}公斤`],
  vi: (kg, lb) => [`3 ngày tăng ${kg} kg`, `Mẹ tăng ${lb} pound trong 4 ngày`, `Tuần này tăng ${kg} ký`],
  ru: (kg, lb) => [`За 3 дня прибавил ${kg} кг`, `Мама набрала ${kg} кг за 4 дня`, `За эту неделю прибавил ${lb} фунта`],
};
const comma = (/** @type {string} */ lang, /** @type {string} */ n) => (/^(?:es|vi|ru)$/.test(lang) ? n.replace(".", ",") : n);
for (const [lang, say] of Object.entries(SAID)) test(`over several days, ${lang}: under the limit of a day, between the two, and from the limit of a week on`, () => {
  const at = (/** @type {string} */ want, /** @type {string} */ kg, /** @type {string} */ lb) => all(say(comma(lang, kg), comma(lang, lb)).map((said) => [want, said]));
  at("not", "1", "2"); at("not", "1.3", "2.8"); // 2.87 lb
  at("open", "1.4", "3"); at("open", "2.2", "4.8"); // 3.09 lb, 4.85 lb
  at("over", "2.3", "5"); at("over", "3", "6"); // 5.07 lb
});

test("both lines are shown in the open case, and the one about a day leads", () => {
  for (const said of ["He gained 4 lb in 3 days", "3일 동안 1.8kg 늘었어요", "Tuesday 150 lb, Friday 154 lb"]) {
    const { verdict, lines } = says(said);
    assert.deepEqual([verdict?.over, verdict?.word, verdict?.line, verdict?.why, verdict?.unsure], [false, "unsure", 9, "span", [9]], said);
    assert.deepEqual(lines.slice(0, 2), [9, 10], said);
    assert.ok(lines.includes(13) || verdict?.call !== null, `${said}: who to call`);
  }
});

test("a helper that passes the same number on gets the same answer", () => {
  const r = checkLimit(home, { what: "weight", amounts: [{ amount: 4, unit: "lb" }], over: "3 days" }, { said: "gained 4 lb in 3 days", now });
  assert.deepEqual(r.ok && [r.passed, r.word, r.line, r.unsure, r.also], [false, "unsure", 9, [9], [10]]);
});

test("the two numbers are the sheet's own", () => {
  const other = sheetOf("Weight up 2 lb or more in 1 day: call Ward 5 West.", "Weight up 6 lb or more in 1 week: call Ward 5 West.");
  all([["not", "He gained 1.9 lb in 3 days"], ["open", "He gained 2 lb in 3 days"], ["open", "He gained 5.9 lb in 3 days"], ["over", "He gained 6 lb in 3 days"]], other);
});

test("with one of the two limits alone, it is as it was", () => {
  const week = sheetOf("Weight up 5 lb or more in 1 week: call Ward 5 West."), day = sheetOf("Weight up 3 lb or more in 1 day: call Ward 5 West.");
  all([["not", "He gained 4 lb in 3 days"], ["over", "He gained 5 lb in 3 days"]], week);
  all([["not", "He gained 2 lb in 3 days"], ["open", "He gained 4 lb in 3 days"], ["over", "He gained 3 lb since yesterday"]], day);
});

test("weights day by day tell what came in each day", () => {
  all([
    ["not", "Wednesday 150, Thursday 152, Friday 154 lb"], ["not", "miércoles 150, jueves 152, viernes 154 libras"], ["not", "수요일 68kg, 목요일 69kg, 금요일 70kg"], ["not", "星期三 68公斤，星期四 69公斤，星期五 70公斤"], ["not", "Thứ tư 68 kg, thứ năm 69 kg, thứ sáu 70 kg"], ["not", "Среда 68 кг, четверг 69 кг, пятница 70 кг"],
    // A day is missing between them, and all of it may have come on that one.
    ["open", "Tuesday 150, Friday 154 lb"], ["open", "martes 150, viernes 154 libras"], ["open", "화요일 68kg, 금요일 70kg"], ["open", "星期二 68公斤，星期五 70公斤"], ["open", "Thứ ba 68 kg, thứ sáu 70 kg"], ["open", "Вторник 68 кг, пятница 70 кг"],
    // Without a unit a number above 100 is pounds, and 1.6 of them are no 1.6 kilos.
    ["not", "I weighed 182.4 on Monday and 184 this morning"], ["open", "I weighed 180 on Monday and 184 this morning"],
    ["over", "Thursday 150, Friday 154 lb"], ["over", "Monday 150, Wednesday 152, Friday 155 lb"],
  ]);
});

test("what came since yesterday, and what is left of the week for one of the other days", () => {
  all([["not", "He gained 4 lb this week, 2 lb since yesterday"], ["open", "He gained 4.5 lb this week, 1 lb since yesterday"], ["over", "He gained 4 lb this week, 3 lb since yesterday"]]);
});

test("a day and a half, and more than a week, are more than one day as well", () => {
  all([["open", "He gained 4 lb in 36 hours"], ["open", "He gained 4 lb in 2 weeks"], ["not", "He gained 2 lb in 2 weeks"], ["over", "He gained 4 lb since yesterday"]]);
});
