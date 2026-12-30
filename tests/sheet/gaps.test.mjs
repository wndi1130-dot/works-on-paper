// A small number is not always good news. "A liter, and then I lost count." "Two hours without power, and the fridge stood open."
// gaps.cases.txt holds one sentence in a line. "~" may be anything but "not over", "?" is left open and neither of the two. The words that leave an answer open are said back, as they were typed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hearSheet } from "../../site/reader/local.js";
import { wordsAt } from "../../site/sheet/gaps.js";
import { readSheet } from "../../site/sheet/sheet.js";

const sheet = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: sheet("take_home_sheet"), s: sheet("storm_sheet") });
const now = new Date("2027-01-10T15:00:00"), verdictOf = (/** @type {string} */ on, /** @type {string} */ said) => hearSheet(said, sheets[on], { now }).answer.verdict;

for (const block of readFileSync(new URL("gaps.cases.txt", import.meta.url), "utf8").split("\n\n").slice(1)) {
  const [head, ...lines] = block.trim().split("\n");
  test(head.slice(2), () => {
    const wrong = lines.flatMap((line) => {
      const [, on, want, said] = /** @type {RegExpExecArray} */ (/^(\w) (\S+) (.*)$/.exec(line)), verdict = verdictOf(on, said);
      if (verdict?.because) assert.ok(said.includes(verdict.because) && verdict.because.length < said.length, `not typed: ${verdict.because}`);
      const got = !verdict || verdict.word === "unsure" ? "~" : verdict.over ? "over" : "not";
      return (want === "~" ? got !== "not" : got === (want === "?" ? "~" : want)) ? [] : [`${got} for: ${line}`];
    });
    assert.deepEqual(wrong, []);
  });
}

test("the words that leave it open are said back, one thought and no more", () => {
  for (const [on, said, because] of /** @type {[string, string, string | undefined][]} */ ([
    ["t", "I had about a liter, but I lost track after lunch.", "I lost track after lunch"],
    ["t", "Got a burger at 860 mg, the fries were not part of that at all.", "the fries were not part of that at all"],
    ["t", "의사가 하루 1.5리터까지 마셔도 된대요. 저 괜찮아요?", "의사가 하루 1.5리터까지 마셔도 된대요"],
    ["t", "아침에 1리터 마셨고 그 뒤로는 몇 잔 마셨는지 모르겠어요.", "그 뒤로는 몇 잔 마셨는지 모르겠어요"],
    ["t", "I gained 1 pound since yesterday but my scale is broken.", "my scale is broken"],
    ["s", "정전이 2시간이었는데 냉장고 문이 열려 있었어요.", "냉장고 문이 열려 있었어요"],
    ["s", "Se fue la luz 2 horas y la puerta del refri se quedó abierta.", "la puerta del refri se quedó abierta"],
    ["s", "發電機離8公尺，不過放在車庫裡。", "不過放在車庫裡"],
    ["s", "Máy phát điện cách 8 mét nhưng để trong nhà xe.", "để trong nhà xe"],
    ["s", "Генератор в 8 метрах, но в гараже.", "в гараже"],
    // A number that is near the line has no words to blame.
    ["t", "I had 2 liters today, more or less.", undefined],
  ])) { const verdict = verdictOf(on, said); assert.deepEqual([verdict?.word, verdict?.because], ["unsure", because], said); }
  // What is over stays over, whatever else is said.
  assert.equal(verdictOf("t", "I had 3 liters and then I lost count.")?.over, true);
  assert.equal(verdictOf("s", "The generator is 10 feet away, in the garage.")?.over, true);
  const long = `${"very ".repeat(40)}long`; assert.ok(wordsAt(long, 100, 104).length <= 58);
});
