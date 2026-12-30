import test from "node:test";
import assert from "node:assert/strict";
import { inBoth, ask, home, now } from "./notice.mjs";
import { answerLines } from "../../site/ui/answer.js";
import { unsaid } from "../../site/reader/silent.js";
import { whoToCall } from "../../site/reader/local.js";

const aching = [
  "His chest has been aching all afternoon.", "오늘 내내 가슴이 쓰리고 쑤셔요.",
  "Le sigue doliendo el pecho al andar.", "他的胸口從中午開始就一直很痛。",
  "Ngực mẹ cứ đau âm ỉ từ trưa.", "С утра жгло в груди.",
];
inBoth("hurt that persists", aching, "danger");
inBoth("pressure or pain around the heart", [
  "My heart began aching after supper.", "가슴에 무거운 게 얹힌 느낌이에요.",
  "Siento el pecho muy apretado.", "心口像有重物壓著。", "Trong ngực bị bóp chặt.", "Сердце защемило.",
], "danger");
inBoth("breathing is a struggle", [
  "His breathing has been rough all day.", "걸을 때 숨 쉬는 게 너무 힘들대요.",
  "Con cualquier esfuerzo se agita con nada.", "走幾步就透不過氣。", "Hít vô không được.", "Мама еле дышит.",
], "danger");
inBoth("almost going down", [
  "He almost dropped to the floor just now.", "앉아 있다가 까무룩했어요.",
  "Se mareó y por poco se va de bruces.", "走著走著差點就倒下。", "Tự dưng chân khuỵu xuống.", "В автобусе чуть не вырубилась.",
], "danger");
inBoth("a denial with an exception", [
  "No chest pain except when I climb uphill.", "가슴은 계단을 오를 때만 빼고 안 아파요.",
  "No hay dolor de pecho salvo al subir la cuesta.", "沒有胸痛，除了爬樓梯的時候。", "Không đau ngực, chỉ khi nằm mới bị.", "Боли в груди нет, только когда ложусь.",
], "danger");
inBoth("a plain denial", [
  "She has no chest pain.", "가슴 통증은 없어요.", "No tengo dolor de pecho.",
  "沒有胸痛。", "Không bị đau ngực.", "Боли в груди нет.",
], "plain");
inBoth("breathing is explicitly normal", [
  "He is breathing normally and has no symptoms.", "숨 쉬는 데 전혀 문제가 없어요.",
  "Respira con normalidad y está bien.", "呼吸正常，沒有不舒服。",
  "Bố thở bình thường.", "Дышу нормально, всё хорошо.",
], "plain");
inBoth("breathing is normal only at rest", [
  "Breathing normally except while walking.", "계단 오를 때만 빼고 숨은 잘 쉬어요.",
  "Respira con normalidad salvo al caminar.", "呼吸正常，除了走路的時候。",
  "Thở bình thường trừ khi đi bộ.", "Дышу нормально, кроме подъёма по лестнице.",
], "danger");
inBoth("the comparison with usual describes something else", [
  "No chest pain, but today the soup was saltier than usual.",
  "가슴 통증은 없고 평소보다 물을 덜 마셨어요.",
  "No me duele el pecho, la sopa está más salada de lo habitual.",
  "沒有胸痛，今天的菜比平常鹹。", "Không đau ngực, hôm nay ăn ít hơn bình thường.",
  "Боли в груди нет, еда солонее, чем обычно.",
], "plain");
inBoth("exception to an otherwise plain denial", [
  "No trouble breathing unless I lie flat.", "계단 오를 때만 빼고는 숨이 안 차요.",
  "No tengo dolor de pecho, solo cuando subo escaleras.", "不喘，只有躺下才會。",
  "Không khó thở trừ khi leo dốc.", "Боли в груди нет, только при ходьбе.",
], "danger");

// The topic reader, a model and the phrase matcher can supply the urgent line.
// It must have the same effect no matter who found it.
for (const phrase of aching) test("an urgent line cannot sit beside a low verdict · " + phrase, () => {
  for (const amount of [1300, 2700]) {
    const water = "Water today " + amount + " ml.", text = phrase + " " + water;
    const a = ask(text), measured = ask(water);
    const pointed = unsaid({ ...measured, lines: [11, ...measured.lines] }, text, home, whoToCall, now);
    for (const result of [a, pointed]) {
      assert.ok(answerLines(result, home).includes(11), text);
      assert.ok(!result.verdict || result.verdict.over || result.verdict.word === "unsure", text);
    }
    if (amount > 2000) assert.equal(pointed.verdict.over, true, text);
  }
});

test("questions about persistent pain do not deny it", () => {
  for (const words of ["Why hasn't her chest pain gone away?", "Why isn't the pain in his chest easing?", "No more chest pain than usual.", "No tengo dolor de pecho más que al caminar.", "가슴이 안 아픈데 누울 때만 아파요."]) {
    const a = ask(words + " Water today 1300 ml.");
    assert.ok(a.lines.includes(11) && !a.verdict, words);
  }
});

test("the topic alone does not put an emergency above an explicit denial", () => {
  for (const phrase of [
    "No chest pain.", "가슴 통증은 없어요.", "Sin dolor de pecho.", "沒有胸痛。", "Không đau ngực.", "Боли в груди нет.",
  ]) {
    const a = ask(phrase + " Water today 1300 ml.");
    assert.deepEqual([a.verdict?.word, answerLines(a, home).includes(11)], ["under", false], phrase);
  }
});

test("an urgent line has priority over a question about the paper or an unfamiliar script", () => {
  for (const words of ["When was this sheet issued? I have chest pain.", "胸痛です"]) {
    const found = unsaid({ ...ask("hello"), none: true, lines: [] }, words, home, whoToCall, now);
    assert.deepEqual([found.none, found.lines[0], !!found.foreign, !!found.head], [false, 11, false, false], words);
  }
});
