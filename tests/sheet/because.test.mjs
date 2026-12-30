// Why there is no clear answer, in the person's own words: because.cases.txt has the sentences, and the piece of each that is quoted back.
// The piece has to be theirs to the letter, short, and it must never say the opposite of what they typed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { quote, standsAt } from "../../site/reader/pointer.js";
import { checkSaid } from "../../site/sheet/check.js";
import { pieceAround } from "../../site/sheet/gaps.js";
import { original, whence } from "../../site/sheet/hear.js";
import { home, storm } from "./gate-cases.mjs";

const now = new Date("2027-01-09T19:05:00"), text = (/** @type {string} */ name) => readFileSync(new URL(name, import.meta.url), "utf8").replace(/\r/g, "");
const cases = text("because.cases.txt").split("\n").flatMap((line) => { const m = /^([ts]) (calm|gate|kept|any) (.+?)(?: => (.+))?$/.exec(line); return m ? [{ sheet: m[1] === "t" ? home : storm, kind: m[2], said: m[3].split(" || "), want: m[4] }] : []; });
const answered = (/** @type {{ sheet: any, said: string[] }} */ { sheet, said }) => answerLocally(/** @type {string} */ (said.at(-1)), sheet, { now, before: said.length > 1 ? said[0] : null })?.verdict;
const lang = (/** @type {string} */ s) => (/[가-힣]/.test(s) ? "ko" : /[一-龥]/.test(s) ? "zh" : /[а-я]/i.test(s) ? "ru" : /[ăđơưạ-ỹ]|\btrà\b/i.test(s) ? "vi" : /[ñ¿¡áéíóú]|\b(?:litros|libras|sodio|hoy|luz)\b/i.test(s) ? "es" : "en");

test("every language has five sentences or more, of calm words and of the gate", () => {
  for (const kind of ["calm", "gate"]) for (const l of ["en", "ko", "es", "zh", "vi", "ru"]) assert.ok(cases.filter((c) => c.kind === kind && lang(c.said[0]) === l).length >= 5, `${kind} ${l}`);
});

for (const kind of ["calm", "gate", "kept"]) test(`the words that leave it open are quoted: ${kind}`, () => {
  const wrong = cases.filter((c) => c.kind === kind).flatMap(({ sheet, said, want }) => {
    const v = answered({ sheet, said }), typed = said[0], because = v?.because ?? "";
    assert.equal(v?.word, "unsure", typed);
    // Exactly as it was typed: capitals, accents, two blanks, digits of full width.
    assert.ok(because && typed.includes(because) && because !== typed, `${typed}: ${because}`);
    assert.ok([...because].length <= 40, `too long: ${because}`);
    return because === want ? [] : [`${because} instead of ${want}: ${typed}`];
  });
  assert.deepEqual(wrong, []);
});

test("what the reader finds in the message is what the sheet's own count has quoted", () => {
  for (const { sheet, said, kind } of cases) if (kind !== "any") {
    const v = answered({ sheet, said }), own = checkSaid(sheet, /** @type {any} */ (v).what, { said, now });
    assert.equal(own.ok && own.because, v?.because, said[0]);
    assert.equal(quote(/** @type {string} */ (v?.because), said), v?.because, said[0]);
  }
});

test("the marker lands on the piece, also when the same word stands there twice", () => {
  for (const { sheet, said, kind } of cases) if (kind !== "any") {
    const [typed] = said, because = /** @type {string} */ (answered({ sheet, said })?.because), at = typed.indexOf(because), back = /** @type {{ from: number[], to: number[] }} */ (whence(typed)), { raw } = original(typed);
    const from = back.from.findIndex((i) => i >= at), end = back.to.findLastIndex((i) => i <= at + because.length) + 1;
    const place = standsAt({ raw, at: from, end }, typed);
    assert.equal(place && typed.slice(...place), because, typed);
    assert.equal(place?.[0], at, typed);
  }
  for (const [typed, word] of [
    ["The SAME soup at noon, 900 mg, and the same soup at six", "same soup"], ["Café con leche 200 ml, café otra vez", "café"], ["점심에 국 ９００ｍｇ, 저녁에 국 ９００ｍｇ", "국 900mg"],
    ["又喝了湯，晚上又喝了湯", "又喝了湯"], ["Tối uống trà, tối uống trà nữa", "tối uống trà"], ["Ещё чай, потом ещё чай", "ещё чай"],
  ]) {
    const { raw } = original(typed), first = raw.indexOf(word), second = raw.indexOf(word, first + 1), back = /** @type {{ from: number[], to: number[] }} */ (whence(typed));
    assert.ok(first >= 0 && second > first, typed);
    for (const at of [first, second]) assert.deepEqual(standsAt({ raw, at, end: at + word.length }, typed), [back.from[at], back.to[at + word.length - 1]], typed);
  }
  // Of two that read alike, the one that is written alike.
  assert.equal(quote("the same", ["The Same at noon, the same at six"]), "the same");
});

test("the way back from the tidied text to the typed one", () => {
  for (const typed of ["I had 1½ liters,  and\n½ liter more", "ＡＢＣ １,２００ ｍｇ", "Cafe\u0301 con leche", "\u1112\u1161\u11ab 잔 더", "“Same” it’s 5 ㎏", "  two  blanks "]) {
    const { raw } = original(typed), back = whence(typed);
    assert.ok(back, typed);
    assert.equal(back.from.length, raw.length, typed);
    for (let i = 0; i < raw.length; i++) assert.ok(typed.slice(back.from[i], back.to[i]).length > 0 && (i === 0 || back.from[i] >= back.from[i - 1]), typed);
  }
});

test("a piece is cut between words, and nothing hangs in the air", () => {
  const cut = (/** @type {string} */ typed, /** @type {string} */ word) => { const at = typed.indexOf(word), p = pieceAround(typed, at, at + word.length); return p && typed.slice(...p); };
  assert.equal(cut("I had 1.5 liters at 7:30 p.m. again, she says", "again"), "I had 1.5 liters at 7:30 p.m. again");
  assert.equal(cut("one liter, and then another big glass of the orange juice that my sister brought", "another"), "another big glass of the orange juice");
  assert.equal(cut("generator at 8 meters, no, 4", "no"), "no, 4");
  assert.equal(cut("again", "again"), null, "all of the message is no quotation");
  for (const { said, sheet, kind } of cases) if (kind !== "any") {
    const [typed] = said, because = /** @type {string} */ (answered({ said, sheet })?.because), at = typed.indexOf(because), before = typed[at - 1] ?? " ", after = typed[at + because.length] ?? " ";
    if (!/[一-龥]/.test(because)) assert.ok(!/[\p{L}\p{N}]/u.test(before) && !/[\p{L}\p{N}]/u.test(after), `half a word: ${because}`);
    assert.doesNotMatch(because, /^\s|\s$| (?:and|the|of|to|y|de|la|и|в|на|và|của)$/iu);
  }
});

test("whenever words are quoted, they were typed", () => {
  const everyday = text("everyday.cases.txt").split("\n").flatMap((line) => { const m = /^([ts]) (?:not|over|open|\S+) (?:@\S+ )?(.+)$/.exec(line); return m ? [{ sheet: m[1] === "t" ? home : storm, kind: "any", said: m[2].split(" || "), want: undefined }] : []; });
  assert.ok(everyday.length > 100, `${everyday.length} everyday sentences`);
  let quoted = 0;
  for (const { sheet, said } of [...cases, ...everyday]) {
    const because = answered({ sheet, said })?.because;
    if (because === undefined) continue;
    quoted++;
    assert.ok(because && said.some((one) => one.includes(because)) && [...because].length <= 60, `${said.join(" || ")}: ${because}`);
  }
  assert.ok(quoted > 100, `${quoted} of them quote something`);
});

test("words of the message before are quoted too", () => {
  for (const [first, then, want] of [["I had 900 mg, SAME at lunch", "sodium today", "SAME at lunch"], ["Mom drank it Again at night, is that ok?", "she had 1.2 liters today", "Again at night"], ["Dad drank the SAME as mom today", "1.2 liters", "the SAME as mom today"]]) {
    const v = answered({ sheet: home, said: [first, then] });
    assert.deepEqual([v?.word, v?.because], ["unsure", want], first);
  }
});

test("of two meals in a row, both are quoted", () => {
  for (const [typed, want] of [
    ["아침에 700ml 마셨고 점심 저녁도 똑같이 마셨어", "점심 저녁도 똑같이 마셨어"], ["아침에 나트륨 700mg 먹었고 점심이랑 저녁도 똑같이 먹었어", "점심이랑 저녁도 똑같이 먹었어"],
    ["900 mg at breakfast and lunch and dinner were the same", "lunch and dinner were the same"], ["900 мг за завтраком, а в обед и вечером то же самое", "в обед и вечером то же самое"],
    ["早上700毫升中午和晚上也喝一樣的", "中午和晚上也喝一樣的"], ["900 mg en el desayuno, almuerzo y cena igual", "almuerzo y cena igual"], ["900 mg en el desayuno y el almuerzo y la cena igual", "el almuerzo y la cena igual"], ["sáng 900 mg, trưa tối y vậy", "trưa tối y vậy"],
  ]) { const v = answered({ sheet: home, said: [typed] }); assert.deepEqual([v?.word, v?.because], ["unsure", want], typed); }
});
