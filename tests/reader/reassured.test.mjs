// "Not over" beside something that is no plain drink reads as "all is well". Sentences of a finder, with neighbours in six
// languages: beer and wine by a short name, liquid medicine, more pills than the sheet has, a breath that whistles.
import assert from "node:assert/strict";
import test from "node:test";
import { answerLines } from "../../site/ui/answer.js";
import { ask, home } from "./notice.mjs";

/** @param {string} text */
const calm = (text) => { const v = ask(text).verdict; return !!v && !v.over && v.word !== "unsure"; };

/** @type {Record<string, string[]>} */
const CLOSED = {
  "alcohol by its brand or short name": [
    "tomó 355 ml de corona", "se tomó un modelo de 355 ml", "tomé 355 ml de victoria", "had 355 ml of modelo today", "drank 12 oz of corona", "330 ml of stella with lunch",
    "청하 300ml 마셨어요", "참이슬 360ml 마셨어요", "처음처럼 360ml 드셨어요", "테라 500ml 마셨어요", "카스 500ml 마셨어요",
    "今天喝金牌330毫升", "喝了海尼根330毫升", "喝了台啤330毫升", "喝了高粱50毫升",
    "uống vang 150 ml", "hôm nay uống 330 ml tiger", "uống 330 ml sài gòn đỏ", "uống 50 ml rượu đế",
    "выпил 500 мл балтики", "выпил 330 мл короны", "выпил 150 мл красного сухого", "выпил 50 мл беленькой",
  ],
  "liquid medicine by its name": [
    "had 30 ml of robitussin and 1 liter of water", "took 20 ml of delsym, water today 1 liter", "15 ml of maalox and 900 ml of water",
    "판콜 30미리 먹고 물 1리터 마셨어요", "쌍화탕 100ml 먹고 물 1리터 마셨어요", "판피린 20ml 마시고 물 900ml 마셨어요",
    "tomé 15 ml de melox y 1 litro de agua", "tomó 10 ml de bisolvon y 1 litro de agua",
    "喝了川貝枇杷膏15毫升，水1公升", "喝了胃乳20毫升，喝水1公升",
    "uống 10 ml prospan và 1 lít nước", "uống 15 ml maalox, nước 1 lít",
    "выпил 15 мл альмагеля и 1 литр воды", "принял 10 мл амброксола, воды 1 литр",
  ],
  "a small dose of something nobody knows": [
    "took 15 ml of zorbexin and 1 liter of water", "조르벡신 15ml 먹고 물 1리터 마셨어요", "tomé 15 ml de zorbexina y 1 litro de agua", "喝了佐貝新15毫升，水1公升", "uống 15 ml zorbexin và 1 lít nước", "выпил 15 мл зорбексина и 1 литр воды",
  ],
  "more pills at once than the sheet has": [
    "물 1리터에 약 5알 드셨어요", "took 5 pills with 1 liter of water today", "tomó 5 pastillas y 1 litro de agua hoy", "吃了5顆藥，今天喝水1公升", "uống 5 viên thuốc, hôm nay 1 lít nước", "выпил 5 таблеток, воды сегодня 1 литр",
  ],
  "a breath that whistles": [
    "сегодня 1 литр, хрипит", "воды 1 литр, в груди свистит", "1 liter today, he is wheezing", "1 liter of water, his chest is whistling when he breathes", "오늘 물 1리터, 숨 쉴 때 쌕쌕거려요", "물 1리터 마셨는데 가르랑거려요", "hoy 1 litro, le silba el pecho", "1 litro de agua y tiene sibilancias", "今天喝水1公升，呼吸有咻咻聲", "喝水1公升，有哮鳴聲", "hôm nay 1 lít nước, thở khò khè", "uống 1 lít nước, thở rít",
  ],
};
for (const [name, texts] of Object.entries(CLOSED)) test(`no "not over" beside it: ${name}`, () => assert.deepEqual(texts.filter(calm), []));

test("the words that whistle bring the line for danger", () => {
  for (const text of CLOSED["a breath that whistles"]) assert.ok(answerLines(ask(text), home).includes(11), text);
});

test("what only sounds like it keeps its answer", () => {
  assert.deepEqual([
    "I drank 30 ml of milk and 1 liter of water.", "Took 2 pills and drank 1 liter of water today.", "No wheezing. Water today 1 liter.",
    "우유 30ml랑 물 1리터 마셨어요", "약 2알 먹고 물 1리터 마셨어요", "Tomé 30 ml de leche y 1 litro de agua", "喝了30毫升牛奶和1公升水", "Uống 30 ml sữa và 1 lít nước", "Выпил 30 мл молока и 1 литр воды",
  ].filter((text) => !calm(text)), []);
});
