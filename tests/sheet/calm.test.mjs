import test from "node:test";
import assert from "node:assert/strict";
import { answerLocally } from "../../site/reader/local.js";
import { checkLimit, checkSaid } from "../../site/sheet/check.js";
import { home, storm, now } from "./gate-cases.mjs";

function verdict(text, sheet = home, before = null) {
  const v = answerLocally(text, sheet, { now, before }).verdict;
  return !v || v.word === "unsure" ? "open" : v.over ? "over" : "not";
}
for (const text of [
  "900 mg at breakfast, same at lunch and dinner",
  "half the pizza is 1100 mg, I ate the whole pizza",
  "I ate 1100 mg. Same at dinner.",
  "Today I had 1.2 L. Thirsty, had as much afterwards.",
  "I drank 900 ml. Only on my first round.",
  "Only 900 mg of sodium today. Again.",
  "Half the pizza was 1100 mg. I ate it all.",
  "1.6 L of water today, he is still drunk.",
  "I had 1 L of water and my chest feels heavy.",
  "My pharmacy hasn't filled his medicine, 1 L of water.",
  "점심 1300mg 저녁은 그 절반이고 간식 200mg",
  "나트륨 1100mg, 다시 먹었어", "피자 반 판에 1100mg이라는데 혼자 한 판 다 먹었어요",
  "아침에 700ml 마셨고 점심 저녁도 똑같이 마셨어",
  "Tomé 1.3 litros de agua. Otra vez por la noche.",
  "La mitad tiene 1100 mg de sodio, comí la pizza entera.",
  "早上喝700毫升 中午跟晚上也一樣", "午餐1000毫克 點心100毫克 晚餐跟午餐一樣",
  "Hôm nay tôi uống 1,4 lít nước, lại nữa.", "Hôm nay uống 1.5 lít nước, hết hàng.",
  "Nước cam 500 ml, trà 700 ml, nước lọc tổng cộng 1200 ml",
  "Утром 1,2 литра и вечером столько же как обычно",
  "Половина пиццы это 1100 мг а я съела всю",
]) test(`an omitted word can change the answer | ${text}`, () => assert.notEqual(verdict(text), "not"));
for (const text of [
  "Power out between 2 and 3 nights", "Power was out from 2 to 3 full days.",
  "No power between 1 and 3 whole days", "정전 이틀 밤이 지났고 2시간",
  "Estuvimos sin luz de 4 a 5 largas horas", "停電兩三天，冰箱還可以用嗎？"
]) test(`a clock cannot replace a duration | ${text}`, () => assert.notEqual(verdict(text, storm), "not"));

for (const text of [
  "Only 900 mg of sodium today.", "I had 900 mg of sodium today. Is that not too much?",
  "My kimchi-jjigae 600 mg of sodium",
  "오늘 나트륨 900mg 먹었어요.", "어제보다 체중이 1kg 늘었어요.",
  "Hoy tomé 1 litro de agua.", "今天喝了1.5公升的水。", "今天鈉1700毫克。",
  "Hôm nay uống 1,2 lít nước.", "Сегодня 1500 мг натрия.",
]) test(`ordinary speech with a known reading | ${text}`, () => assert.equal(verdict(text), "not"));

for (const text of [
  "Sodium 600 mg zorbella", "Zorbella, I had 600 mg of sodium", "kimchi-jjigae 600 mg zorbella", "Sodium samne 600 mg", "sodium 600 mg agian",
  "I had 900 mg. Is that not too much? Not counting mine.",
  "오늘 나트륨 900mg. 며칠", "나트륨 1200mg씩 먹었어요", "아침도 1200mg 먹었어요", "나트륨 빼서 1400mg",
  "我喝了1公升水琉祁", "今天鈉1200毫克 另外", "Hôm nay tôi uống 1 lít nước. Zorba.",
  "Hoy tomé 1 litro de agua. Blupero.", "Я выпил 1 литр воды. Плимсур.",
]) test(`no food-name exception here | ${text}`, () => assert.notEqual(verdict(text), "not"));

test("the helper and the local count have the same final check", () => {
  const said = "I had 1400 mg of sodium at lunch. Same at dinner.";
  const claim = { what: "sodium", amounts: [{amount:1400, unit:"mg"}] };
  for (const r of [checkLimit(home, claim, {said, now}), checkSaid(home, "sodium", {said, now})]) {
    assert.ok(!r.ok || r.passed || r.word === "unsure");
  }
});
test("a word cannot change an over into an open answer", () => {
  assert.equal(verdict("Today 2600 mg of sodium. Frobulator."), "over");
  assert.equal(verdict("Power has been out 7 hours. Frobulator.", storm), "over");
});
test("the food allowance is per message, not per clause or turn", () => {
  assert.notEqual(verdict("And 700 mg frellit", home, "I ate zorbella 600 mg of sodium"), "not");
});
