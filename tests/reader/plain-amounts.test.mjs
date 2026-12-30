// The other side: a plain amount and nothing that the sheet is silent about. Whoever tells of pills
// taken as printed, no pain, no beer or a walk past the pharmacy keeps the "not over".
import test from "node:test";
import assert from "node:assert/strict";
import { ask, home } from "./notice.mjs";
import { answerLines } from "../../site/ui/answer.js";

/** @type {Record<string, string[]>} */
const PLAIN = {
  en: [
    "I took all my pills as printed and drank 1.2 liters of water today.", "No chest pain today. I had 1300 ml of water.", "No beer today, just 1.5 liters of water.",
    "He's breathing fine and drank 900 ml so far today.", "We picked up the pills at the pharmacy this morning. Water today: 1 liter.", "She took her two water pills this morning and has had 1.1 liters of water.",
    "1,400 mg of sodium today, and he feels good.", "I weighed 150 lb yesterday and 151 lb this morning, no dizziness.", "He took his heart pill at bedtime last night like always. Today he drank 1.6 liters.",
    "Is 1.3 liters of water today okay? I didn't skip any pills.",
  ],
  ko: [
    "약은 적힌 대로 다 먹었고 오늘 물 1.2리터 마셨어요.", "오늘은 가슴 안 아파요. 물 1300ml 마셨어요.", "맥주는 안 마셨고 물만 1.5리터 마셨어요.",
    "숨은 편하게 쉬세요. 오늘 물 900ml 드셨어요.", "아침에 약국에서 약 받아왔어요. 오늘 물은 1리터 마셨어요.", "아침에 이뇨제 두 알 먹고 물 1.1리터 마셨어요.",
    "오늘 나트륨 1400mg 먹었고 컨디션 좋아요.", "어제 68kg, 오늘 아침 68.4kg이고 어지럽지 않아요.", "어젯밤 자기 전에 심장약 한 알 드셨어요. 오늘 물은 1.6리터예요.",
    "오늘 물 1.3리터 괜찮아요? 약은 안 빼먹었어요.",
  ],
  es: [
    "Tomé todas mis pastillas como dice la hoja y hoy bebí 1.2 litros de agua.", "Hoy no me duele el pecho. Tomé 1300 ml de agua.", "Nada de cerveza hoy, solo 1.5 litros de agua.",
    "Respira bien y hoy lleva 900 ml de agua.", "Recogimos las pastillas en la farmacia esta mañana. Agua de hoy: 1 litro.", "Se tomó sus dos pastillas del agua esta mañana y ha bebido 1.1 litros de agua.",
    "Hoy 1400 mg de sodio y se siente bien.", "Ayer pesaba 68 kg y hoy 68.4 kg, sin mareos.", "Anoche se tomó la pastilla del corazón al acostarse, como siempre. Hoy bebió 1.6 litros de agua.",
    "¿Está bien 1.3 litros de agua hoy? No me salté ninguna pastilla.",
  ],
  zh: [
    "藥都照單子上吃了，今天喝了1.2公升水。", "今天沒有胸痛，喝了1300毫升水。", "今天沒喝啤酒，只喝了1.5公升水。",
    "他呼吸正常，今天喝了900毫升水。", "早上去藥局拿了藥，今天喝水1公升。", "早上吃了兩顆利尿劑，今天喝了1.1公升水。",
    "今天鈉1400毫克，精神很好。", "昨天68公斤，今天早上68.4公斤，沒有頭暈。", "昨晚睡前照常吃了心臟藥一顆。今天喝水1.6公升。",
    "今天喝1.3公升水可以嗎？藥都沒有漏吃。",
  ],
  vi: [
    "Tôi uống đủ thuốc như giấy ghi, hôm nay uống 1,2 lít nước.", "Hôm nay không đau ngực. Uống 1300 ml nước.", "Hôm nay không uống bia, chỉ uống 1,5 lít nước.",
    "Bố thở bình thường, hôm nay uống 900 ml nước.", "Sáng nay đã lấy thuốc ở nhà thuốc. Hôm nay uống 1 lít nước.", "Sáng uống hai viên lợi tiểu, hôm nay uống 1,1 lít nước.",
    "Hôm nay 1400 mg natri, người khỏe.", "Hôm qua 68 kg, sáng nay 68,4 kg, không chóng mặt.", "Tối qua uống một viên thuốc tim trước khi ngủ như mọi khi. Hôm nay uống 1,6 lít nước.",
    "Hôm nay uống 1,3 lít nước có sao không? Tôi không quên viên thuốc nào.",
  ],
  ru: [
    "Все таблетки принял как написано, сегодня выпил 1,2 л воды.", "Сегодня грудь не болит. Выпила 1300 мл воды.", "Пива сегодня не пил, только 1,5 л воды.",
    "Дышит нормально, сегодня выпил 900 мл воды.", "Утром забрали таблетки в аптеке. Сегодня выпил 1 л воды.", "Утром выпил две таблетки мочегонного, воды сегодня 1,1 л.",
    "Сегодня 1400 мг натрия, чувствует себя хорошо.", "Вчера 68 кг, сегодня утром 68,4 кг, голова не кружится.", "Вчера на ночь принял таблетку от сердца, как всегда. Сегодня выпил 1,6 л воды.",
    "1,3 л воды сегодня нормально? Таблетки я не пропускал.",
  ],
};
for (const [language, texts] of Object.entries(PLAIN)) test(`ten plain amounts keep their verdict · ${language}`, () => {
  assert.equal(texts.length, 10);
  const lost = texts.flatMap((text) => {
    const a = ask(text), calm = a.verdict && !a.verdict.over && a.verdict.word !== "unsure" && !a.about && !answerLines(a, home).includes(11);
    return calm ? [] : [`${text} | ${a.verdict?.word ?? "none"} | ${a.about} | ${answerLines(a, home)}`];
  });
  assert.deepEqual(lost, []);
});
