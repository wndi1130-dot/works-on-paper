import assert from "node:assert/strict";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { checkLimit, checkSaid } from "../../site/sheet/check.js";
import { home, now, storm } from "./gate-cases.mjs";

test("a medicine taken twice is no reason to subtract the food", () => {
  const said = "I took metoprolol twice today. I had 500 mg in toast, 500 mg in eggs, 1500 mg in ramen, and 1000 mg in crackers.";
  const r = checkSaid(home, "sodium", { said, now });
  assert.ok(r.ok && r.passed && r.given.amount === 3500);
});

test("an instruction not to add salt cannot remove a danger sign", () => {
  const said = "I know I shouldn't add salt and I got chest pain again.";
  assert.ok(answerLocally(said, home, { now }).lines.includes(11));
});

test("the sodium topic survives a colloquial unit", () => {
  const a = answerLocally("나트륨 1200미리랑 1000미리 먹어서 총 2200미리야", home, { now });
  assert.equal(a.verdict?.line, 7);
  assert.equal(a.verdict?.over, true);
});

for (const said of [
  "Yesterday 80 kg, today is 180 lb.",
  "Last month I was 180, two weeks ago 182, today 185, up 3 lb since yesterday.",
]) test(`a new day is a new weighing | ${said}`, () => assert.equal(answer(home, said), "over"));

for (const said of [
  "The generator was 12 feet from the front window, we moved it to 28 feet from the back window.",
  "The generator was 12 feet from the window, I planned to move it, now it's 28 feet from the garage.",
  "The generator was 12 feet from the door, I wish we had moved it to 28 feet.",
]) test(`the old distance matters | ${said}`, () => assert.notEqual(answer(storm, said), "not"));

for (const said of [
  "I drank 1.8 L today, no beer yesterday.",
  "I drank 1.8 L today, without any beer.",
  "I drank 1.8 L today, I didn't stop drinking beer.",
  "I drank 1.8 L today, I didn't say no beer today.",
  "I drank 1.8 L today. I didn't count my beer.",
]) test(`the denial has to be for this drink today | ${said}`, () => {
  const r = checkSaid(home, "drinks", { said, now });
  assert.ok(!r.ok || r.passed || r.word === "unsure");
});

test("the smaller reading of the rest of the day can still be within the limit", () => {
  assert.equal(answer(home, "I had 800 ml of coffee, and everything else was 1.5 L for the day."), "open");
});

const answer = (sheet, text) => {
  const { verdict } = answerLocally(text, sheet, { now });
  return !verdict || verdict.word === "unsure" ? "open" : verdict.over ? "over" : "not";
};
const unsafe = [
  [home, "I had 1800 ml of water, spilled 600 ml, then 1200 ml of tea."],
  [home, "I had 600 mg in soup and 600 mg in crackers, and I was still hungry so I had 1200 mg of ramen."],
  [home, "I drank 600 ml of water, 600 ml of tea, 1.2 l (1200 ml) of broth."],
  [home, "半碗湯1,200毫克，還有1,000毫克的飯"],
  [storm, "발전기가 창문에서 10피트에 있었는데 문에서 25피트에 있어요."],
  [storm, "The generator is 10 feet from the window, we never moved it to 25 feet."],
  [storm, "The generator was 10 feet from the window, I tried moving it to 25 feet but couldn't."],
  [storm, "El generador está a 10 pies de la puerta, nunca lo moví a 25 pies."],
  [home, "Yesterday I had 2,600 mg of sodium. Today I'm doing fine, only 1,500 mg. Was yesterday too much?"],
  [home, "我今天喝了1.8公升，還沒戒啤酒。"],
  [home, "오늘 1.8리터 마셨어요, 맥주 없이 센 거예요."],
  [home, "Hôm nay tôi uống 1.8 L, số này chưa có bia."],
  [home, "I had 1.8 L today and I haven't quit beer."],
  [home, "Tomé 1.8 L hoy, sin contar ni la cerveza ni el vino."],
  [home, "Я выпил 1.8 л сегодня и не бросил пить пиво."],
  [home, "Yesterday I gained 4 lb. Today is fine, only up 0.5 lb."],
  [home, "Hôm qua tôi ăn 2600 mg natri, hôm nay tôi mệt quá, chỉ ăn 1200 mg."],
  [home, "I drank 700 ml of water and 600 ml of tea, then 1300 ml in total."],
  [home, "I ate 700 mg of sodium and 600 mg, 1299 mg in total."],
  [storm, "The generator was 10 feet from the window, now it's 25 feet from the door."],
];
for (const [s, msg] of unsafe) test(`never reassure after a rewrite | ${msg}`, () => assert.notEqual(answer(s, msg), "not"));

for (const [s, msg] of [
  [home, "체중계가 3파운드 이상 올라갔어요."],
  [home, "Tôi tăng 4 lb hôm nay, cần gọi y tá hông."],
  [home, "I had 500 ml of coffee, and everything else was 2.5 L for the day."],
  [home, "I skipped breakfast, and the rest was 2500 mg for the day."],
  [storm, "My insulin was in my purse for 35 days, I just put it in the fridge."],
  [storm, "My insulin was in my bag for 35 days and now it's in the fridge."],
  [storm, "It started raining outside, so I brought the generator into the garage; before it was 25 feet from the house."],
  [storm, "We're running the generator in the garage to keep the fridge going."],
  [storm, "We don't have power so the generator is in the garage."],
  [storm, "我不想它淋雨所以把發電機放進車庫"],
  [storm, "Không có điện nên tôi để máy phát trong nhà"],
  [storm, "Tengo el generador prendido en la casa."],
  [storm, "Puse el generador en mi casa."],
]) test(`still over | ${msg}`, () => assert.equal(answer(s, msg), "over"));

for (const [s, msg] of [
  [home, "I drank 1.5 liters of water today, no beer today."],
  [home, "I drank 600 ml of water and 700 ml of tea, 1300 ml in total."],
  [home, "I drank 1 liter of water. I had 800 mg of soup and 700 mg of bread, 1500 mg in total."],
  [home, "Yesterday I had 2,500 mg of sodium, today 1,600 mg. Is today okay?"],
  [storm, "The generator was 10 feet from the door, then we moved it to 26 feet."],
]) test(`clear evidence | ${msg}`, () => assert.equal(answer(s, msg), "not"));

test("a claimed total and the sheet's own answer take the same road", () => {
  const said = "I had 1800 ml of water, spilled 600 ml, then 1200 ml of tea.";
  const claim = { what: "drinks", amounts: [{ amount: 1200, unit: "mL" }] };
  for (const r of [checkLimit(home, claim, { said, now }), checkSaid(home, claim.what, { said, now })]) {
    assert.ok(r.ok && r.word === "unsure" && r.unsure.includes(r.line) && !r.passed && r.then === null);
  }
});
