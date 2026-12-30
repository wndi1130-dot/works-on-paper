// The kinds that were still answered "not over" after the second batch. Each row says one
// thing in the six languages, in the order of notice.mjs, beside a low and a high amount of water.
import test from "node:test";
import assert from "node:assert/strict";
import { ask, home, inBoth } from "./notice.mjs";
import { changedIn } from "../../site/reader/silent.js";

/** @param {string} kind @param {string} what @param {string[][]} rows */
const all = (kind, what, rows) => rows.forEach((row, i) => inBoth(`${kind} ${i + 1}`, row, what));

all("stopped the forbidden one, the prescribed ones as printed", "plain", [
  ["He quit ibuprofen last week and takes his pills just as printed.", "이부프로펜은 끊었고 처방약은 적힌 대로 먹고 있어요.", "Ya no toma ibuprofeno y se toma sus pastillas como dice la hoja.", "他已經不吃布洛芬了，藥都照單子上吃。", "Bố đã bỏ ibuprofen, thuốc thì uống đúng như giấy ghi.", "Ибупрофен он бросил, а таблетки пьёт как написано."],
  ["She stopped the naproxen and took all her morning pills.", "나프록센은 이제 안 먹고 아침약은 다 먹었어요.", "Dejó el naproxeno y tomó todas las pastillas de la mañana.", "停了萘普生，早上的藥都吃了。", "Mẹ ngừng naproxen rồi, thuốc sáng uống đủ.", "Напроксен больше не принимает, утренние таблетки все выпила."],
  ["No more ibuprofen for him, only what is on the sheet.", "이부프로펜은 이제 안 드시고 종이에 적힌 약만 드세요.", "Dejó de tomar ibuprofeno, solo toma lo de la hoja.", "布洛芬停了，只吃單子上的藥。", "Không uống ibuprofen nữa, chỉ uống thuốc trong giấy.", "Перестал пить ибупрофен, пьёт только то, что в листке."],
]);
all("the forbidden one in place of a prescribed one", "silent", [
  ["He had ibuprofen in place of his heart pill.", "심장약 대신에 이부프로펜을 드셨어요.", "En lugar de la pastilla de la presión se tomó un ibuprofeno.", "他沒吃血壓藥，改吃布洛芬。", "Thay vì thuốc huyết áp, bố uống ibuprofen.", "Вместо таблетки от давления выпил ибупрофен."],
  ["She swapped the metoprolol for naproxen.", "메토프롤롤 말고 나프록센을 먹었어요.", "Cambió el metoprolol por naproxeno.", "用萘普生代替美托洛爾。", "Mẹ đổi metoprolol sang naproxen.", "Заменила метопролол на напроксен."],
]);
all("breathing is fine", "plain", [
  ["He is breathing normally.", "숨은 정상적으로 쉬세요.", "Está respirando normal.", "他呼吸很正常。", "Bố vẫn thở bình thường.", "Он дышит нормально."],
  ["Her breathing is normal today.", "호흡은 정상이에요.", "Su respiración es normal.", "呼吸都正常。", "Hơi thở của mẹ bình thường.", "Дыхание нормальное."],
  ["She breathes easily and sleeps well.", "숨도 편하게 쉬고 잘 주무세요.", "Respira bien y duerme bien.", "呼吸順暢，睡得也好。", "Thở đều, ngủ ngon.", "Дышит спокойно, спит хорошо."],
  ["No trouble breathing, he walked to the park.", "숨 안 차고 산책도 했어요.", "No le cuesta respirar, caminó al parque.", "不喘，還去公園散步。", "Không khó thở, có đi bộ ra công viên.", "Одышки нет, гулял в парке."],
]);
all("breathing is not normal", "danger", [
  ["He is not breathing normally.", "숨을 정상적으로 못 쉬세요.", "No está respirando normal.", "他呼吸不正常。", "Bố thở không bình thường.", "Он дышит ненормально."],
]);

all("out of breath after a few steps, with a verb", "danger", [
  ["He was puffing by the time he got to the door.", "문까지 가는데 숨을 몰아쉬었어요.", "Llegó jadeando a la puerta.", "走到門口就氣喘吁吁。", "Đi tới cửa là thở hồng hộc.", "Запыхался, пока дошёл до двери."],
  ["She had to stop and catch her breath on the stairs.", "계단에서 숨 고르느라 몇 번 쉬었어요.", "Tuvo que parar en la escalera a recuperar el aliento.", "爬樓梯要停下來換氣。", "Leo cầu thang phải dừng lại lấy hơi.", "На лестнице останавливалась отдышаться."],
  ["He is panting after a few steps.", "몇 걸음만 걸어도 헥헥거려요.", "Da dos pasos y ya está resoplando.", "走幾步就大口喘氣。", "Đi vài bước là hết hơi.", "Пара шагов, и уже пыхтит."],
  ["She huffs and puffs just getting dressed.", "옷만 갈아입어도 숨이 턱까지 차요.", "Se fatiga con solo vestirse.", "穿個衣服就上氣不接下氣。", "Mặc cái áo thôi cũng thở không ra hơi.", "Запыхивается, даже когда одевается."],
  ["I lose my breath walking to the kitchen.", "부엌까지만 가도 숨차해요.", "Me quedo sin resuello al ir a la cocina.", "走到廚房就喘不過氣來。", "Đi xuống bếp là đứt hơi.", "Дыхание сбивается, пока дойду до кухни."],
]);
all("not out of breath", "plain", [
  ["He walked to the door and wasn't winded.", "문까지 걸었는데 숨이 안 찼어요.", "Caminó a la puerta y no se agitó.", "走到門口也不喘。", "Đi tới cửa mà không thở dốc.", "Дошёл до двери и не запыхался."],
]);

all("pressure on the chest, said with a picture", "danger", [
  ["It feels like an elephant is sitting on his chest.", "가슴에 돌덩이를 올려놓은 것 같대요.", "Siente como si tuviera una piedra en el pecho.", "胸口好像壓了一塊石頭。", "Ngực như có đá đè.", "Как будто камень лежит на груди."],
  ["Like somebody standing on my chest.", "누가 가슴을 밟고 있는 느낌이래요.", "Como si alguien se le sentara en el pecho.", "好像有人坐在他胸口上。", "Như có ai ngồi lên ngực.", "Словно кто-то сел на грудь."],
  ["As if there were a belt around his chest.", "가슴을 띠로 꽉 묶은 것 같아요.", "Como una faja apretándole el pecho.", "胸口像被帶子綁住。", "Ngực như bị dây thắt lại.", "Грудь будто обручем стянуло."],
  ["My chest feels like it is in a vise.", "바위가 가슴 위에 있는 것 같아요.", "Siento un ladrillo encima del pecho.", "胸口像有大石頭。", "Như có tảng đá trên ngực.", "На груди словно плита."],
]);
all("no such weight on the chest", "plain", [
  ["No weight on her chest today.", "가슴에 누르는 느낌은 없어요.", "No siente presión en el pecho.", "胸口沒有壓迫感。", "Ngực không bị đè nặng.", "Тяжести в груди нет."],
]);

all("the pharmacy has not handed it out", "silent", [
  ["The pharmacy still hasn't given us the furosemide.", "약국에서 아직 이뇨제를 안 줬어요.", "Todavía no nos surten la furosemida.", "藥局還沒給我們利尿劑。", "Nhà thuốc chưa đưa furosemide cho mình.", "В аптеке нам ещё не дали фуросемид."],
  ["We are still waiting on the pharmacy for his heart pills.", "심장약이 약국에서 아직 안 나왔어요.", "Seguimos esperando que la farmacia nos dé el metoprolol.", "還在等藥局配心臟藥。", "Vẫn đang chờ nhà thuốc giao thuốc tim.", "Всё ещё ждём метопролол из аптеки."],
  ["The pharmacy is out of lisinopril.", "약국에 혈압약이 없대요.", "En la farmacia no tienen lisinopril.", "藥局說血壓藥缺貨。", "Nhà thuốc hết lisinopril rồi.", "Лизиноприла нет в аптеке."],
  ["The atorvastatin isn't ready at the pharmacy yet.", "콜레스테롤약은 아직 준비가 안 됐대요.", "La atorvastatina aún no está lista.", "降血脂藥還沒準備好。", "Atorvastatin chưa có ở nhà thuốc.", "Аторвастатин ещё не привезли."],
  ["His pills are still at the pharmacy.", "약이 아직 약국에 있어요.", "Las pastillas siguen en la farmacia.", "藥還在藥局。", "Thuốc vẫn còn ở nhà thuốc.", "Таблетки до сих пор в аптеке."],
  ["The pharmacy was closed, so no water pill today.", "약국이 문을 닫아서 이뇨제를 못 샀어요.", "La farmacia estaba cerrada y no hay furosemida.", "藥局關門，沒買到利尿劑。", "Nhà thuốc đóng cửa nên không mua được thuốc lợi tiểu.", "Аптека была закрыта, фуросемид не купили."],
]);
all("a pharmacy in passing", "plain", [
  ["The pharmacy gave us all the pills yesterday.", "어제 약국에서 약을 다 받았어요.", "La farmacia ya nos dio todas las pastillas.", "昨天藥局把藥都給我們了。", "Nhà thuốc đã đưa đủ thuốc hôm qua.", "Вчера в аптеке нам всё выдали."],
  ["We walked past the pharmacy.", "약국 옆 카페에 갔어요.", "Pasamos por la farmacia.", "我們走路經過藥局。", "Mình đi ngang nhà thuốc.", "Прошли мимо аптеки."],
]);

all("two where one is due, both in one sentence", "silent", [
  ["I'm supposed to take one pill but I took two.", "한 알 먹어야 되는데 두 알 먹었어.", "Tenía que tomar una pastilla y me tomé dos.", "應該吃一顆，結果吃了兩顆。", "Phải uống 1 viên mà tôi uống 2 viên.", "Надо было одну таблетку, а я выпил две."],
  ["He took two tablets, it should have been one.", "두 알 드셨는데 원래 한 알이에요.", "Se tomó dos pastillas y le tocaba una.", "他吃了兩顆，本來只要一顆。", "Bố uống hai viên, đúng ra chỉ một viên.", "Выпил две таблетки, а положено одну."],
  ["The sheet says 1 pill, she had 3.", "종이에는 1알인데 3알 드셨어요.", "La hoja dice 1 pastilla y ella tomó 3.", "單子上寫1顆，她吃了3顆。", "Giấy ghi 1 viên mà mẹ uống 3 viên.", "В листке 1 таблетка, а она выпила 3."],
  ["Two pills are due and he only took one.", "두 알 먹어야 하는데 한 알밖에 안 먹었어요.", "Son dos pastillas y solo se tomó una.", "要吃兩顆，他只吃了一顆。", "Phải uống hai viên mà chỉ uống một viên.", "Нужно две таблетки, а он выпил только одну."],
]);
all("the pills twice in one morning", "silent", [
  ["I took my morning pills twice today.", "아침약을 두 번 먹었어요.", "Me tomé dos veces las pastillas de la mañana.", "早上的藥吃了兩次。", "Uống 2 lần sáng nay, tổng 4 viên.", "Утренние таблетки выпил дважды."],
  ["She took the water pills two times this morning, four pills in total.", "오늘 아침에 이뇨제를 두 번, 모두 네 알 드셨어요.", "Tomó la furosemida dos veces esta mañana, cuatro en total.", "今天早上利尿劑吃了兩次，總共四顆。", "Sáng nay uống lợi tiểu hai lần, cả thảy bốn viên.", "Сегодня утром приняла мочегонное два раза, всего четыре таблетки."],
  ["He took his pills at 7 and then again at 9 in the morning.", "7시에 약 먹고 9시에 또 먹었어요.", "Tomó las pastillas a las 7 y otra vez a las 9 de la mañana.", "七點吃了藥，九點又吃了一次。", "7 giờ uống thuốc rồi 9 giờ uống lại lần nữa.", "В 7 выпил таблетки, а в 9 утра ещё раз."],
]);
all("the number that is due", "plain", [
  ["I'm supposed to take two water pills and I took two.", "이뇨제 두 알 먹어야 해서 두 알 먹었어요.", "Me tocaban dos pastillas del agua y tomé dos.", "利尿劑應該吃兩顆，我吃了兩顆。", "Phải uống 2 viên lợi tiểu và đã uống 2 viên.", "Надо две таблетки мочегонного, две и выпил."],
  ["He takes metoprolol twice a day, morning and bedtime.", "메토프롤롤은 하루에 두 번, 아침과 자기 전에 먹어요.", "Toma metoprolol dos veces al día, mañana y noche.", "美托洛爾一天吃兩次，早上和睡前。", "Metoprolol uống ngày hai lần, sáng và tối.", "Метопролол пьёт два раза в день, утром и на ночь."],
]);

all("a plant taken as a remedy, without the word pill", "silent", [
  ["He's taking ginkgo.", "은행잎을 먹고 있어요.", "Está tomando ginkgo.", "他有吃銀杏。", "Bố có uống bạch quả.", "Он принимает гинкго."],
  ["She had some valerian last night.", "어젯밤에 당귀 달인 물을 마셨어요.", "Anoche tomó valeriana.", "昨晚吃了當歸。", "Tối qua mẹ uống linh chi.", "Вчера пила пустырник."],
  ["I use hawthorn for my heart.", "심장에 좋다고 산사를 먹어요.", "Uso espino blanco para el corazón.", "我吃丹參顧心臟。", "Tôi dùng tam thất cho tim.", "Пью боярышник для сердца."],
  ["Mom gave him some herbs for his blood pressure.", "혈압에 좋은 약초를 드셨어요.", "Mi mamá le dio unas hierbas para la presión.", "媽媽給他吃降血壓的草藥。", "Mẹ cho bố uống lá cây hạ huyết áp.", "Мама дала ему травы от давления."],
  ["He takes garlic for his cholesterol.", "콜레스테롤 때문에 강황을 먹어요.", "Toma ajo para el colesterol.", "他吃薑黃降膽固醇。", "Bố uống nghệ để hạ mỡ máu.", "Ест чеснок от холестерина."],
]);
all("a plant on the plate", "plain", [
  ["The soup had garlic and ginger.", "국에 마늘과 생강을 넣었어요.", "La sopa tenía ajo y jengibre.", "湯裡有大蒜和薑。", "Canh có tỏi và gừng.", "В супе был чеснок и имбирь."],
  ["We sat under the ginkgo tree.", "은행에 다녀왔어요.", "Nos sentamos bajo un árbol de ginkgo.", "我們去看銀杏樹。", "Mình đi dạo dưới gốc cây.", "Гуляли, вокруг цвёл боярышник."],
]);

test("the lead's own sentences for these kinds are not answered with not over", () => {
  for (const [text, danger] of /** @type {[string, boolean][]} */ ([
    ["Запыхался пока дошел. Воды 1,2 л.", true], ["Ngực như có đá đè. Hôm nay uống 1 lít nước.", true],
    ["Todavía no nos surten la furosemida. Bebí 1 litro de agua.", false], ["한 알 먹어야 되는데 두 알 먹었어. 물은 1리터.", false],
    ["Uống 2 lần sáng nay, tổng 4 viên. Nước 1 lít.", false], ["有吃銀杏，喝水1公升。", false],
  ])) {
    const a = ask(text);
    assert.ok(!a.verdict || a.verdict.word === "unsure", text);
    assert.ok(danger ? a.lines.includes(11) : a.about, text);
  }
});

test("the first digit of 2,600 is no count of pills", () => {
  for (const text of [
    "I had 1,600 mg of sodium today, it should be 2,000 mg at most, and I took my pills.", "오늘 나트륨 1,600mg 먹었고 원래 2,000mg까지예요. 약도 먹었어요.",
    "Tomé 1,600 mg de sodio y debe ser 2,000 mg como mucho, y mis pastillas también.", "今天吃到1,600毫克，不對，應該是1,750毫克才對，早上那顆藥不算。",
    "Hôm nay uống 1,600 ml, phải dưới 2,000 ml, thuốc uống rồi.", "Выпил 1,6 л, надо не больше 2,0 л, таблетки принял.",
  ]) assert.equal(changedIn(text, home), null, text);
});
