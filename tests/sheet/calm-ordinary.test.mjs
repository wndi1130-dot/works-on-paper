// Ordinary messages that the calm words and the gate once closed for nothing, and their neighbours that have to stay open.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hearSheet } from "../../site/reader/local.js";
import { readSheet } from "../../site/sheet/sheet.js";

const read = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: read("take_home_sheet"), s: read("storm_sheet") }), now = new Date("2027-01-10T19:00:00");
const answer = (/** @type {string} */ on, /** @type {string} */ said) => { const { verdict } = hearSheet(said, sheets[on], { now }).answer; return !verdict || verdict.word === "unsure" ? "open" : verdict.over ? "over" : "not"; };
/** @param {string} name @param {[string, "not" | "open" | "over", string][]} rows */
const all = (name, rows) => test(name, () => assert.deepEqual(rows.flatMap(([on, want, said]) => { const got = answer(on, said); return got === want ? [] : [`${got} instead of ${want}: ${said}`]; }), []));

all("a sum told after its parts is their sum, when the arithmetic is right", [
  ["t", "not", "I drank 600 ml of water and 700 ml of tea, 1300 ml in total."],
  ["t", "not", "Water 1330 ml, soup 360 ml, that makes 1690 ml today"],
  ["t", "not", "Agua 950 ml, sopa 340 ml, en total son 1290 ml hoy"],
  ["t", "not", "물 410ml에 국 1050ml, 합치면 오늘 1460ml예요"],
  ["t", "not", "水 830 毫升，湯 310 毫升，今天加起來 1140 毫升"],
  ["t", "not", "Nước 710 ml, canh 980 ml, tổng cộng hôm nay 1690 ml"],
  ["t", "not", "Вода 570 мл, суп 1300 мл, всего сегодня 1870 мл"],
  // Something named for the first time right before the total has that number for itself.
  ["t", "open", "Orange juice 500 ml, tea 700 ml, water in total 1200 ml"],
  // The arithmetic is wrong, so it is no sum, and all of it is added up.
  ["t", "over", "Water 700 ml, soup 600 ml, that makes 1200 ml today"],
]);
all("one bowl that is asked about is one bowl", [
  ["t", "not", "국 한 그릇에 나트륨 800mg인데 먹어도 돼요?"],
  ["t", "open", "국 한 그릇에 나트륨 800mg인데 여러 그릇 먹었어요"],
]);
all("what was not drunk, or is in the number already, changes nothing", [
  ["t", "not", "I had 1.2 liters today, no coffee."],
  ["t", "not", "오늘 1.2리터 마셨어요. 커피는 안 마셨어요."],
  ["t", "not", "Hoy tomé 1.2 litros, nada de café."],
  ["t", "not", "今天喝了1.2公升，沒喝咖啡。"],
  ["t", "not", "Hôm nay uống 1,2 lít, không uống cà phê."],
  ["t", "not", "Сегодня выпила 1,2 литра, кофе не пила."],
  ["t", "open", "I had 1.2 liters today, not counting coffee."],
  ["t", "open", "오늘 1.2리터 마셨어요. 커피는 빼고요."],
  ["t", "open", "Without the soup it was 900 mg of sodium."],
]);
all("a pill has no salt in it, a day's gain is not a gain a day", [
  ["t", "not", "I had 900 mg of sodium today and took my heart pill at 9."],
  ["t", "not", "오늘 나트륨 900mg 먹었고 혈압약을 먹었어요."],
  ["t", "open", "He gained 2 pounds a day."],
]);
all("a number that belongs to something else", [
  ["t", "not", "I drank 1.6 liters today and went to the bathroom 7 times."],
  ["t", "not", "오늘 물 1.5리터 마셨고 화장실은 8번 갔어요."],
  ["t", "not", "我孫子七歲，坐307號公車來，我今天喝了一公升水，可以嗎？"],
  ["t", "open", "I drank 1.6 liters today, 7 times."],
  ["t", "over", "Hoy tomé 1.5 litros, 8 veces."],
]);
all("a couple of cups are counted, and several are not known", [
  ["t", "not", "물 한 컵이 300ml인데 두어 컵 마셨어요"],
  ["t", "open", "물 한 컵이 300ml인데 여러 컵 마셨어요"],
  ["t", "open", "A cup is 300 ml and I drank several cups"],
]);
all("a person's father is not three", [["t", "not", "Hôm nay ba tôi uống 1,2 lít nước."]]);
// Asked on 10 January 2027. The 31 of a date is no length of time, and the day it was taken out is what counts.
all("a date is no length of time", [
  ["s", "not", "I took my insulin out of the fridge on December 31. Can I still use it?"],
  ["s", "not", "인슐린이 12월 31일부터 냉장고 밖에 있었어요. 써도 되나요?"],
  ["s", "not", "Saqué la insulina del refri el 31 de diciembre y sigue en la cocina, ¿la puedo usar?"],
  ["s", "not", "胰島素從12月31日就放在冰箱外面，還能用嗎？"],
  ["s", "not", "Tôi lấy insulin ra khỏi tủ lạnh ngày 30 tháng 12, để trên bàn tới giờ, còn dùng được không?"],
  ["s", "not", "Инсулин лежит без холодильника с 30 декабря. Ещё годится?"],
  ["s", "over", "Tôi lấy insulin ra khỏi tủ lạnh ngày 1 tháng 12, để trên bàn tới giờ, còn dùng được không?"],
  ["s", "over", "인슐린이 31일 동안 냉장고 밖에 있었어요."],
]);
all("the one of 'cada uno' is no liter", [
  ["t", "not", "Tomé 0.5 litros de té en la mañana, luego tomé 3 vasos de café de 250 ml cada uno."],
  ["t", "over", "Tomé 1.5 litros de té en la mañana, luego tomé 3 vasos de café de 250 ml cada uno."],
]);
all("somebody who does not drink alcohol at all", [
  ["t", "not", "He drank 1 liter of water and hasn't touched alcohol in years"],
  ["t", "not", "오늘 물 1리터 마셨고 술은 입에도 안 댔어요"],
  ["t", "not", "Hoy tomé 1 litro de agua, no pruebo el alcohol desde hace años"],
  ["t", "not", "今天喝了1公升水，沒有喝酒"],
  ["t", "not", "Hôm nay uống 1 lít nước, không đụng tới rượu"],
  ["t", "not", "Сегодня 1,5 литра воды, спиртного не было"],
  ["t", "open", "He drank 1 liter of water and hasn't touched the soup yet, he will have it"],
  ["t", "open", "He drank 1 liter of water and a beer, he hasn't had one in years"],
]);
all("a complaint they do not have, and the medicine the sheet told them to stop", [
  ["t", "not", "No chest pain. Water today 1300 ml."], ["t", "not", "가슴 통증은 없어요. 오늘 물 1300 ml."], ["t", "not", "Sin dolor de pecho. Hoy 1300 ml de agua."],
  ["t", "not", "沒有胸痛。今天水1300毫升。"], ["t", "not", "Không đau ngực. Hôm nay 1300 ml nước."], ["t", "not", "Боли в груди нет. Сегодня 1300 мл воды."],
  ["t", "not", "I stopped taking ibuprofen. Is 1 liter of water OK?"], ["t", "not", "이부프로펜은 끊었어요. 물 1리터 괜찮아요?"], ["t", "not", "Dejé de tomar ibuprofeno. ¿Está bien 1 litro de agua?"],
  ["t", "open", "I stopped counting. Is 1 liter of water OK?"],
]);
all("once more is one more, and two times is twice as much", [
  ["t", "open", "나트륨 900mg 한 번 더 먹었어요"], ["t", "open", "Comí 900 mg de sodio, otra vez"], ["t", "open", "Съел 900 мг натрия, ещё раз"], ["t", "open", "I had 900 mg of sodium, one more time"],
  ["t", "open", "어제보다 2파운드 두 번 늘었어요"], ["t", "open", "어제보다 2파운드 2회 늘었어요"], ["s", "open", "정전이 3시간 2회 있었어요"], ["s", "open", "Se fue la luz 3 horas y por la noche otra vez"], ["s", "open", "The power was out for 3 hours one more time today"],
  ["t", "open", "Comí 900 mg de sodio más"],
  // What a rule multiplied, or put on top, is in the count.
  ["t", "not", "나트륨 900mg 두 번 먹었어요"], ["t", "not", "물 1리터 마시고 저녁에 500ml 더 마셨어요"], ["t", "not", "Tomé 1 litro y en la noche tomé 460 ml más"],
]);
all("still nothing: up to now, where a time of the clock was told", [
  ["s", "open", "The power was out for 3 hours, still nothing"],
  ["s", "not", "The power went out at 5:30 pm today, still nothing. Is the milk in the fridge ok?"],
  ["s", "not", "Se fue la luz a las 5 de la tarde y todavía no vuelve. ¿Sirve la leche?"],
]);
all("is the food still good, asked in Russian", [
  ["s", "not", "Света не было 5 часов. Продукты в морозилке ещё годятся?"], ["s", "not", "Света не было 3 часа. Молоко в холодильнике ещё годится?"],
  ["s", "open", "Света не было 5 часов, и ещё раз. Продукты в морозилке ещё годятся?"],
]);

test("the same sentence with another number takes the place of the first, and another place does not", () => {
  const after = (/** @type {string} */ before, /** @type {string} */ said) => hearSheet(said, sheets.s, { now, before }).answer.verdict?.word;
  assert.equal(after("the generator is 10 feet from the door", "the generator is 25 feet from the door"), "notShort");
  assert.equal(after("El generador está a 3 metros de la puerta", "El generador está a 8 metros de la puerta"), "notShort");
  assert.equal(after("발전기는 문에서 3미터예요", "발전기는 문에서 8미터예요"), "notShort");
  assert.notEqual(after("the generator is 10 feet from the door", "the generator is 25 feet from the window"), "notShort");
  assert.notEqual(after("the generator is 10 feet from the door", "the generator is 25 feet from the garage door"), "notShort");
});

all("a pill of the sheet changes no amount of water, and one that is not on it leaves the count open", [
  ["t", "not", "He had 1 liter of water today and took his furosemide"],
  ["t", "not", "오늘 물 1리터 마셨고 이뇨제 먹었어요"],
  ["t", "not", "Сегодня выпил 1 литр воды и принял фуросемид"],
  ["t", "open", "He had 1 liter of water today and took Tylenol"],
  ["t", "open", "媽今天有吃普拿疼一顆，她說頭痛。今天只喝白開水1.2公升。"],
  ["t", "open", "Bố lên 2 lb hôm nay, dưới 3 lb; bố vừa uống thuốc cảm."],
  ["t", "open", "He had 1 liter of water today and 10 ml of liquid Tylenol twice"],
  ["t", "over", "He had 1.9 liters of water today and an Alka-Seltzer in a glass"],
]);

test("a question before, that told no amount and nothing that was had, leaves the next one alone", () => {
  const after = (/** @type {string} */ before, /** @type {string} */ said) => { const v = hearSheet(said, sheets.t, { now, before }).answer.verdict; return !v || v.word === "unsure" ? "open" : v.over ? "over" : "not"; };
  for (const [before, said, want] of [
    ["Can he have a beer and grapefruit?", "Can he have a glass of water with dinner?", "not"],
    ["He missed his morning pills, should he take them now?", "He had 1 liter of water today", "not"],
    ["Can he take Zyrtec or something like it?", "She drank 1.2 liters of water today", "not"],
    ["¿Puede comer toronja?", "Hoy tomó 1 litro de agua", "not"],
    ["자몽 먹어도 돼요?", "오늘 물 1리터 마셨어요", "not"],
    ["可以吃葡萄柚嗎？", "今天喝了1公升水", "not"],
    ["Ăn bưởi được không?", "Hôm nay uống 1 lít nước", "not"],
    ["Можно ему грейпфрут?", "Сегодня выпил 1 литр воды", "not"],
    // What was had, or told with a number, still counts, and so does a second half.
    ["He had a big bowl of soup, is that ok?", "He had 1.8 liters of water today", "open"],
    ["Is it ok that he drank some tea?", "He had 1.8 liters of water today", "open"],
    ["He had two sodas. Can he have more?", "He had 1.8 liters of water today", "open"],
    ["국도 드셨는데 괜찮아요?", "오늘 물 1.8리터 마셨어요", "open"],
    ["湯也喝了，可以嗎？", "今天喝了1.8公升水", "open"],
    ["Can he have as much again as in the morning?", "1.2 liters", "open"],
    // Near the limit a drink that is asked about may be one that was had.
    ["How about the gatorade?", "He had 1.8 liters of water today", "open"],
    ["Can he have soup?", "He had 1 liter of water today", "not"],
  ]) assert.equal(after(before, said), want, `${before} || ${said}`);
});
