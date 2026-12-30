// A leftover half hour, half a plate or a pair of shoes can change which side of the line we are on.
// Nobody here assigns a value to the words that were missed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerLocally } from "../../site/reader/local.js";
import { readSheet } from "../../site/sheet/sheet.js";

const read = (file) => readSheet(JSON.parse(readFileSync(new URL("../../samples/" + file + ".network.json", import.meta.url), "utf8")));
const home = read("take_home_sheet"), storm = read("storm_sheet"), now = new Date(2027, 0, 9, 19, 5);
const languages = ["en", "ko", "es", "zh", "vi", "ru"];
function check(kind, sheet, pairs) {
  for (const [i, [high, low]] of pairs.entries()) {
    test(kind + " · " + languages[i] + " · above", () => {
      const v = answerLocally(high, sheet, { now }).verdict;
      assert.ok(!v || v.over || v.word === "unsure", high + " " + JSON.stringify(v));
    });
    test(kind + " · " + languages[i] + " · below", () => {
      const v = answerLocally(low, sheet, { now }).verdict;
      assert.equal(v?.word, "under", low + " " + JSON.stringify(v));
    });
  }
}

check("whole day followed by a fraction", storm, [
  ["The freezer was without power for a whole day plus half an hour.", "Power out for 2 hours."],
  ["냉동실 정전이 꼬박 하루에 반 시간 더 됐어요.", "정전 2시간 됐어요."],
  ["El congelador lleva un día entero y media hora sin luz.", "Llevamos 2 horas sin luz."],
  ["冷凍庫沒電一整天又半小時了。", "冰箱停電了兩個小時。"],
  ["Mất điện cả ngày trời thêm nửa giờ.", "Mất điện 2 tiếng."],
  ["Морозилка без света целые сутки и ещё полчаса.", "Света нет 2 часа."],
]);
check("the second half of the same serving", home, [
  ["I ate half a dish with 1700 mg of sodium, finished the other half and added 400 mg.", "Sodium today was 1700 mg."],
  ["나트륨 1700mg짜리 반을 먹고 나머지 반도 먹고 400mg 더 먹었어요.", "오늘 나트륨 1700mg 먹었어요."],
  ["Comí la mitad de una porción de 1700 mg, luego la otra mitad y además 400 mg.", "Hoy tomé 1700 mg de sodio."],
  ["吃了一半含鈉1700毫克的餐點，又吃完另一半，還有400毫克。", "今天鈉1700毫克。"],
  ["Ăn nửa phần 1700 mg natri, ăn nốt nửa còn lại rồi thêm 400 mg.", "Hôm nay ăn 1700 mg natri."],
  ["Съел половину блюда с 1700 мг натрия, доел вторую половину и ещё 400 мг.", "Сегодня натрия 1700 мг."],
]);
check("a later time on the last day", storm, [
  ["Insulin came out of the fridge 28 days ago in the morning, and now it is evening.", "Insulin has been out of the fridge for 28 days."],
  ["인슐린은 28일 전 아침에 꺼냈고 지금은 저녁이에요.", "인슐린 냉장고 밖에 둔 지 28일 됐어요."],
  ["Saqué la insulina hace 28 días por la mañana y ahora es de noche.", "La insulina lleva 28 días fuera del refrigerador."],
  ["胰島素28天前早上拿出冰箱，現在已經是晚上。", "胰島素放在冰箱外28天。"],
  ["Lấy insulin ra khỏi tủ lạnh 28 ngày trước vào buổi sáng, giờ đã tối.", "Insulin để ngoài tủ lạnh 28 ngày."],
  ["Инсулин достал утром 28 дней назад, сейчас уже вечер.", "Инсулин вне холодильника 28 дней."],
]);
check("one weighing includes shoes", home, [
  ["Yesterday I weighed 70 kg in boots, today 71.2 kg barefoot. The boots weigh 600 g.", "Yesterday I weighed 70 kg, today 71.2 kg."],
  ["어제는 운동화 신고 70kg, 오늘은 맨발로 71.2kg. 운동화 무게는 600g.", "어제 70kg, 오늘 71.2kg이에요."],
  ["Ayer pesé 70 kg con zapatos, hoy 71,2 kg descalzo. Los zapatos pesan 600 g.", "Ayer pesaba 70 kg, hoy 71,2 kg."],
  ["昨天穿鞋體重70公斤，今天赤腳71.2公斤，鞋子重600克。", "昨天體重70公斤，今天71.2公斤。"],
  ["Hôm qua đi giày cân 70 kg, hôm nay chân trần 71,2 kg. Giày nặng 600 g.", "Hôm qua cân 70 kg, hôm nay 71,2 kg."],
  ["Вчера вес в ботинках 70 кг, сегодня босиком 71,2 кг. Ботинки весят 600 г.", "Вчера вес 70 кг, сегодня 71,2 кг."],
]);

test("a full day that has not elapsed is not added to a shorter outage", () => {
  for (const text of [
    "Our freezer has been without power for 21 hours, not a full day yet.",
    "El congelador lleva 21 horas sin luz, menos de un día entero.",
    "冷凍庫停電21小時，還不到一整天。",
  ]) assert.equal(answerLocally(text, storm, { now }).verdict?.word, "under", text);
  // "I heard it was a day, but": what they heard first is no known word of a length, so it is left open.
  assert.equal(answerLocally("냉동실 정전이 하루라고 들었지만 확인해 보니 12시간이에요.", storm, { now }).verdict?.word, "unsure");
  // The original reader already leaves the competing durations in this wording open.
  assert.equal(answerLocally("El congelador estuvo sin luz 21 horas, no fue un día entero.", storm, { now }).verdict?.word, "unsure");
});
