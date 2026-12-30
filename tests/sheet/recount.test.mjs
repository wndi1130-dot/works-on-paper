// The second count, by itself. The first count is made deaf here on purpose: it is told to have missed a number, and the second one has to notice.
import test from "node:test";
import assert from "node:assert/strict";
import { recount } from "../../site/sheet/recount.js";
import { plain } from "../../site/sheet/hear.js";

const LINES = {
  sodium: { type: "cap", what: "sodium", amount: 2000, unit: "mg", per: "day" }, drinks: { type: "cap", what: "drinks", amount: 2, unit: "L", per: "day" },
  "power-out": { type: "limit", what: "power-out", dir: "at-least", amount: 4, unit: "hours" }, "insulin-warm": { type: "cap", what: "insulin-warm", amount: 28, unit: "days" },
  "insulin-temp": { type: "limit", what: "insulin-temp", dir: "at-least", amount: 86, unit: "F" }, "generator-distance": { type: "limit", what: "generator-distance", dir: "less", amount: 20, unit: "feet" },
  "boil-time": { type: "limit", what: "boil-time", dir: "less", amount: 1, unit: "minutes" },
};
/** What the second count says when the first one took only these numbers. @param {string} what @param {string} text @param {Record<string, number>} [took] a piece of the text, and what was taken for it in the unit of the line */
const opens = (what, text, took = {}) => {
  const { f } = plain(text), places = Object.entries(took).map(([piece, size]) => { const at = f.indexOf(plain(piece).f); assert.ok(at >= 0, `${piece} is not in: ${text}`); return { at, end: at + piece.length, size }; });
  return recount(text, what, LINES[what], { taken: places.map(({ at, end, size }) => ({ at, end, value: size })) });
};

test("A number that the first count missed keeps the answer open", () => {
  for (const [what, text, took] of [
    ["drinks", "I drank 1.5 L of water and 1 L of fruit juice.", { "1.5 L": 1.5 }],
    ["drinks", "I drank 1.5 L of water and 1 L with my pills.", { "1.5 L": 1.5 }],
    ["sodium", "lunch 500 mg sodium, dinner 2000", { "500 mg": 500 }],
    ["sodium", "아침에 나트륨 500mg 먹었어요. 저녁에는 약 2000mg 먹었어요.", { "500mg": 500 }],
    ["sodium", "Sáng nay ăn 500 mg natri, tối ăn đồ ăn có 6 gam muối.", { "500 mg": 500 }],
    ["drinks", "早上喝了1.5公升，晚上喝了800毫升。", { "1.5公升": 1.5 }],
    ["drinks", "Tomé 1.5 litros en la mañana y al menos 700 ml en la tarde.", { "1.5 litros": 1.5 }],
    ["drinks", "Утром выпил 1,5 литра, вечером 800 мл.", { "1,5 литра": 1.5 }],
    ["insulin-warm", "My insulin was out for 15 days in my bag and 15 days on the counter, is it still good?", { "15 days": 15 }],
    ["insulin-temp", "My insulin was 72 F at home, and on the trip it reached 92 F.", { "72 F": 72 }],
    ["insulin-temp", "It was 72 F in the fridge and 90 but I moved it.", { "72 F": 72 }],
    ["generator-distance", "우리 발전기는 현관에서 25피트 떨어져 있는데, 아파트 창문에서는 10피트예요.", { "25피트": 25 }],
    ["power-out", "The power was out for 3 hours in the morning and again for 2 hours at night.", { "3 hours": 3 }],
    ["boil-time", "I boiled the first pot for 2 minutes and the second pot for 40 seconds.", { "2 minutes": 2 }],
  ]) assert.equal(opens(what, text, took), true, text);
});

test("A bottle that was counted too seldom keeps it open", () => {
  assert.equal(opens("drinks", "Each bottle is 600 mL. I drank 2 bottles at the gym. I drank 2 bottles at home.", { "600 mL": 1.2 }), true);
  assert.equal(opens("drinks", "I had a bottle of 1.1 L, and later another one.", { "1.1 L": 1.1 }), true);
  assert.equal(opens("drinks", "Each bottle is 500 ml. I drank 4 in total: 2 at work, 2 at home.", { "500 ml": 2 }), false);
});

test("It says nothing when a word gives the reason", () => {
  for (const [what, text, took] of [
    ["drinks", "My limit is 2 liters and I had 1.5 liters.", { "1.5 liters": 1.5 }],
    ["drinks", "I thought it was 2.5 liters, but it was 1.5 liters.", { "1.5 liters": 1.5 }],
    ["drinks", "My wife drank 1 liter, and I had 1.5 liters.", { "1.5 liters": 1.5 }],
    ["drinks", "Yesterday it was 2.5 liters, today 1.5 liters.", { "1.5 liters": 1.5 }],
    ["drinks", "In total today I had 1.5 liters: 1 liter of water and half a liter of tea.", { "1.5 liters": 1.5 }],
    ["drinks", "I drank 64 oz, that is 1.9 liters.", { "1.9 liters": 1.9 }],
    ["sodium", "I take 1000 mg of metformin and had 1,200 mg of sodium today", { "1,200 mg": 1200 }],
    ["sodium", "나트륨 제한이 2000mg인데 오늘 1500mg 먹었어요.", { "1500mg": 1500 }],
    ["power-out", "The sheet says 4 hours. It has been out for 2 hours. I had a cough for 3 days.", { "2 hours": 2 }],
    ["insulin-temp", "The insulin's in the living room at 71 F, my own temp was 99.1 F", { "71 F": 71 }],
    ["generator-distance", "The generator is 45 ft from the door, and the fence is 6 feet tall.", { "45 ft": 45 }],
    ["generator-distance", "The generator is 12 steps of 3 feet away.", { "12 steps": 30 }],
  ]) assert.equal(opens(what, text, took), false, text);
});

test("A clock, a door, a price and a blood pressure are no amounts", () => {
  for (const text of ["I drank 1.5 liters by 8 p.m.; I am in room 360 and paid $900.", "I drank 1.5 liters, my blood pressure was 145/89 and I walked 4,000 steps.", "Call 555-0142. I drank 1.5 liters, and there are 8 of us in the house."]) assert.equal(opens("drinks", text, { "1.5 liters": 1.5 }), false, text);
});
