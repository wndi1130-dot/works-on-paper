// The most ordinary questions, in six languages and on both sheets, one a line in everyday.cases.txt. A rule that makes the
// reader more careful must not silence these: what a family asks every day gets its plain answer.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { readSheet } from "../../site/sheet/sheet.js";

const sheet = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: sheet("take_home_sheet"), s: sheet("storm_sheet") });
const now = new Date("2027-01-10T19:00:00");
const blocks = readFileSync(new URL("everyday.cases.txt", import.meta.url), "utf8").replace(/\r/g, "").split("\n\n").slice(1).map((block) => { const [head, ...lines] = block.trim().split("\n"); return { name: head.slice(2), lines }; });

for (const { name, lines } of blocks) {
  test(`${name}: every one of ${lines.length} keeps its answer`, () => {
    const wrong = lines.flatMap((line) => {
      const [, on, want, said] = /** @type {RegExpExecArray} */ (/^([ts]) (not|over|open) (.+)$/.exec(line)), { verdict } = answerLocally(said, sheets[on], { now });
      const got = !verdict || verdict.word === "unsure" ? "open" : verdict.over ? "over" : "not";
      return got === want ? [] : [`${got} instead of ${want}: ${said}`];
    });
    assert.deepEqual(wrong, []);
  });
}

test("each language has at least twenty that are not over, on both sheets", () => {
  for (const { name, lines } of blocks.slice(0, 6)) { assert.ok(lines.filter((line) => /^[ts] not /.test(line)).length >= 20, name); for (const on of ["t", "s"]) assert.ok(lines.some((line) => line.startsWith(`${on} not `)), `${name} ${on}`); }
});
