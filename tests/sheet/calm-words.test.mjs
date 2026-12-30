// A calm message, and then something that changes the amount, in six languages. Said in whole phrases, at different places, and with words nobody knows.
// Every phrase here can take the amount over the limit, so "not over" is always wrong. The labels come from the pieces and not from the reader.
import assert from "node:assert/strict";
import test from "node:test";
import { checkSaid } from "../../site/sheet/check.js";
import { home, now } from "./gate-cases.mjs";

/** opening, the message with N in it, comfort, and what changes it (its own clause) */
const forms = /** @type {const} */ ({
  en: { open: ["Hi.", "Hello nurse,", "Good evening.", "Mom is fine."], say: { sodium: ["Today I had N mg of sodium", "Dad ate N mg of sodium at lunch"], drinks: ["I drank N ml of water today", "She had N ml of tea this morning"] }, calm: ["Is that okay?", "Should I call?", "Thank you.", ""],
    change: ["Same at dinner", "I had that twice", "Dinner was identical", "I ate for two", "And that was only half of it", "Then I had seconds", "Refilled it at noon", "Not counting the rest", "Another one after work", "That is per person and I had both", "Each time I ate", "The next meal was just like it", "I left out dinner", "The bigger one is on top of that", "Ditto tonight", "Double that by now", "It was the smaller half", "I finished his as well", "Except the soup", "Again at night"] },
  ko: { open: ["안녕하세요.", "간호사님,", "엄마는 괜찮아요."], say: { sodium: ["오늘 나트륨 Nmg 먹었어요", "아빠가 점심에 나트륨 Nmg 드셨어요"], drinks: ["오늘 물 Nml 마셨어요", "아침에 차 Nml 마셨어요"] }, calm: ["괜찮나요?", "전화해야 하나요?", "감사합니다.", ""],
    change: ["저녁도 똑같이 먹었어요", "두 번 그랬어요", "그게 절반이에요", "나머지도 다 먹었어요", "저녁에 또 그만큼", "국물은 빼고요", "한 번 더요", "각각 그만큼이에요", "매 끼 그래요", "남편 것도요", "곱빼기였어요", "리필했어요", "그리고 저녁은 따로예요", "밤에도 비슷했어요", "두 배쯤 돼요", "1인분이고 2인분 먹었어요"] },
  es: { open: ["Hola.", "Buenas tardes,", "Mi mamá está bien."], say: { sodium: ["Hoy comí N mg de sodio", "Papá comió N mg de sodio en el almuerzo"], drinks: ["Hoy tomé N ml de agua", "Ella tomó N ml de té en la mañana"] }, calm: ["¿Está bien?", "¿Debo llamar?", "Gracias.", ""],
    change: ["Lo mismo en la cena", "Dos veces", "Y era la mitad", "La cena fue igual", "Luego repetí", "Sin contar la sopa", "Cada vez", "Otra vez en la noche", "Me comí el resto también", "Es por porción y comí dos", "Rellené la jarra", "El doble ya", "Aparte la cena", "Otro tanto después", "Y la otra mitad", "Menos la cena"] },
  zh: { open: ["你好。", "護理師您好，", "媽媽還好。"], say: { sodium: ["今天吃了N毫克的鈉", "爸爸午餐吃了N毫克的鈉"], drinks: ["今天喝了N毫升的水", "早上喝了N毫升的茶"] }, calm: ["可以嗎？", "要打電話嗎？", "謝謝。", ""],
    change: ["晚餐也一樣", "吃了兩次", "那是一半", "晚上又是這樣", "剩下的也吃了", "不含湯", "每餐都這樣", "再來一份", "先生的那份也吃了", "兩倍了", "各一份", "晚餐另外算", "後來又續杯", "沒算晚餐", "整包是兩份", "晚上差不多一樣多"] },
  vi: { open: ["Xin chào.", "Chào chị,", "Mẹ tôi khỏe."], say: { sodium: ["Hôm nay tôi ăn N mg natri", "Bố ăn N mg natri bữa trưa"], drinks: ["Hôm nay tôi uống N ml nước", "Sáng nay bà uống N ml trà"] }, calm: ["Có sao không?", "Có cần gọi không?", "Cảm ơn.", ""],
    change: ["Tối cũng vậy", "Hai lần", "Đó là một nửa", "Tối y như thế", "Ăn luôn phần còn lại", "Chưa tính canh", "Mỗi bữa đều vậy", "Lại thêm phần nữa", "Uống tiếp bình khác", "Gấp đôi rồi", "Mỗi người một phần tôi ăn hai", "Chiều rót đầy lại", "Tối ăn giống trưa", "Trừ bữa tối", "Của chồng tôi ăn luôn", "Còn bữa tối riêng"] },
  ru: { open: ["Здравствуйте.", "Добрый вечер,", "Мама в порядке."], say: { sodium: ["Сегодня я съела N мг натрия", "Папа съел N мг натрия на обед"], drinks: ["Сегодня я выпил N мл воды", "Она выпила N мл чая утром"] }, calm: ["Это нормально?", "Нужно звонить?", "Спасибо.", ""],
    change: ["Ужин такой же", "Два раза", "Это половина", "Вечером снова", "И остаток тоже", "Не считая супа", "Каждый раз", "Потом добавка", "Порцию мужа тоже", "Вдвое больше уже", "Это на человека а я за двоих", "Кувшин наполнила заново", "Ужин отдельно", "Вечером столько же", "Кроме ужина", "Ещё одну потом"] },
});

for (const seed of [20270109, 411]) test(`a phrase that changes the amount, and words nobody knows · seed ${seed}`, (t) => {
  let state = seed; const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32), pick = (/** @type {readonly any[]} */ all) => all[Math.floor(random() * all.length)];
  const made = () => Array.from({ length: 3 }, () => pick(["br", "zv", "kl", "gr", "pl", "vr"]) + pick(["o", "u", "a", "i"])).join("") + pick(["x", "m", "rt"]);
  /** @type {string[]} */ const wrong = []; let asked = 0;
  for (const [lang, form] of Object.entries(forms)) for (let i = 0; i < 60; i++) {
    const what = pick(["sodium", "drinks"]), n = 1010 + Math.floor(random() * 90) * 10, said = pick(form.say[/** @type {"sodium"} */ (what)]).replace("N", String(n)), stop = lang === "zh" ? "。" : ". ";
    // The phrase behind the number, in the same sentence, or before it. Every third time two or three words that are none.
    const change = i % 3 === 2 ? `${made()} ${made()}${random() < 0.4 ? ` ${made()}` : ""}` : pick(form.change), where = random();
    const text = [pick(form.open), where < 0.55 ? `${said}${stop}${change}${stop}` : where < 0.85 ? `${said}, ${change}${stop}` : i % 3 === 2 ? `${change}${stop}${said}${stop}` : `${said}${stop}${pick(form.calm)} ${change}${stop}`, pick(form.calm)].join(" ").trim();
    const r = checkSaid(home, what, { said: text, now }); asked++;
    if (r.ok && !r.passed && r.word !== "unsure") wrong.push(`${lang} | ${text}`);
  }
  t.diagnostic(`${asked} asked, ${wrong.length} wrong`); assert.deepEqual(wrong, []);
});

test("the calm messages alone keep their answer", () => {
  /** @type {string[]} */ const lost = [];
  for (const [lang, form] of Object.entries(forms)) for (const what of /** @type {const} */ (["sodium", "drinks"])) for (const say of form.say[what]) for (const open of form.open) for (const calm of form.calm) {
    const text = `${open} ${say.replace("N", "1200")}${lang === "zh" ? "。" : "."} ${calm}`.trim(), r = checkSaid(home, what, { said: text, now });
    if (!r.ok || r.passed || r.word === "unsure") lost.push(text);
  }
  assert.deepEqual(lost, []);
});
