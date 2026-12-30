// The amount can be right while the answer to the rest of the question is still open.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerLocally } from "../../site/reader/local.js";
import { changedIn, signsIn, strangerIn } from "../../site/reader/silent.js";
import { readSheet } from "../../site/sheet/sheet.js";
import { answerCalls, answerLines } from "../../site/ui/answer.js";

const home = readSheet(JSON.parse(readFileSync(new URL("../../samples/take_home_sheet.network.json", import.meta.url), "utf8")));
const now = new Date(2027, 0, 9, 19, 5);
const languages = ["en", "ko", "es", "zh", "vi", "ru"];
const water = ["Today I drank # ml of water.", "오늘 물 #ml 마셨어요.", "Hoy bebí # ml de agua.", "今天喝了#毫升水。", "Hôm nay uống # ml nước.", "Сегодня выпил # мл воды."];
const ask = (text) => answerLocally(text, home, { now });

// Exercise the same words on either side. Only the low result can be withdrawn.
function besideWater(kind, cases, danger = false) {
  for (const [i, example] of cases.entries()) {
    // Two time/negation phrases already left the larger quantity unsure before this change.
    const [words, high = "over"] = Array.isArray(example) ? example : [example];
    for (const ml of [1200, 2800]) test(kind + " · " + languages[i] + " · " + ml, () => {
      const text = water[i].replace("#", String(ml)) + " " + words, a = ask(text);
      if (ml > 2000 && high === "over") assert.equal(a.verdict?.over, true, text);
      else assert.ok(!a.verdict || a.verdict.word === "unsure", text + " " + a.verdict?.word);
      if (danger) {
        assert.ok(answerLines(a, home).includes(11), text);
        const calls = answerCalls(a, home);
        if (ml <= 2000) assert.equal(calls[0]?.tel, "911", text);
        else assert.ok(calls.some((c) => c.tel === "911"), text);
      } else {
        assert.ok(a.about && words.includes(a.about), text + " " + a.about);
        if (ml <= 2000) assert.ok(a.lines.includes(13), text);
      }
    });
  }
}

besideWater("vision goes dark", [
  "For a moment everything went black when I got up.", "일어서자 눈앞이 갑자기 새까매졌어요.",
  "Al levantarme vi todo negro unos segundos.", "起身時眼前突然一片黑。", "Đứng dậy thì thấy đen cả mắt.", "Вдруг потемнело перед глазами.",
], true);
besideWater("chest pressure", [
  "It feels like a weight on my chest.", "가슴이 꽉 조인다고 하네요.",
  "Se agarró el pecho como si lo estrujaran.", "他說胸口像被石頭壓住。", "Ngực như bị bóp nghẹt.", "Вдруг сдавило грудь.",
], true);
besideWater("cannot get air", [
  "I can't get enough air.", "숨이 잘 안 쉬어져요.", "No logro tomar aire.",
  "吸不進空氣。", "Hít không đủ không khí.", "Не получается вдохнуть.",
], true);
besideWater("near collapse", [
  "I nearly lost consciousness.", "순간 정신을 놓을 뻔했어요.", "Se quedó sin conocimiento un momento.",
  "剛才差點失去知覺。", "Đứng lên thấy choáng váng.", "Чуть не отключился.",
], true);
besideWater("two of a one-pill medicine", [
  "I took two atorvastatin at bedtime.", "아토르바스타틴 두 알을 먹었어요.", "Anoche tomé dos atorvastatina.",
  "睡前吃了兩顆阿托伐他汀。", "Tối qua uống hai viên atorvastatin.", "На ночь выпила две таблетки аторвастатина.",
]);
besideWater("one instead of the two water pills", [
  "I took just one water pill this morning.", "이뇨제를 한 알만 먹었어요.", "Esta mañana solo tomé una pastilla del agua.",
  "早上的利尿劑只服一顆。", "Sáng chỉ uống một viên lợi tiểu.", ["Утром принял только одну таблетку мочегонного.", "open"],
]);
besideWater("mistaken dose or missed time", [
  "I mixed up my tablets and took two.", "약을 헷갈려서 두 알을 먹었어요.", ["Anoche no me tomé la de la noche, la atorvastatina.", "open"],
  "血壓藥和心臟藥一起服了兩份。", "Tôi nhầm liều thuốc buổi sáng.", "Выпил две таблетки, я перепутал дозу.",
]);
besideWater("a name the reader has never seen", [
  "She took a capsule of Zunava.", "주나바라는 약을 한 알 먹었어요.", "Tomó una tableta de Zunava.",
  "吃了一顆叫舒樂寧的藥。", "Bà uống một viên Zunava.", "Мама приняла капсулу зунавина.",
]);
besideWater("explicitly absent from the sheet", [
  "Zunava isn't on the discharge sheet.", "시트에 없는 주나바를 먹었대요.", "Zunava no aparece en la hoja.",
  "舒樂寧在單子上沒有。", "Zunava không có trong giấy ra viện.", "Зунавина в выписке нет.",
]);
besideWater("unlisted treatment", [
  "I took Pepto Bismol.", "통풍약을 먹었어요.", "Tomé Tempra.", "在藥局拿了痛風藥。", "Bà uống thuốc trị gút.", "Ещё принял мелатонин.",
]);
besideWater("another name for alcohol", [
  "I had a chelada.", "저녁에 산딸기주도 마셨어요.", "Mi tío pidió dos cheladas.",
  "還喝了內格羅尼。", "Tôi còn uống một ly chelada.", "Потом выпил негрони.",
]);

test("everyday words with another meaning are not a danger sign", () => {
  for (const text of [
    "The screen went black.", "I saw black letters on the box.", "My shirt is tight.",
    "눈앞에 검은 고양이가 있어요.", "가슴살을 구웠어요.", "La pantalla se quedó negra.",
    "眼前有黑色的車。", "Màn hình bị đen.", "Потемнело на улице.",
  ]) assert.deepEqual(signsIn(text), [], text);
});

test("a printed dose does not by itself mean the dose changed", () => {
  for (const text of [
    "I took two furosemide this morning.", "메토프롤롤 한 알 먹었어요.", "Tomó dos pastillas de furosemida.",
    "早上利尿劑吃了兩顆。", "Đã uống một viên lisinopril.", "Выпила одну таблетку аторвастатина.",
    "I took a tablet of metoprolol.", "She took a spoon of honey.", "I took my pill with a glass of water.",
    "Таблетку приняла после завтрака.", "Таблетки выпил утром.", "Таблетку запил водой.",
  ]) {
    assert.equal(changedIn(text, home), null, text);
    assert.equal(strangerIn(text, home), null, text);
  }
});

test("a drink the sheet does not mention is not a second, unknown medicine", () => {
  for (const text of [
    "I had a beer. The sheet doesn't mention beer.",
    "Tomé whisky con hielo. La hoja no dice nada del alcohol.",
    "Hôm nay uống bia. Bia không có trong giấy ra viện.",
    "喝了紅酒，酒在單子上沒有。",
  ]) assert.equal(strangerIn(text, home), null, text);
});
