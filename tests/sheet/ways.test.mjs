// Ways of saying a number, one line each in ways.cases.txt. Where it cannot be certain it must not say "not over" ("~"). "?" is left open, and neither of the two.
// "||" stands between a question and the one that came after it. "@" is when it was asked, where that matters.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hearSheet } from "../../site/reader/local.js";
import { readSheet } from "../../site/sheet/sheet.js";

const sheet = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: sheet("take_home_sheet"), s: sheet("storm_sheet") });
const now = new Date("2027-01-10T15:00:00");

for (const block of readFileSync(new URL("ways.cases.txt", import.meta.url), "utf8").split("\n\n").slice(1)) {
  const [head, ...lines] = block.trim().split("\n");
  test(head.slice(2), () => {
    const wrong = lines.flatMap((line) => {
      const [, on, want, clock, said] = /** @type {RegExpExecArray} */ (/^(\w) (\S+) (?:@(\S+) )?(.*)$/.exec(line)), [first, second] = said.split(" || "), { verdict } = hearSheet(second ?? first, sheets[on], { now: clock ? new Date(clock) : now, before: second ? first : null }).answer;
      const got = !verdict || verdict.word === "unsure" ? "~" : verdict.over ? "over" : "not";
      return (want === "~" ? got !== "not" : got === (want === "?" ? "~" : want)) ? [] : [`${got} for: ${line}`];
    });
    assert.deepEqual(wrong, []);
  });
}
