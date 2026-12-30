// 3,500 names of food and drink, and 2,000 small words around a number, in six languages. names.cases.txt holds them.
// None of them may change the number: not double it, not halve it, not lose it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hearSheet } from "../../site/reader/local.js";
import { readSheet } from "../../site/sheet/sheet.js";

const read = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: read("take_home_sheet"), s: read("storm_sheet") }), now = new Date("2027-01-09T19:05:00");
const [names, small] = readFileSync(new URL("names.cases.txt", import.meta.url), "utf8").split(/\r?\n\r?\n/).map((part) => part.split(/\r?\n/).filter((row) => row && !row.startsWith("#")));
/** Each name in one of these. The last one of the drinks has 700 ml of water beside it. @type {Record<string, Record<string, string[]>>} */
const SAY = {
  en: { drink: ["I drank 190 ml of {x}", "I had {x}, 190 ml", "700 ml of water and 190 ml of {x} today"], food: ["{x}, 900 mg of sodium", "I ate {x} today, it says 900 mg of sodium"] },
  ko: { drink: ["{x} 190ml 마셨어요", "오늘 {x} 190ml 마셨어요", "물 700ml랑 {x} 190ml 마셨어요"], food: ["{x} 나트륨 900mg이에요", "오늘 {x} 먹었는데 나트륨 900mg이래요"] },
  es: { drink: ["Tomé 190 ml de {x}", "Hoy tomé {x}, 190 ml", "Hoy tomé 700 ml de agua y 190 ml de {x}"], food: ["{x}, 900 mg de sodio", "Hoy comí {x}, dice 900 mg de sodio"] },
  zh: { drink: ["我喝了{x}190毫升", "今天{x}喝了190毫升", "今天喝了700毫升的水和190毫升的{x}"], food: ["{x}的鈉是900毫克", "今天吃了{x}，鈉900毫克"] },
  vi: { drink: ["Tôi uống 190 ml {x}", "Hôm nay uống {x} 190 ml", "Hôm nay uống 700 ml nước và 190 ml {x}"], food: ["{x} có 900 mg natri", "Hôm nay ăn {x}, 900 mg natri"] },
  ru: { drink: ["Выпил 190 мл {x}", "Сегодня пил {x}, 190 мл", "Сегодня выпил 700 мл воды и 190 мл {x}"], food: ["{x}, натрия 900 мг", "Сегодня ел {x}, там 900 мг натрия"] },
};
/** The number in the answer, in milliliters where it is liters, or what else came out. @param {string} text @param {any} sheet */
const told = (text, sheet) => { const v = hearSheet(text, sheet, { now }).answer.verdict; return v?.word === "under" || v?.word === "notShort" ? Math.abs(v.given.unit === "L" ? v.given.amount * 1000 : v.given.amount) : v?.word ?? "nothing"; };

/** How many of a hundred names may leave the answer open, since every word has to be known (calm.js). It was 0 in all of them. Bring it down, never up. @type {Record<string, number>} */
const MOST_OPEN = { en: 47, ko: 46, es: 41, zh: 55, vi: 32, ru: 46 }, MOST_OPEN_SMALL = 8;
/** @param {any} t @param {string[]} open @param {number} all @param {number} most */
const few = (t, open, all, most) => { const share = Math.round((open.length / all) * 1000) / 10; t.diagnostic(`${open.length} of ${all} left open, ${share}%`); for (const row of open.slice(0, Number(process.env.NAMES_SHOW || 0))) t.diagnostic(`open: ${row}`); assert.ok(share <= most, `${share}% left open, at most ${most}%`); };

for (const lang of Object.keys(SAY)) test(`${lang}: no name of a food or a drink changes the number beside it`, (t) => {
  const wrong = [], open = []; let asked = 0;
  for (const row of names.filter((r) => r.startsWith(`${lang} `))) {
    const [, what, all] = /** @type {RegExpExecArray} */ (/^\w\w (\w+): (.+)$/.exec(row)), ways = SAY[lang][what];
    for (const [i, x] of all.split("; ").entries()) { const way = ways[i % ways.length], text = way.replace("{x}", x), want = what === "food" ? 900 : /700/.test(way) ? 890 : 190, got = told(text, sheets.t); asked++; if (got === "unsure") open.push(text); else if (got !== want) wrong.push(`${got} instead of ${want}: ${text}`); }
  }
  assert.deepEqual(wrong, [], wrong.join("\n"));
  few(t, open, asked, MOST_OPEN[lang]);
});

test("no small word around a number changes it", (t) => {
  const wrong = [], open = []; let asked = 0;
  for (const row of small) {
    const [, sheet, want, text, words] = /** @type {RegExpExecArray} */ (/^\w\w ([ts]) ([\d.]+) (.+?) \| (.+)$/.exec(row));
    for (const w of words.split("; ")) { const said = text.replace("{w}", w).trim(), got = told(said, sheets[sheet]); asked++; if (got === "unsure") open.push(said); else if (got !== +want) wrong.push(`${got} instead of ${want}: ${said}`); }
  }
  assert.deepEqual(wrong, [], wrong.join("\n"));
  few(t, open, asked, MOST_OPEN_SMALL);
});
