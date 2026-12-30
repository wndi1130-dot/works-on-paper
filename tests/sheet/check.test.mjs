// The arithmetic people act on. Every case says what was typed, what a model passed on, and what must come back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLimit, checkSaid, dialable, dosesAt, limitAsked } from "../../site/sheet/check.js";
import { parseLine } from "../../site/sheet/lines.js";

process.env.TZ = "America/New_York";
const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const home = read("take_home_sheet"), storm = read("storm_sheet");
const sheetOf = (...texts) => ({ ...home, lines: texts.map((text, i) => ({ ...parseLine(text), n: i + 1 })) });
const NOW = new Date(2027, 0, 20, 19, 0);
const run = (sheet, said, args, now = NOW) => checkLimit(sheet, args, { said, now });
/** passed with a line, or not passed with the lines left open */
const verdict = (r) => (r.ok ? `${r.passed ? "over" : "open"} ${r.line}${r.unsure.length ? ` unsure ${r.unsure}` : ""}` : r.reason);
const kg = (n) => [{ amount: n, unit: "kg" }], lb = (n) => [{ amount: n, unit: "lb" }];

test("weight: the medical edges", () => {
  for (const [said, args, want] of [
    ["gained 1.4 kg in one day", { amounts: kg(1.4), over: "one day" }, "over 9"], // 3.09 lb
    ["gained exactly 3 lb since yesterday", { amounts: lb(3), over: "since yesterday" }, "over 9"],
    ["gained 2.9 lb since yesterday", { amounts: lb(2.9), over: "since yesterday" }, "open 9"],
    ["gained 1.36 kg since yesterday", { amounts: kg(1.36), over: "since yesterday" }, "open 9 unsure 9"], // 2.998 lb, and the sheet shows 1.4 kg
    ["gained 1.3 kg since yesterday", { amounts: kg(1.3), over: "since yesterday" }, "open 9"],
    ["gained 2 kg in three days", { amounts: kg(2), over: "three days" }, "open 9 unsure 9"], // 4.4 lb, slower than line 9, below line 10
    ["gained 2.5 kg in three days", { amounts: kg(2.5), over: "three days" }, "over 10 unsure 9"],
    ["gained 6 lb in 2 weeks", { amounts: lb(6), over: "2 weeks" }, "open 9 unsure 9,10"],
    ["gained 6 lb in 5 hours", { amounts: lb(6), over: "5 hours" }, "over 9"],
    ["gained 6 lb in a day and a half", { amounts: lb(6), over: "a day and a half" }, "over 10 unsure 9"],
    ["was 70 kg is 71.5 kg since yesterday", { was: 70, is: 71.5, unit: "kg", over: "since yesterday" }, "over 9"],
    ["was 71.5 kg yesterday, 70 kg today", { was: 71.5, is: 70, unit: "kg", over: "yesterday" }, "no-limit"],
    ["lost 4 lb since yesterday", { amounts: lb(4), over: "since yesterday" }, "no-limit"],
    ["gained 1.5 kg", { amounts: kg(1.5) }, "need-time"],
    ["gained 0.5 kg", { amounts: kg(0.5) }, "open 9"],
    ["gained 1.5 since yesterday", { amounts: [{ amount: 1.5 }], over: "since yesterday" }, "need-unit"],
    ["gained 1.5 since yesterday", { amounts: kg(1.5), over: "since yesterday" }, "need-unit"], // the unit is the model's guess
    ["gained 2 stone since yesterday", { amounts: [{ amount: 2, unit: "stone" }], over: "since yesterday" }, "need-unit"],
    ["weight up since yesterday", { over: "since yesterday" }, "need-amount"],
    ["I weigh 71.5 kg today", { amounts: kg(71.5), over: "today" }, "need-amount"], // a weight, not a gain
    ["since monday gained 4 lb", { amounts: lb(4), over: "since monday" }, "open 9 unsure 9"], // 20 January 2027 is a Wednesday
    ["gained 3 lb overnight", { amounts: lb(3), over: "overnight" }, "over 9"],
  ]) assert.equal(verdict(run(home, said, { what: "weight", ...args })), want, said);
});

test("a number that was not said is refused, and one said in words is not", () => {
  const refused = [
    ["gained 1.5 kg since yesterday", { amounts: kg(15), over: "since yesterday" }],
    ["gained 1.5 kg since yesterday", { amounts: kg(0.5), over: "since yesterday" }],
    ["gained 3 kg since yesterday", { amounts: lb(3), over: "since yesterday" }], // same number, other unit
    ["gained 1.5 kg since yesterday", { amounts: [...kg(1.5), ...kg(1.5)], over: "since yesterday" }], // once is not twice
    ["gained 1.5 kg since yesterday", { amounts: kg(1.5), over: "2 days" }],
    ["gained 1.5 kg since yesterday", { amounts: kg(1.5), over: "1 week" }],
    ["70 kg yesterday, 71.5 kg today", { was: 71.5, is: 70, unit: "kg", over: "yesterday" }], // the wrong way round
    ["", { amounts: kg(1), over: "1 day" }],
  ];
  for (const [said, args] of refused) assert.equal(verdict(run(home, said, { what: "weight", ...args })), "not-said", said);
  assert.equal(verdict(checkLimit(home, { what: "weight", amounts: kg(2) }, { said: /** @type {any} */ (undefined) })), "not-said");
  for (const said of ["gained one and a half kilos since yesterday", "어제부터 일점오 킬로 늘었어요", "desde ayer subí kilo y medio", "昨天到現在重了一點五公斤", "từ hôm qua tăng một ký rưỡi", "со вчерашнего дня плюс полтора кило"]) {
    assert.equal(verdict(run(home, said, { what: "weight", amounts: kg(1.5), over: "since yesterday" })), "over 9", said);
  }
  assert.equal(verdict(run(home, ["gained 2 kg", "since yesterday"], { what: "weight", amounts: kg(2), over: "since yesterday" })), "over 9", "the question before counts");
  assert.equal(verdict(run(home, "gained 3 lbs since yesterday", { what: "weight", amounts: [{ amount: 3, unit: "pounds" }], over: "since yesterday" })), "over 9", "the same unit by another name");
});

test("sodium and drinks: more than the line, not equal to it", () => {
  const mg = (n) => [{ amount: n, unit: "mg" }];
  for (const [said, what, amounts, want] of [
    ["1,900 mg of sodium", "sodium", mg(1900), "open 7"], ["2000 mg sodium", "sodium", mg(2000), "open 7"], ["2,001 mg sodium", "sodium", mg(2001), "over 7"], ["2.300 mg de sodio", "sodium", mg(2300), "over 7"],
    ["2.1 g sodium", "sodium", [{ amount: 2.1, unit: "g" }], "over 7"], ["1200 mg and 900 mg sodium", "sodium", [...mg(1200), ...mg(900)], "over 7"],
    ["1200 mg and 900 mg sodium", "sodium", mg(1200), "open 7 unsure 7"], // the model dropped one
    ["4 g of salt", "sodium", [{ amount: 4, unit: "g" }], "open 7 unsure 7"], // salt is not sodium
    ["1.500 g de sodio", "sodium", [{ amount: 1.5, unit: "g" }], "not-said"], ["ate 1900 of sodium", "sodium", [{ amount: 1900 }], "open 7"], ["my blood sodium was 138", "sodium", [{ amount: 138 }], "need-unit"], ["sodium?", "sodium", [], "need-amount"], // 1900 can only be milligrams, 138 is a blood test
    ["2 liters and one more cup", "drinks", [{ amount: 2, unit: "liters" }, { amount: 1, unit: "cup" }], "over 8"],
    ["2 liters and one more cup", "drinks", [{ amount: 2, unit: "liters" }], "open 8 unsure 8"],
    ["2 liters", "drinks", [{ amount: 2, unit: "L" }], "open 8"], ["8 cups today", "drinks", [{ amount: 8, unit: "cups" }], "open 8 unsure 8"], ["6 cups today", "drinks", [{ amount: 6, unit: "cups" }], "open 8"], ["70 oz", "drinks", [{ amount: 70, unit: "oz" }], "over 8"],
    ["3 liters in 2 days", "drinks", [{ amount: 3, unit: "L" }], "open 8 unsure 8"],
  ]) assert.equal(verdict(run(home, said, { what, amounts })), want, said);
});

test("power and insulin: hours, clock times, midnight and daylight", () => {
  const at = (...args) => new Date(2027, ...args), power = (said, args, now) => verdict(run(storm, `power ${said}`, { what: "power-out", ...args }, now));
  assert.equal(power("out since 2 pm", { since: "2 pm" }, at(0, 20, 18, 0)), "over 2");
  assert.equal(power("out since 2 pm", { since: "14:00" }, at(0, 20, 17, 59)), "open 2");
  assert.equal(power("out since 10 pm", { since: "10 pm" }, at(0, 21, 1, 0)), "open 2");
  assert.equal(power("out since 10 pm", { since: "10 pm" }, at(0, 21, 2, 0)), "over 2");
  assert.equal(power("out since 2", { since: "2" }, at(0, 20, 15, 0)), "open 2 unsure 2", "2 in the night or 2 in the afternoon");
  assert.equal(power("out since 2", { since: "2 pm" }, at(0, 20, 15, 0)), "open 2 unsure 2", "the model added pm");
  assert.equal(power("out since 2 pm", { since: "3 pm" }, at(0, 20, 15, 30)), "not-said");
  assert.equal(power("since yesterday", { since: "yesterday" }, at(0, 20, 10, 0)), "over 2 unsure 3");
  assert.equal(power("yesterday at 9 am", { since: "9 am" }, at(0, 20, 10, 0)), "over 3");
  assert.equal(power("since 11 pm", { since: "11 pm" }, at(2, 14, 3, 30)), "open 2", "3.5 hours: one hour is missing that night");
  assert.equal(power("since 11 pm", { since: "11 pm" }, at(10, 7, 2, 0)), "over 2", "4 hours: one hour comes twice that night");
  assert.equal(power("a day and 6 hours", { amounts: [{ amount: 1, unit: "day" }, { amount: 6, unit: "hours" }] }), "over 3");
  assert.equal(power("3 hours 50 minutes", { amounts: [{ amount: 3, unit: "hours" }, { amount: 50, unit: "minutes" }] }), "open 2");
  assert.equal(power("almost 4 hours, really 3 hours 50 minutes", { amounts: [{ amount: 3, unit: "hours" }] }), "open 2 unsure 2", "two lengths told: the gate leaves it open");
  assert.equal(power("26 hours", { amounts: [{ amount: 26, unit: "hours" }] }), "over 3");
  assert.equal(power("a day", { amounts: [{ amount: 1, unit: "day" }] }), "over 3");
  assert.equal(power("freezer off 12 hours", { amounts: [{ amount: 12, unit: "hours" }] }), "open 3", "the freezer has its own line");
  assert.equal(power("the lights are out", {}), "need-time");
  assert.equal(power("out at 2 pm, it is 7 pm now", { since: "2 pm" }, at(0, 20, 9, 0)), "over 2", "the time they say it is");
  const insulin = (said, args, now) => verdict(run(storm, `insulin ${said}`, { what: "insulin-warm", ...args }, now));
  assert.equal(insulin("out 28 days", { amounts: [{ amount: 28, unit: "days" }] }), "open 4");
  assert.equal(insulin("out 29 days", { amounts: [{ amount: 29, unit: "days" }] }), "over 4");
  assert.equal(insulin("out for 4 weeks", { amounts: [{ amount: 4, unit: "weeks" }] }), "open 4");
  assert.equal(insulin("out for a month", { amounts: [{ amount: 1, unit: "month" }] }), "open 4 unsure 4");
  assert.equal(insulin("out since december 1", { since: "december 1" }), "over 4");
});

test("fever, sugar, pressure, pulse and oxygen", () => {
  const sheet = sheetOf("Fever 100.4 F or higher: call Ward 5 West.", "Fever 104 F or higher: call 911.", "Blood sugar 300 mg/dL or higher: call Ward 5 West.", "Blood sugar 70 mg/dL or lower: eat or drink something sweet, then call Ward 5 West.", "Top blood pressure number 180 or higher: call Ward 5 West.", "Top blood pressure number 90 or lower: call Ward 5 West.", "Oxygen level 90% or lower: call 911.", "Questions, day or night: Ward 5 West, 555-0142.");
  for (const [said, what, amounts, want] of [
    ["temp is 38 C", "fever", [{ amount: 38, unit: "C" }], "over 1"], ["temp is 101", "fever", [{ amount: 101 }], "over 1"], ["104.5 fever", "fever", [{ amount: 104.5, unit: "F" }], "over 2"], ["fever 99.5", "fever", [{ amount: 99.5 }], "open 1"],
    ["it was 101, now 99", "fever", [{ amount: 99 }], "open 1 unsure 1"], ["temp is 101.2 F, now 99 F", "fever", [{ amount: 99, unit: "F" }], "open 1 unsure 1"],
    ["sugar is 320", "blood-sugar", [{ amount: 320 }], "over 3"], ["sugar is 62", "blood-sugar", [{ amount: 62 }], "over 4"], ["sugar is 3.5 mmol", "blood-sugar", [{ amount: 3.5, unit: "mmol/L" }], "over 4"], ["sugar is 110", "blood-sugar", [{ amount: 110 }], "open 4"],
    ["bp 185 over 95", "blood-pressure", [{ amount: 185, unit: "mmHg" }], "over 5"], ["bp 120/80", "blood-pressure", [{ amount: 120 }], "open 6"], ["bp 85/60", "blood-pressure", [{ amount: 85 }], "over 6"], ["oxygen 88%", "oxygen", [{ amount: 88, unit: "%" }], "over 7"],
  ]) assert.equal(verdict(run(sheet, said, { what, amounts })), want, said);
  const low = run(sheet, "sugar is 62", { what: "blood-sugar", amounts: [{ amount: 62 }] });
  assert.deepEqual([low.word, low.then, low.call], ["reached", "sweet-then-call", 8]);
  assert.deepEqual(run(sheet, "104.5 fever", { what: "fever", amounts: [{ amount: 104.5, unit: "F" }] }).also, [1]);
});

test("a result names who to call and never says that all is well", () => {
  const over = run(home, "1.5 kg since yesterday", { what: "weight", amounts: kg(1.5), over: "since yesterday" });
  assert.deepEqual(over, { ok: true, line: 9, passed: true, word: "over", unsure: [], also: [], given: { amount: 1.5, unit: "kg", days: 1 }, limit: { amount: 3, unit: "lb", span: { n: 1, unit: "day" } }, then: "call", call: 13 });
  assert.equal(run(home, "0.2 kg since yesterday", { what: "weight", amounts: kg(0.2), over: "since yesterday" }).call, 13);
  assert.equal(run(home, "2500 mg", { what: "sodium", amounts: [{ amount: 2500, unit: "mg" }] }).call, 13);
  assert.equal(run(storm, "no power for 6 hours", { what: "power-out", amounts: [{ amount: 6, unit: "hours" }] }).then, "throw-out");
  assert.equal(run(storm, "insulin out for 30 days", { what: "insulin-warm", amounts: [{ amount: 30, unit: "days" }] }).call, 12);
  for (const reason of [run(home, "x", { what: "weight" }), run(home, "x", { what: "nothing" }), run(home, "x", {})]) assert.ok(!reason.ok && "ask" in reason && "call" in reason);
  assert.equal(run(home, "gained", { what: "weight" }).call, 13);
});

test("random claims: over only when it is over, by an independent sum", () => {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) {
    const unit = next() < 0.5 ? "kg" : "lb", n = Math.round(next() * 60) / 10, days = 1 + Math.floor(next() * 9);
    if (!n) continue;
    const r = run(home, `gained ${n} ${unit} in ${days} days`, { what: "weight", amounts: [{ amount: n, unit }], over: `${days} days` });
    const pounds = unit === "kg" ? n / 0.45359237 : n, line = pounds >= 3 && days <= 1 ? 9 : pounds >= 5 && days <= 7 ? 10 : null;
    assert.equal(r.ok && r.passed, line !== null, `${n} ${unit} ${days}`);
    if (line) assert.equal(r.line, line);
    if (!line && pounds >= 3 && days > 1) assert.ok(r.unsure.includes(9), `${n} ${unit} ${days} leaves line 9 open`);
  }
});

test("straight from the words, with no model", () => {
  for (const [sheet, said, want] of [
    [home, "어제 70이었는데 오늘 71.5예요", "over 9"], [home, "ayer pesaba 70 kg y hoy 71,5 kg", "over 9"], [home, "gained 2 kg in three days", "open 9 unsure 9"], [home, "물 2리터 마시고 한 잔 더 마셨어요", "over 8"], [home, "3 bottles of 750 ml today", "over 8"], [home, "съел 2 100 мг натрия", "over 7"],
    // Each of these once came back wrong, some of them on the unsafe side.
    [home, "took 40 mg furosemide this morning, gained 1.5 kg since yesterday", "over 9"], [home, "soup 890 mg sodium per cup, 3 cups", "over 7"], [home, "800 mg at lunch and 1300 mg at dinner", "over 7"],
    [home, "어제보다 1kg 늘었고 그제보다는 2kg 늘었어요", "open 10 unsure 9,10"], [home, "물 500ml 네 번 마셨어요", "open 8"], [home, "đã tăng 1 ký 4 từ hôm qua", "over 9"], [home, "выпил литр воды и ещё литр чая и стакан сока", "over 8"], [home, "drank a gallon today", "over 8"],
    [home, "my scale said 154 yesterday and 158 today", "over 9"], [home, "I'm 82 years old and gained 3 lb since yesterday", "over 9"], [home, "набрала 800 г за день", "open 9"],
    [storm, "the power came back after 3 hours", "open 2"], [storm, "power out for 90 minutes", "open 2"], [storm, "света нет с утра", "over 2 unsure 3"], [storm, "no power since lunch", "over 2 unsure 3"], [storm, "no power since dinner", "open 2 unsure 2,3"],
    // It came back at lunch, and lunch has no hour. Once more, and nobody says for how long.
    [storm, "the power went out this morning and came back at lunch", "open 2 unsure 2,3"], [storm, "the power was out 2.5 hours this morning, and once more this afternoon", "open 2 unsure 2"], [home, "gained 2 pounds yesterday and again today", "open 9 unsure 9"],
    [storm, "停電五個小時了", "over 2"], [storm, "mất điện 26 tiếng", "over 3"], [storm, "la insulina lleva cinco semanas afuera", "over 4"], [storm, "света нет часа три", "open 2"],
  ]) { const what = limitAsked(sheet, said); assert.equal(what && verdict(checkSaid(sheet, what, { said, now: NOW })), want, said); }
  assert.equal(limitAsked(home, "when is my visit"), null);
});

test("pills by time of day", () => {
  const at = (h, m = 0) => new Date(2027, 0, 20, h, m);
  assert.deepEqual(dosesAt(home, "morning", at(9)), { slot: "morning", lines: [1, 2, 3], next: { slot: "bedtime", lines: [2, 4] } });
  assert.deepEqual(dosesAt(home, "noon", at(9)), { slot: "noon", lines: [], next: { slot: "bedtime", lines: [2, 4] } });
  for (const [h, m, slot] of [[3, 59, "bedtime"], [4, 0, "morning"], [10, 59, "morning"], [11, 0, "noon"], [14, 59, "noon"], [15, 0, "evening"], [19, 59, "evening"], [20, 0, "bedtime"], [0, 0, "bedtime"]]) assert.equal(dosesAt(home, "now", at(h, m)).slot, slot, `${h}:${m}`);
  assert.deepEqual(dosesAt(storm, "now", at(9)), { slot: "morning", lines: [] });
  const sheet = sheetOf("Acetaminophen 500 mg, for pain: take 1 pill only when you need it, at least 6 hours apart, no more than 4 pills a day.", "Lisinopril 10 mg, for blood pressure: take 1 pill in the morning.");
  assert.deepEqual(dosesAt(sheet, "evening", at(9)), { slot: "evening", lines: [], next: { slot: "morning", lines: [2] }, ifNeeded: [1] });
  assert.throws(() => dosesAt(home, "night", at(9)), { code: "bad-slot" });
});

test("every line that leads to a number", () => {
  const ward = { who: "Ward 5 West", tel: "555-0142" };
  assert.deepEqual(dialable(home), [{ n: 9, ...ward }, { n: 10, ...ward }, { n: 11, who: "911", tel: "911" }, { n: 13, ...ward }]);
  assert.deepEqual(dialable(storm).map((d) => [d.n, d.tel]), [[9, "911"], [11, "555-0117"], [12, "211"]]);
  assert.deepEqual(dialable(sheetOf("Weight up 3 lb or more in 1 day: call Ward 9.")), []);
});

test("what a second pair of eyes found: numbers that were lost, dates, about, quoted limits and two weights", () => {
  const at = (h, m = 0) => new Date(2027, 4, 13, h, m), limits = (...texts) => sheetOf(...texts); // a Thursday
  const weight = limits("Weight up 3 lb or more in 1 day: call Ward 5 West.", "Weight up 5 lb or more in 1 week: call Ward 5 West."), fever = limits("Fever 100.4 F or higher: call Ward 5 West."), sugar = limits("Blood sugar 70 mg/dL or lower: call Ward 5 West.");
  const drinks = limits("Drinks: no more than 2 liters a day."), sodium = limits("Sodium: no more than 2,000 mg a day."), power = limits("Power out 4 hours or more: throw out meat, fish, eggs, milk and leftovers from the fridge."), insulin = limits("Insulin out of the fridge: no more than 28 days.");
  for (const [name, sheet, said, args, want, now = at(16)] of [
    // A bare number that has its unit from the turn before.
    ["bare", power, ["The sheet says 4 hours without power", "mine has been 5"], { what: "power-out", amounts: [{ amount: 5, unit: "hours" }] }, "over 1"],
    // Only a weight is judged by its change. A fever that was 101 has been 101.
    ["fever", fever, "My fever was 99 F, now it is 101 F", { what: "fever", was: 99, is: 101, unit: "F" }, "over 1"], ["fever down", fever, "My fever was 101 F, now it is 99 F", { what: "fever", was: 101, is: 99, unit: "F" }, "over 1"],
    ["drinks", drinks, "I had 1 L, now 2.5 L", { what: "drinks", was: 1, is: 2.5, unit: "L" }, "over 1"],
    // 71 kg 500 g is one weight. Taking its 71 for yesterday's hid a gain of 1.5 kg.
    ["compound", weight, "My weight was 70 kg yesterday and now 71 kg 500 g", { what: "weight", was: 71, is: 71.5, unit: "kg", over: "yesterday" }, "not-said"], ["compound", weight, "My weight was 70 kg yesterday and now 71 kg 500 g", { what: "weight", was: 70, is: 71.5, unit: "kg", over: "yesterday" }, "over 1"],
    ["compound", drinks, "I drank 1 L 200 mL and 900 mL", { what: "drinks", amounts: [{ amount: 1.2, unit: "L" }, { amount: 900, unit: "mL" }] }, "over 1"],
    // Another one is another one, in any unit.
    ["another", drinks, "I drank 1.2 L of water and another 5 cups of tea", null, "over 1"], ["another", sodium, "I had 1.2 g of sodium and another 1,200 mg", null, "over 1"],
    // A date is a date.
    ["date", insulin, "I opened my insulin on May 1", { what: "insulin-warm", since: "March 1" }, "not-said"], ["date", insulin, "I opened my insulin on May 1", { what: "insulin-warm", since: "May 1" }, "open 1"],
    // About may be a little worse, and at the number itself the line is taken as broken.
    ["about", sodium, "I had about 2,000 mg of sodium", null, "open 1 unsure 1"], ["about", sodium, "I had about 1,500 mg of sodium", null, "open 1"], ["about", weight, "I gained about 3 lb since yesterday", null, "over 1"], ["about", power, "Power has been out about 4 hours", null, "over 1"],
    ["about", fever, "my temperature is about 100 F", null, "open 1 unsure 1"], ["about", fever, "my temperature is about 98 F", null, "open 1"], ["about", sugar, "my sugar is about 72", null, "open 1 unsure 1"], ["about", sugar, "my sugar is about 90", null, "open 1"],
    // Longer than a day is not a day, and the week on the sheet is not theirs.
    ["span", weight, "I gained 4 lb in 1 day 12 hours", null, "open 1 unsure 1"], ["span", weight, "I gained 4 lb in more than 1 day", null, "open 1 unsure 1"], ["span", weight, "I gained 4 lb more than yesterday", null, "over 1"], ["span", weight, "一天多了0.8公斤", null, "open 1"], ["span", weight, "за сутки +6 lb", null, "over 1"], ["span", weight, "一天多胖了2公斤", null, "open 1 unsure 1"], ["span", weight, "The sheet says 5 lb in 1 week, I gained 4 lb since yesterday", null, "over 1"],
    ["quoted", power, "The sheet says 4 hours. My power went out at 2 pm.", null, "open 1"], ["quoted", weight, "The sheet says 3 lb, I gained less than 1.5 kg since yesterday", null, "open 1 unsure 1"],
    // Two weights, and nobody said since when.
    ["today", weight, "My weight was 70 kg, today it is 72 kg", { what: "weight", was: 70, is: 72, unit: "kg" }, "need-time"], ["today", weight, ["My weight was 70 kg 3 days ago", "Today it is 72 kg"], { what: "weight", was: 70, is: 72, unit: "kg" }, "open 1 unsure 1"], ["today", weight, "I gained 2 kg today", null, "over 1"],
    // Since Monday is several days, on Monday is one.
    ["days", drinks, "I drank 3 L since Monday", null, "open 1 unsure 1"], ["days", drinks, "월요일부터 3리터 마셨어요", null, "open 1 unsure 1"], ["days", drinks, "On Monday I drank 3 L", null, "over 1"],
  ]) {
    const got = args ? checkLimit(sheet, args, { said, now }) : checkSaid(sheet, sheet.lines[0].what, { said, now });
    assert.equal(verdict(got), want, `${name}: ${said} ${JSON.stringify(args)}`);
  }
});

test("a zero that a helper filled in changes nothing", () => {
  for (const [said, args] of [
    ["He gained 1.5 kg since yesterday.", { amounts: kg(1.5), over: "yesterday" }],
    ["He gained 0.5 kg since yesterday.", { amounts: kg(0.5), over: "yesterday" }],
    ["gained 2.9 lb since yesterday", { amounts: lb(2.9), over: "since yesterday" }],
    ["gained 2 kg in three days", { amounts: kg(2), over: "three days" }],
    ["gained 1.5 kg", { amounts: kg(1.5) }],
    ["I weigh 71.5 kg today", { amounts: kg(71.5), over: "today" }],
    ["I weighed 70 kg yesterday and 71.5 kg today", { amounts: kg(71.5), over: "yesterday" }],
    ["He gained 1.5 kg since yesterday.", { amounts: kg(0.5), over: "yesterday" }], // not what was typed
  ]) {
    const { amount, unit } = args.amounts[0];
    for (const more of [{ was: 0, is: amount }, { is: amount }]) assert.deepEqual(run(home, said, { what: "weight", ...args, ...more, unit, comes_to: { amount, unit } }), run(home, said, { what: "weight", ...args, comes_to: { amount, unit } }), said);
  }
  for (const [said, what, amount, unit] of [["1.2 liters of water today", "drinks", 1.2, "liters"], ["2.3 liters of water today", "drinks", 2.3, "liters"], ["1,200 mg of sodium today", "sodium", 1200, "mg"], ["1.2 liters of water today, and then some more", "drinks", 1.2, "liters"]]) {
    assert.deepEqual(run(home, said, { what, amounts: [{ amount, unit }], was: 0, is: amount, unit }), run(home, said, { what, amounts: [{ amount, unit }] }), said);
  }
  // Two readings stay two readings, and a second number that is not the first is still refused.
  for (const [more, want] of [[{}, "over 9"], [{ amounts: kg(71.5) }, "not-said"], [{ amounts: kg(70) }, "not-said"]]) assert.equal(verdict(run(home, "was 70 kg is 71.5 kg since yesterday", { what: "weight", ...more, was: 70, is: 71.5, unit: "kg", over: "since yesterday" })), want);
  assert.equal(verdict(run(home, "He gained 1.5 kg since yesterday.", { what: "weight", amounts: kg(1.5), was: 0, is: 2, unit: "kg", over: "yesterday" })), "need-amount");
});
