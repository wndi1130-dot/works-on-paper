import assert from "node:assert/strict";
import { test } from "node:test";
import { original } from "../../site/sheet/hear.js";
import { confirmedMove } from "../../site/sheet/elsewhere.js";
import { alcoholLeft } from "../../site/sheet/gaps.js";

for (const text of [
  "The generator was 10 feet from the door, then we moved it to 26 feet.",
  "발전기가 창문에서 3미터였는데 9미터로 옮겼어요.",
  "El generador estaba a 3 metros de la ventana, lo moví a 9 metros.",
  "發電機本來離窗3公尺，後來移到9公尺。",
  "Máy phát lúc đầu cách cửa 3 mét, giờ dời ra thành 9 mét.",
  "Генератор стоял в 3 метрах от окна, мы передвинули до 9 метров.",
]) test(`completed move | ${text}`, () => {
  const { f, amounts } = original(text);
  assert.equal(confirmedMove(f, amounts), true);
});
for (const text of [
  "The generator was 10 feet from the door, then we moved it to 26 feet from another door.",
  "The generator was 10 feet from the door, then we moved it to 26 feet from a tree.",
  "The generator was 10 feet from the door, then we moved it to 26 feet, or tried to.",
  "We only dreamed the generator was 10 feet from the door, then we moved it to 26 feet.",
  "We were told to move the generator from 10 feet from the door to 26 feet.",
  "The generator was 10 feet from my window, then we moved it to 26 feet from your window.",
  "They claim the generator was 10 feet from the door, then we moved it to 26 feet, but that is false.",
]) test(`uncertain move | ${text}`, () => {
  const { f, amounts } = original(text);
  assert.equal(confirmedMove(f, amounts), false);
});
for (const text of [
  "He had 1.5 liters of water today, no beer or wine",
  "물 1.2리터 마셨고 술은 안 마셨어요",
  "Tomó 1.5 litros de agua hoy, nada de alcohol",
  "今天喝了1.5公升的水，沒有喝酒",
  "Hôm nay uống 1,5 lít nước, không uống rượu bia",
  "Сегодня 1,5 литра воды, спиртного не было",
]) test(`direct denial | ${text}`, () => assert.equal(alcoholLeft(original(text).f), false));

for (const text of [
  "I drank 1.5 L. Yesterday, no beer.",
  "I had 1.5 L, no beer left.",
  "I had 1.5 L, no beer after dinner.",
  "I had 1.5 L, I haven't quit beer.",
  "I had 1.5 L, not counting beer.",
  "I had 1.5 L, without the beer.",
  "I had 1.5 L, I never stopped drinking wine.",
  "I had 1.5 L. No beer today, then a glass of wine.",
  "아직 술은 끊지 않았고 물 1.5리터만 세었어요.",
  "Tomé 1.5 L sin contar la cerveza.",
  "我喝了1.5公升，還沒戒酒。",
  "Hôm nay 1.5 lít, chưa có bia.",
  "Я не бросил пить пиво. Воды 1.5 л.",
]) test(`no denial for today | ${text}`, () => assert.equal(alcoholLeft(original(text).f), true));
