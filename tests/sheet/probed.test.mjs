// Two more finders wrote 480 sentences that nobody had seen, and none of them got a wrong "not over". Then they looked for
// weak places on purpose, and found these. probed.cases.txt has them, with their neighbours in the other languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { home, storm } from "./gate-cases.mjs";

// Limits that no sample sheet has: the ones that are passed on the way down, and pills.
const call = { do: "call", who: "Ward 5 West" }, below = (/** @type {number} */ n, /** @type {string} */ what, /** @type {number} */ amount, /** @type {string} */ unit, /** @type {string} */ name) => ({ n, type: "limit", group: "call-if", what, dir: "at-most", amount, unit, span: null, then: call, text: `${name} ${amount} or lower: call Ward 5 West.` });
const care = /** @type {typeof home} */ (/** @type {unknown} */ ({ ...home, lines: [
  { n: 1, type: "cap", group: "medicines", what: "acetaminophen", amount: 3000, unit: "mg", per: "day", text: "Acetaminophen (Tylenol): no more than 3,000 mg a day." },
  below(2, "oxygen", 92, "%", "Oxygen"), below(3, "blood-sugar", 70, "mg/dL", "Blood sugar"), below(4, "pulse", 50, "bpm", "Pulse"),
] }));

// Then a review read the code and named sentences. The ones that were right about it are in reviewed.cases.txt.
const blocks = ["probed.cases.txt", "reviewed.cases.txt"].flatMap((file) => readFileSync(new URL(file, import.meta.url), "utf8").replace(/\r/g, "").trim().split("\n\n").slice(1).map((b) => b.split("\n")));
for (const [name, ...lines] of blocks) test(name, () => {
  const wrong = lines.flatMap((line) => {
    const [, on, want, all, clock = "19:05"] = /** @type {RegExpExecArray} */ (/^([tsc]) (not|over|open) (.+?)(?: @(\d\d:\d\d))?$/.exec(line)), turns = all.split(" || "), said = turns.pop() ?? "";
    const v = answerLocally(said, { t: home, s: storm, c: care }[on] ?? home, { now: new Date(`2027-01-09T${clock}:00`), before: turns[0] ?? null }).verdict, got = !v || v.word === "unsure" ? "open" : v.over ? "over" : "not";
    // What is over may be left open too. Only "not over" would be wrong there.
    return got === want || (want === "over" && got === "open") ? [] : [`${got} instead of ${want}: ${line.slice(2)}`];
  });
  assert.deepEqual(wrong, []);
});

test("a long row of the same two words is read in no time", () => {
  for (const [said, row] of [["1 L of water, khong ", "bia ruou "], ["uống 1 lít nước, không ", "bia rượu "], ["I had 1 liter, no ", "beer wine "], ["tomé 1 litro, no ", "cerveza vino "], ["выпил 1 литр, не ", "пиво вино "], ["물 1리터, ", "맥주 소주 "], ["喝了1公升,沒喝", "啤酒紅酒"], ["2000 ml 반 병 ", "마셨"]]) {
    answerLocally(said + row, home, {}); // the patterns are made when they are first used
    const at = performance.now(); answerLocally(said + row.repeat(60) + "x", home, {}); const ms = performance.now() - at;
    assert.ok(ms < 1500, `${row}: ${Math.round(ms)} ms`);
  }
});

test("where code itself sees what is wrong, no model is asked about the words", () => {
  for (const said of ["禮拜一多0.6公斤 禮拜二0.5 禮拜三0.7 禮拜四0.6 每天都一點點而已", "Monday up 0.6 kg, Tuesday 0.5, Wednesday 0.7, Thursday 0.6, zorbly", "I had 900 mg at breakfast and dinner, zorbly", "I had 900 mg today and some soup, zorbly"]) {
    const v = answerLocally(said, home, { now: new Date("2027-01-09T19:05:00") }).verdict;
    assert.deepEqual([v?.word, v?.held], ["unsure", undefined], said);
  }
  assert.ok(answerLocally("I had 900 mg today, zorbly", home, { now: new Date("2027-01-09T19:05:00") }).verdict?.held);
});
