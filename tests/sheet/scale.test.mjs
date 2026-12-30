// A list of weights, each with its day, is judged as a whole: every two days of it against every line. scale.cases.txt holds the sentences.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLimit, checkSaid, limitAsked } from "../../site/sheet/check.js";
import { hear, plain } from "../../site/sheet/hear.js";
import { change, weighings } from "../../site/sheet/scale.js";

const now = new Date(2027, 0, 9, 19, 5), read = (/** @type {string} */ name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8")), sheet = read("take_home_sheet");
const list = (/** @type {string} */ text) => weighings(hear(text), plain(text).f, now)?.map((e) => [e.value, e.unit, e.day]) ?? null;

test("over, not over, or open, in six languages", () => {
  const wrong = [];
  for (const row of readFileSync(new URL("scale.cases.txt", import.meta.url), "utf8").split(/\r?\n/).filter((r) => r.trim() && !r.startsWith("#"))) {
    const [, want, text] = /** @type {RegExpExecArray} */ (/^(\w+) \| (.+)$/.exec(row)), what = limitAsked(sheet, text, now), r = what ? checkSaid(sheet, what, { said: text, now }) : null;
    const got = what !== "weight" ? "none" : !r?.ok || r.word === "unsure" ? "open" : r.passed ? "over" : "under";
    if (got !== want) wrong.push(`${got} instead of ${want}: ${text}`);
  }
  assert.deepEqual(wrong, []);
});

test("each number has its own day", () => {
  assert.deepEqual(list("172 this morning, 171 yesterday, 170 this time last week."), [[170, null, -7], [171, null, -1], [172, null, 0]]);
  assert.deepEqual(list("Yesterday: 171 lb. This morning: 172.5"), [[171, "lb", -1], [172.5, "lb", 0]]);
  assert.deepEqual(list("Sat 170, Sun 170.4, Mon 170.6, today 171, all in pounds"), [[170, "lb", -7], [170.4, "lb", -6], [170.6, "lb", -5], [171, "lb", 0]], "today is a Saturday, so the first one was a week ago");
  // No list: a number without a day, two numbers for one day, two people, two units.
  for (const text of ["172, 171, 170", "172 this morning, 171 this morning, 170 yesterday", "I was 172 yesterday, my wife was 120 today, 119 last week", "172 lb today, 78 kg yesterday, 77 kg last week", "I sat 2 hours in the sun"]) assert.equal(list(text), null, text);
});

test("a line is held against every two days of the list", () => {
  const up = (/** @type {number[]} */ ...values) => values.map((value, i) => ({ value, unit: "lb", day: i - values.length + 1, item: null })), day = { amount: 3, unit: "lb", dir: "up", span: { n: 1, unit: "day" } }, week = { amount: 5, unit: "lb", dir: "up", span: { n: 1, unit: "week" } };
  assert.deepEqual(change(up(170, 171, 172, 173, 174, 175), "lb", day), { met: "no", gain: 1, days: 1 });
  assert.deepEqual(change(up(170, 171, 172, 173, 174, 175), "lb", week), { met: "yes", gain: 5, days: 5 });
  assert.deepEqual(change(up(170, 173.5, 173.4), "lb", day), { met: "yes", gain: 3.5, days: 1 }, "still up by as much");
  assert.deepEqual(change(up(170, 173.5, 171), "lb", day), { met: "maybe", gain: 3.5, days: 1 }, "it came down again");
  // Nobody was on the scale for six days, and it is four pounds more: that may have come in one.
  assert.equal(change([{ value: 168, unit: "lb", day: -7, item: null }, { value: 172, unit: "lb", day: -1, item: null }, { value: 172, unit: "lb", day: 0, item: null }], "lb", day).met, "maybe");
  assert.deepEqual(change(up(172, 171, 169), "lb", { amount: 3, unit: "lb", dir: "down", span: { n: 1, unit: "week" } }), { met: "yes", gain: -3, days: 2 });
});

test("a helper that passes two of the numbers on gets the answer of the whole list, and one that makes a number up gets none", () => {
  const said = "172.5 this morning, 171 yesterday, 167 this time last week. All in lb.";
  for (const args of [{ was: 171, is: 172.5, unit: "lb", over: "yesterday" }, { was: 167, is: 172.5 }, { amounts: [{ amount: 1.5, unit: "lb" }] }, {}]) {
    const r = checkLimit(sheet, { what: "weight", ...args }, { said, now });
    assert.deepEqual([r.ok, r.ok && r.passed, r.ok && r.line, r.ok && r.given], [true, true, 10, { amount: 5.5, unit: "lb", days: 7 }], JSON.stringify(args));
  }
  assert.deepEqual([checkLimit(sheet, { what: "weight", was: 160, is: 172.5 }, { said, now }).ok, checkLimit(sheet, { what: "weight", amounts: [{ amount: 9, unit: "lb" }] }, { said, now }).ok], [false, false]);
});
