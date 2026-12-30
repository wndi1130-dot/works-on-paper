import test from "node:test";
import assert from "node:assert/strict";
import { inBoth, ask } from "./notice.mjs";

inBoth("nothing since a meal does not cover the whole day", [
  "No ale since breakfast.", "저녁 이후로는 맥주를 안 마셨어요.", "No he tomado cerveza desde la comida.",
  "午餐後就沒喝啤酒了。", "Từ trưa đến giờ không uống rượu.", "Пива не пил с ужина.",
]);
inBoth("a denial followed by an exception", [
  "No wine except a small glass with dinner.", "소주 한 잔 빼고는 술 안 마셨어요.", "Nada de cerveza, bueno solo una.",
  "沒喝酒，除了晚飯那一杯。", "Không uống bia, trừ một lon lúc ăn.", "Не пил вина, кроме одного бокала.",
]);
inBoth("intoxication without a drink name", [
  "He seems drunk after the party.", "아직 좀 취했는데요.", "Sigue borracho desde la fiesta.",
  "他現在還醉著。", "Bố xỉn rồi.", "Папа до сих пор пьяный.",
]);
inBoth("a drink in colloquial terms", [
  "She had a few drinks at the party.", "쏘주 한 잔 했어요.", "Tomé unas frías con amigos.",
  "晚飯喝了兩罐金牌。", "Đi nhậu vài ly tối nay.", "За ужином выпил сто грамм.",
]);
inBoth("a simple denial leaves the amount alone", [
  "No beer or wine today.", "술은 전혀 안 마셨어요.", "Hoy no tomé cerveza.",
  "今天沒喝酒。", "Hôm nay không uống bia.", "Сегодня пива не пил.",
], "plain");

test("a plain drink question can cover two coordinated objects", () => {
  for (const text of ["Could I have 1200 ml of water and a beer?", "¿Puedo tomar un litro de agua y una cerveza?"]) {
    const a = ask(text);
    assert.ok(a.about && (!a.verdict || a.verdict.word === "unsure"), text);
  }
});

test("a new drinking verb ends a denial", () => {
  const text = "He didn't drink wine and drank a beer. Water 1300 ml.";
  const a = ask(text);
  assert.ok(a.about?.includes("beer") && (!a.verdict || a.verdict.word === "unsure"), text);
});

inBoth("a party, an alcoholic local drink or a small serving of spirits", [
  "A few drinks at a party last night.", "회식에서 쐬주를 조금 했어요.", "Anoche fueron unas frías con los amigos.",
  "晚餐喝金牌一罐。", "Đi nhậu với bạn bè.", "Выпил сто граммов за компанию.",
]);
inBoth("plain water or a product without alcohol", [
  "I had alcohol-free beer.", "무알코올 맥주였어요.", "Solo cerveza sin alcohol.",
  "只喝無酒精啤酒。", "Hôm nay uống bia không cồn.", "Пил безалкогольное пиво.",
], "plain");
