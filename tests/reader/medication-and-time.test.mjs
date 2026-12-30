// The printed slots, not a new clock schedule, are the source of the warning.
import test from "node:test";
import assert from "node:assert/strict";
import { inBoth, ask, home } from "./notice.mjs";
import { changedIn, strangerIn } from "../../site/reader/silent.js";

inBoth("a box name with a clearly different time of day", [
  "I took my Lasix at 8 pm.", "라식스를 저녁에 먹었어요.", "Tomé Lipitor con el desayuno.",
  "早上服用了立普妥。", "Tôi uống Lipitor buổi sáng.", "Принял лазикс на ночь.",
]);
inBoth("the supply that ran out was not the medication", [
  "I took my pills as prescribed but ran out of coffee.",
  "약은 잘 먹었고 생수만 다 떨어졌어요.", "Tomé las pastillas como siempre pero se acabó el café.",
  "早上照常吃藥，家裡的水用完了。", "Uống đủ thuốc theo toa nhưng đã hết sữa.", "Всё принял как назначено, закончилась вода.",
], "plain");
inBoth("a previously unseen name after a counter", [
  "She swallowed a caplet of Velnora.", "루나민 한 봉지 복용했어요.", "Tomé una cápsula llamada Velnora.",
  "服用了一顆瑞力安。", "Vừa uống hai giọt Velnora.", "Принял две капли Велноры.",
]);
inBoth("a denial limited by the clock", [
  "I haven't touched beer since 2 pm.", "오후 3시 이후로 술을 안 마셨어요.", "No he bebido cerveza desde las 15:00.",
  "下午三點以後就沒喝酒。", "Từ 14 giờ không uống bia.", "С 15:00 пива не пил.",
]);
inBoth("clear no-drinking statements still stand", [
  "He has not touched beer in a year.", "술 끊은 지 몇 년 됐어요.", "Nunca he tomado cerveza.",
  "我從不喝酒。", "Chưa bao giờ uống bia.", "Я никогда не пью пиво.",
], "plain");

test("the number in a strength is not a count of pills", () => {
  for (const text of [
    "I took one 10 mg lisinopril at breakfast.", "아침에 메토프롤롤 50mg 한 알 먹었어요.",
    "Al acostarme tomé una atorvastatina de 40 mg.", "早上吃了兩顆40毫克利尿劑。",
    "Sáng nay tôi uống một viên metoprolol 50 mg.", "Утром выпила таблетку лизиноприла 10 мг.",
  ]) assert.deepEqual([changedIn(text,home), strangerIn(text,home)], [null,null], text);
});

test("a limited denial must not quote the nearby glass of water as alcohol", () => {
  const a = ask("中午之後都沒喝酒了 水喝1公升");
  assert.ok(a.about?.includes("酒") && !a.about.includes("水"), a.about);
});

inBoth("a strength between the medicine and a changed tablet count", [
  "I took lisinopril 10 mg, two tablets together this morning.",
  "아침에 혈압약 10mg을 두 알 먹었어요.",
  "Tomé lisinopril de 10 mg, dos pastillas juntas.",
  "早上血壓藥10毫克吃了兩顆。", "Uống lisinopril 10 mg hai viên.", "Лизиноприл 10 мг принял две таблетки.",
]);

test("a count corrected after the label is a changed dose, not an unfamiliar name", () => {
  for (const [text, clue] of [
    ["이뇨제 두 알 먹어야 했는데 한 알만 먹었어요.", "한 알만"],
    ["심장약은 한 알인데 두 알을 드셨어요.", "두 알"],
  ]) {
    const changed = changedIn(text, home);
    assert.ok(changed?.includes(clue), text + " / " + changed);
    assert.equal(strangerIn(text, home), null, text);
  }
});

test("an interruption includes the named pill or the delayed interval", () => {
  for (const [text, detail] of [
    ["I ran out of metoprolol.", "metoprolol"], ["Se acabó el lisinopril.", "lisinopril"],
    ["Tôi uống thuốc huyết áp trễ 3 tiếng.", "3 tiếng"], ["혈압약을 아직 못 받았어요.", "혈압약"],
    ["Кончился метопролол.", "метопролол"], ["心臟藥用完了。", "心臟藥"],
  ]) {
    const quote = changedIn(text, home);
    assert.ok(quote?.includes(detail) && text.includes(quote), text + " / " + quote);
  }
});

inBoth("using the prohibited medicine in place of the prescribed one", [
  "He took ibuprofen instead of lisinopril.", "혈압약 대신 이부프로펜을 먹었어요.",
  "Tomé el ibuprofeno en vez del metoprolol.", "把布洛芬當成心臟藥吃了。",
  "Uống ibuprofen thay vì thuốc tim.", "Принял ибупрофен вместо метопролола.",
]);
inBoth("a medicine described by what it is for", [
  "I took the medicine for cholesterol at breakfast.", "고지혈증 약을 아침에 드셨어요.",
  "Tomó la medicina para la presión al acostarse.", "早上吃了降血脂藥。",
  "Uống thuốc hạ mỡ máu sáng nay.", "Принял лекарство от давления перед сном.",
]);
inBoth("the amount of water belongs to another action", [
  "I took my two water pills this morning. My tea was at lunch.",
  "이뇨제는 아침에 두 알 먹었고 점심에 물 한 잔 마셨어요.",
  "Tomé una pastilla de la presión por la mañana y agua con el almuerzo.",
  "早上吃兩顆利尿劑，晚上喝白開水。", "Sáng uống hai viên lợi tiểu, trưa uống nước.", "Утром принял лизиноприл, вечером выпил чай.",
], "plain");
inBoth("a stop order followed alongside a regular pill", [
  "I stopped taking ibuprofen and took lisinopril as printed.",
  "이부프로펜은 끊었고 아침에 혈압약 한 알 먹었어요.",
  "Dejó de tomar ibuprofeno y tomó una pastilla de lisinopril.",
  "停用布洛芬，早上照常吃血壓藥。", "Đã ngừng ibuprofen và uống thuốc tim như thường lệ.",
  "Перестала принимать ибупрофен и утром приняла лизиноприл.",
], "plain");
inBoth("two clearly separated scheduled pills are not a double dose", [
  "I took two metoprolol pills in all, one in the morning and one at bedtime.",
  "메토프롤롤 하루 총 두 알 먹었어요. 아침에 한 알, 자기 전에 한 알.",
  "Tomé dos metoprolol en total, una por la mañana y una al acostarme.",
  "今天共吃了兩顆美托洛爾，早上一顆，睡前一顆。",
  "Cả ngày uống hai viên metoprolol, sáng một viên và trước khi ngủ một viên.",
  "За день выпила две таблетки метопролола, одну утром и одну на ночь.",
], "plain");
inBoth("the two scheduled pills were both taken in the morning", [
  "I took two metoprolol pills in the morning.", "아침에 메토프롤롤 두 알 먹었어요.",
  "Tomé dos metoprolol por la mañana.", "早上吃了兩顆美托洛爾。",
  "Sáng nay uống hai viên metoprolol.", "Утром принял две таблетки метопролола.",
]);
