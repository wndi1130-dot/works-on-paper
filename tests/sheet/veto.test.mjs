// The helper's own count may only disagree. It never makes an answer, it only leaves one open.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLimit } from "../../site/sheet/check.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const home = read("take_home_sheet"), storm = read("storm_sheet"), now = new Date(2027, 0, 9, 19, 5);
const amounts = (...all) => all.map(([amount, unit]) => ({ amount, unit }));
const ask = (sheet, what, said, args, comes_to) => checkLimit(sheet, { what, ...args, ...(comes_to && { comes_to }) }, { said, now });
const of = (amount, unit) => ({ amount, unit });

const OVER = ["drinks", "I drank 1.5 liters and then 900 ml.", { amounts: amounts([1.5, "L"], [900, "mL"]) }];
const UNDER = ["sodium", "I had 900 mg of sodium for lunch and 500 mg for dinner.", { amounts: amounts([900, "mg"], [500, "mg"]) }];

test("a count on the other side leaves the answer open, both ways", () => {
  assert.equal(ask(home, ...OVER).word, "over");
  assert.equal(ask(home, ...UNDER).word, "under");
  for (const [row, own] of [[OVER, of(1.5, "L")], [OVER, of(1500, "milliliters")], [UNDER, of(2800, "mg")], [UNDER, of(2.8, "g")]]) {
    const r = ask(home, ...row, own);
    assert.deepEqual([r.ok, r.word, r.passed, r.why, r.disputed, r.then, r.unsure.includes(r.line)], [true, "unsure", false, "number", true, null, true], JSON.stringify(own));
  }
});

test("a count on the same side changes nothing", () => {
  for (const [row, own] of [[OVER, of(2.4, "L")], [OVER, of(9, "liters")], [UNDER, of(1400, "mg")], [UNDER, of(100, "mg")]]) assert.deepEqual(ask(home, ...row, own), ask(home, ...row));
});

test("the limit said back, the same number in another unit, nothing and nonsense are no count", () => {
  for (const own of [of(2, "L"), of(2000, "mL"), of(2.4, "cups"), of(0, "L"), of(-1, "L"), of("much", "L"), of(NaN, "L"), of(1.5, "bananas"), of(1.5), {}, null, "1.5 L", 7]) assert.equal(ask(home, ...OVER, own).word, "over", JSON.stringify(own));
  // 32 C is 90 F, whatever unit the helper puts behind it. And 20 feet are the sheet's own.
  assert.equal(ask(storm, "insulin-temp", "My insulin is in the car at 32 C", { amounts: amounts([32, "C"]) }, of(32, "F")).word, "over");
  assert.equal(ask(storm, "generator-distance", "The generator is 15 feet from the window", { amounts: amounts([15, "feet"]) }, of(20, "feet")).word, "short");
});

test("not over: the same number in another unit is another count, and reaching the limit is passing it", () => {
  const gained = ["weight", "I gained 2 since yesterday, in pounds", { amounts: amounts([2, "lb"]), over: "since yesterday" }];
  const plain = ask(home, "weight", "I gained 2 pounds since yesterday", gained[2]);
  assert.equal(plain.word, "under");
  assert.equal(ask(home, "weight", "I gained 2 pounds since yesterday", gained[2], of(2, "kg")).word, "unsure");
  assert.equal(ask(home, "weight", "I gained 2 pounds since yesterday", gained[2], of(3, "lb")).word, "unsure");
  assert.equal(ask(home, "weight", "I gained 2 pounds since yesterday", gained[2], of(0.9, "kg")).word, "under");
  assert.equal(ask(home, ...UNDER, of(1400, "g")).word, "under", "a slip of the pen");
  assert.equal(checkLimit(home, { what: "sodium", amounts: [{ amount: 3, unit: "mg" }], comes_to: of(3, "g") }, { said: "I had 3 mg of sodium today" }).word, "unsure", "3 g may be what they meant");
  assert.equal(ask(home, ...UNDER, of(2000, "mg")).word, "under", "2,000 mg is not over 2,000 mg");
  assert.equal(ask(storm, "power-out", "The fridge has been without power for 2 hours", { amounts: amounts([2, "hours"]) }, of(4, "hours")).word, "unsure");
});

test("lines that ask for at least so much are the other way round", () => {
  assert.equal(ask(storm, "boil-time", "I boiled the water for 40 seconds", { amounts: amounts([40, "seconds"]) }, of(5, "minutes")).word, "unsure");
  assert.equal(ask(storm, "boil-time", "I boiled the water for 3 minutes", { amounts: amounts([3, "minutes"]) }, of(20, "seconds")).word, "unsure");
  assert.equal(ask(storm, "boil-time", "I boiled the water for 40 seconds", { amounts: amounts([40, "seconds"]) }, of(45, "seconds")).word, "short");
  // Three minutes and three seconds are not the same, and nothing at all is a count here.
  assert.equal(ask(storm, "boil-time", "I boiled the water for 3 minutes", { amounts: amounts([3, "minutes"]) }, of(3, "seconds")).word, "unsure");
  assert.equal(ask(storm, "boil-time", "I boiled the water for 3 minutes", { amounts: amounts([3, "minutes"]) }, of(0, "minutes")).word, "unsure");
  assert.equal(ask(storm, "generator-distance", "The generator is 25 feet from the window", { amounts: amounts([25, "feet"]) }, of(0, "feet")).word, "unsure");
});

test("it does not count for a time up to now, which the helper cannot know", () => {
  const said = "The power went out at 8 am and the milk is in the fridge";
  assert.equal(ask(storm, "power-out", said, { since: "8 am" }).word, "over");
  assert.equal(ask(storm, "power-out", said, { since: "8 am" }, of(2, "hours")).word, "over");
});

test("it never turns an open answer or a refusal into another one", () => {
  const open = ["drinks", "I drank half of a 3 liter jug and then some more of it", { amounts: amounts([3, "L"]) }], before = ask(home, ...open);
  for (const own of [of(1, "L"), of(5, "L")]) { const r = ask(home, ...open, own); if (before.ok && before.word === "unsure") assert.deepEqual(r, before); else assert.notEqual(r.word, before.word === "over" ? "under" : "over"); }
  const refused = ask(home, "drinks", "I drank 1.5 liters", { amounts: amounts([3, "L"]) }, of(3, "L"));
  assert.deepEqual([refused.ok, refused.reason], [false, "not-said"]);
});
