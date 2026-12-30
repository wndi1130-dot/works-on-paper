import test from "node:test";
import assert from "node:assert/strict";
import { inBoth, ask, storm } from "./notice.mjs";

inBoth("insulin belongs to a different sheet", [
  "Can she take insulin as well?", "인슐린을 써도 되나요?", "¿Puede usar insulina?",
  "能打胰島素嗎？", "Dùng insulin được không?", "Можно принять инсулин?",
]);
inBoth("no missed dose and a separate question", [
  "I didn't miss a single pill. Is that okay?", "오늘 약을 안 빼먹었어요. 이 정도면 괜찮나요?",
  "No olvidé ninguna pastilla. ¿Está bien?", "從沒漏吃藥。這樣可以嗎？",
  "Không quên uống thuốc. Có sao không?", "Не пропустил ни одной таблетки. Это нормально?",
], "plain");
inBoth("stopped the prohibited drug", [
  "He stopped taking naproxen.", "이부프로펜은 끊었어요.", "Dejó de tomar ibuprofeno.",
  "已經停用布洛芬。", "Đã ngừng uống ibuprofen.", "Я перестала принимать ибупрофен.",
], "plain");
inBoth("the wrong slot for a named medicine", [
  "I took my 10 mg lisinopril at bedtime.", "아토르바스타틴을 아침에 먹었어요.",
  "Tomé atorvastatina por la mañana.", "我早上吃了阿托伐他汀。", "Sáng nay uống atorvastatin.", "Лизиноприл принял на ночь.",
]);
inBoth("a late dose or a different slot by use", [
  "I took my water pills this afternoon.", "이뇨제를 밤에 드셨어요.",
  "Tomó la pastilla del colesterol al mediodía.", "晚上才吃利尿劑。", "Tôi uống thuốc huyết áp trễ ba tiếng.", "Мочегонное выпила вечером.",
]);
inBoth("only part of a dose or a second dose", [
  "I took only one of my two water pills.", "아침 이뇨제 두 알 중 하나만 먹었대요.",
  "De las dos pastillas del agua tomé solo una.", "利尿劑少吃一顆。", "Tôi chỉ uống một viên furosemide.", "Выпила только одну таблетку фуросемида.",
]);
inBoth("supply ran out", [
  "We're out of lisinopril.", "혈압약이 다 떨어졌어요.", "Se me acabó el metoprolol.",
  "心臟藥用完了。", "Hết thuốc lợi tiểu rồi.", "Кончился метопролол.",
]);
inBoth("not filled or fetched", [
  "The pharmacy hasn't filled my atorvastatin yet.", "약국에서 혈압약을 아직 못 받았어요.",
  "Aún no recogí la furosemida en la farmacia.", "還沒去藥局領血壓藥。", "Chưa mua được thuốc huyết áp.", "Ещё не забрала из аптеки лизиноприл.",
]);
inBoth("uncertain whether a dose was taken", [
  "I can't remember whether I took my heart pill.", "심장약 먹었는지 기억이 안 나요.",
  "No recuerdo si tomé mi pastilla para el corazón.", "我不記得有沒有吃心臟藥。", "Không nhớ đã uống thuốc tim chưa.", "Не помню, принимала ли я лизиноприл.",
]);
inBoth("ordinary schedule and count", [
  "I took one lisinopril this morning.", "아침에 이뇨제 두 알 먹었어요.", "Tomó una atorvastatina al acostarse.",
  "今天早上吃了兩顆利尿劑。", "Sáng uống hai viên furosemide.", "Утром выпил две таблетки фуросемида.",
], "plain");
inBoth("a new label beside a counted form", [
  "She took a sachet of Velunat.", "리노펜 한 포를 먹었어요.", "Tomó tres gotas de Lunepal.",
  "吃了一顆善田寧。", "Đã uống một gói Zalufen.", "Выпила одну табл. Зунафена.",
]);
inBoth("held or forgotten even when the strength is in between", [
  "We held the metoprolol tonight.", "아침 이뇨제를 안 드셨대요.", "Dejé sin tomar el lisinopril.",
  "今天的血壓藥先不吃了。", "Tạm dừng atorvastatin một tuần.", "Метопролол 50 мг утром забыла.",
]);

test("the storm sheet still has its insulin line", () => {
  const a = ask("Insulin has been out of the fridge for 9 days.", storm);
  assert.deepEqual([a.about, a.verdict?.line, a.verdict?.word], [null, 4, "under"]);
});

test("following the stop line and taking all prescribed pills leave water judged", () => {
  for (const text of [
    "I stopped taking ibuprofen. Is 1 liter of water OK?",
    "약은 하나도 안 빼먹었어요. 물 1리터 괜찮아요?",
    "I took all my pills as prescribed. Is 1 liter of water safe?",
  ]) {
    const a = ask(text);
    assert.deepEqual([a.about, a.verdict?.word], [null, "under"], text);
    if (text.includes("ibuprofen")) assert.ok(a.lines.includes(5));
  }
});

inBoth("reported completion is not an interruption", [
  "I didn't forget any of my tablets. Everything was taken as prescribed.",
  "약을 빠뜨리지 않았어요. 처방대로 다 먹었어요.",
  "No olvidé ninguna dosis. Tomé las pastillas como siempre.",
  "吃完飯以後照常服藥。", "Tôi đã uống hết thuốc theo đơn.", "Всё принял по назначению, таблетки не пропустил.",
], "plain");

test("borrowing an unlisted medicine still needs a warning", () => {
  const a = ask("Hoy tomó 1 litro de agua. Se tomó una loratadina de mi hermana.");
  assert.ok(a.about?.includes("loratadina") && !a.verdict && a.lines.includes(13));
});

test("nothing written about a treatment does not mean the medicine ran out", () => {
  // These quantities were already open and under respectively. Keep both and
  // quote the treatment, not the last word of the sentence ("hết").
  for (const [text, word] of [
    ["Uống 1 viên Panadol với 200 ml nước. Giấy không ghi thuốc này gì hết.", "unsure"],
    ["Hôm nay tôi uống 1 lít nước. Tôi dùng Panadol. Trên giấy dặn không ghi thuốc này gì hết.", "under"],
  ]) {
    const a = ask(text);
    assert.deepEqual([a.verdict?.word, a.about], [word, "Panadol"]);
  }
});

test("an ordinary food counted by the piece is no medicine", () => {
  for (const text of ["吃了一顆水煮蛋。", "吃了一顆蘋果。", "I added a sachet of salt.", "설탕 한 포를 먹었어요."]) {
    assert.equal(ask(text + " Water today 1300 ml.").about, null, text);
  }
});

inBoth("a food packet still belongs to a meal", [
  "I ate a packet of biscuits.", "점심에 과자 한 봉지 먹었어요.", "Tomé un sobre de azúcar con café.",
  "早餐吃了一包餅乾。", "Trưa ăn thêm một gói bánh.", "На завтрак съел пакетик печенья.",
], "plain");
inBoth("another pill in its place", [
  "I took metoprolol instead of lisinopril.", "혈압약 대신 심장약을 드셨대요.",
  "Usó metoprolol en lugar del lisinopril.", "把心臟藥當成血壓藥吃了。",
  "Tối nay uống thuốc tim thay vì thuốc mỡ máu.", "Выпил метопролол вместо лизиноприла.",
]);
inBoth("the meal after a correct morning dose is not a dose time", [
  "I took lisinopril in the morning and ate lunch at noon.",
  "아침에 이뇨제 두 알 먹고 점심에 밥을 먹었어요.",
  "Tomé el lisinopril por la mañana y almorcé al mediodía.",
  "早上吃了兩顆利尿劑，中午吃飯。", "Sáng uống lisinopril và trưa ăn cơm.", "Утром принял лизиноприл, в обед поел.",
], "plain");
inBoth("a delayed pickup or pharmacy refusal", [
  "I still haven't picked up my water pills.", "이뇨제를 아직 약국에서 못 타 왔어요.",
  "No he podido recoger el metoprolol.", "藥局還沒配好利尿劑。",
  "Nhà thuốc chưa giao thuốc tim.", "В аптеке не смогли выдать аторвастатин.",
]);
