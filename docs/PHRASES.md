# The phrase book

This file is made by `node tests/sheet/phrases.mjs` from the modules in `site/sheet/`. Do not edit it by hand.

A sheet can print 52 kinds of sentence and nothing else, apart from notes, which are shown as printed. Each has one form in each of the six languages. Numbers, names, places and phone numbers stay as they are printed. Where it helps a family, the same amount follows in brackets in another unit, worked out by code.

**Whose words these are.**

- **The Board's.** The pill directions in the first table are the official translations of the California State Board of Pharmacy (16 CCR 1707.5), read on 2026-12-23 at <https://www.pharmacy.ca.gov/publications/translations.shtml>. The words are unchanged. The Board breaks them over the lines of a label; on one line they need a space or a comma between the pieces, and one Spanish capital in the middle of a sentence is small. The Board says: "While every effort was made to ensure accuracy and reliability of these translations, the Board cannot ensure that a particular translation is appropriate for a particular patient. The Board recommends that each pharmacy and pharmacist confirm the validity and the medical appropriateness of any given translation for a particular patient before using it for the patient's drug label."
- **Ours.** Everything else: the purposes, the limits, the warnings, the storm lines, the words on the screen, and pill directions for counts and times the Board does not print. **No professional translator has reviewed them yet.** They were drafted by a language model and checked by code for numbers, names and left-over English, not for tone or meaning. They are not for real patients until a qualified person has read them (45 CFR 92.201(c)(3)).

**How numbers are written.** After the list of error-prone dose designations of the Institute for Safe Medication Practices: a comma from 1,000 up, a zero before a decimal point, never a zero after it, a space before the unit, "units" and "mcg" written out, and no shortened medicine names.

## Pill directions: the Board's words

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Take 1 pill at bedtime | 취침 전 1 알을 복용하십시오 | Tome 1 pastilla a la hora de acostarse | 睡前服一粒藥丸 | Uống 1 viên trước khi đi ngủ | Принимать по 1 таблетке перед сном |
| Take 2 pills at bedtime | 취침 전 2 알을 복용하십시오 | Tome 2 pastillas a la hora de acostarse | 睡前服兩粒藥丸 | Uống 2 viên trước khi đi ngủ | Принимать по 2 таблетки перед сном |
| Take 3 pills at bedtime | 취침 전 3 알을 복용하십시오 | Tome 3 pastillas a la hora de acostarse | 睡前服三粒藥丸 | Uống 3 viên trước khi đi ngủ | Принимать по 3 таблетки перед сном |
| Take 1 pill in the morning | 아침에 1 알을 복용하십시오 | Tome 1 pastilla por la mañana | 早上服一粒藥丸 | Uống 1 viên vào buổi sáng | Принимать по 1 таблетке утром |
| Take 2 pills in the morning | 아침에 2 알을 복용하십시오 | Tome 2 pastillas por la mañana | 早上服兩粒藥丸 | Uống 2 viên vào buổi sáng | Принимать по 2 таблетки утром |
| Take 3 pills in the morning | 아침에 3 알을 복용하십시오 | Tome 3 pastillas por la mañana | 早上服三粒藥丸 | Uống 3 viên vào buổi sáng | Принимать по 3 таблетки утром |
| Take 1 pill in the morning and 1 pill at bedtime | 아침에 1 알, 취침 전 1 알씩 복용하십시오 | Tome 1 pastilla por la mañana y tome 1 pastilla a la hora de acostarse | 早上服一粒藥丸和睡前服一粒藥丸 | Uống 1 viên vào buổi sáng và 1 viên trước khi đi ngủ | Принимать по 1 таблетке утром и по 1 таблетке перед сном |
| Take 2 pills in the morning and 2 pills at bedtime | 아침에 2 알, 취침 전 2 알씩 복용하십시오 | Tome 2 pastillas por la mañana y tome 2 pastillas a la hora de acostarse | 早上服兩粒藥丸和睡前服兩粒藥丸 | Uống 2 viên vào buổi sáng và 2 viên trước khi đi ngủ | Принимать по 2 таблетки утром и по 2 таблетки перед сном |
| Take 3 pills in the morning and 3 pills at bedtime | 아침에 3 알, 취침 전 3 알씩 복용하십시오 | Tome 3 pastillas por la mañana y tome 3 pastillas a la hora de acostarse | 早上服三粒藥丸和睡前服三粒藥丸 | Uống 3 viên vào buổi sáng và 3 viên trước khi đi ngủ | Принимать по 3 таблетки утром и по 3 таблетки перед сном |
| Take 1 pill in the morning, 1 pill at noon and 1 pill in the evening | 아침에 1 알, 정오에 1 알, 저녁에 1 알씩 복용하십시오 | Tome 1 pastilla por la mañana, 1 pastilla al mediodía y 1 pastilla al atardecer | 早上服一粒藥丸，中午服一粒藥丸和傍晚服一粒藥丸 | Uống 1 viên vào buổi sáng, 1 viên vào buổi trưa, và 1 viên vào buổi tối | Принимать по 1 таблетке утром, по 1 таблетке в полдень и по 1 таблетке вечером |
| Take 2 pills in the morning, 2 pills at noon and 2 pills in the evening | 아침에 2 알, 정오에 2 알, 저녁에 2 알씩 복용하십시오 | Tome 2 pastillas por la mañana, 2 pastillas al mediodía y 2 pastillas al atardecer | 早上服兩粒藥丸，中午服兩粒藥丸和傍晚服兩粒藥丸 | Uống 2 viên vào buổi sáng, 2 viên vào buổi trưa, và 2 viên vào buổi tối | Принимать по 2 таблетки утром, по 2 таблетки в полдень и по 2 таблетки вечером |
| Take 3 pills in the morning, 3 pills at noon and 3 pills in the evening | 아침에 3 알, 정오에 3 알, 저녁에 3 알씩 복용하십시오 | Tome 3 pastillas por la mañana, 3 pastillas al mediodía y 3 pastillas al atardecer | 早上服三粒藥丸，中午服三粒藥丸和傍晚服三粒藥丸 | Uống 3 viên vào buổi sáng, 3 viên vào buổi trưa, và 3 viên vào buổi tối | Принимать по 3 таблетки утром, по 3 таблетки в полдень и по 3 таблетки вечером |
| Take 1 pill in the morning, 1 pill at noon and 1 pill at bedtime | 아침에 1 알, 정오에 1 알, 취침 전 1 알씩 복용하십시오 | Tome 1 pastilla por la mañana, 1 pastilla al mediodía, 1 pastilla a la hora de acostarse | 早上服一粒藥丸，中午服一粒藥丸和睡前服一粒藥丸 | Uống 1 viên vào buổi sáng, 1 viên vào buổi trưa, và 1 viên trước khi đi ngủ | Принимать по 1 таблетке утром, по 1 таблетке в полдень, по 1 таблетке перед сном |
| Take 2 pills in the morning, 2 pills at noon and 2 pills at bedtime | 아침에 2 알, 정오에 2 알, 취침 전 2 알씩 복용하십시오 | Tome 2 pastillas por la mañana, 2 pastillas al mediodía, 2 pastillas a la hora de acostarse | 早上服兩粒藥丸，中午服兩粒藥丸和睡前服兩粒藥丸 | Uống 2 viên vào buổi sáng, 2 viên vào buổi trưa, và 2 viên trước khi đi ngủ | Принимать по 2 таблетки утром, по 2 таблетки в полдень, по 2 таблетки перед сном |
| Take 3 pills in the morning, 3 pills at noon and 3 pills at bedtime | 아침에 3 알, 정오에 3 알, 취침 전 3 알씩 복용하십시오 | Tome 3 pastillas por la mañana, 3 pastillas al mediodía, 3 pastillas a la hora de acostarse | 早上服三粒藥丸，中午服三粒藥丸和睡前服三粒藥丸 | Uống 3 viên vào buổi sáng, 3 viên vào buổi trưa, và 3 viên trước khi đi ngủ | Принимать по 3 таблетки утром, по 3 таблетки в полдень, по 3 таблетки перед сном |

## Pill directions the Board does not print: ours, built from the same pieces

Any count from 1 to 8 at any of the four times of day. Examples:

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Take 1 pill in the evening | 저녁에 1 알을 복용하십시오 | Tome 1 pastilla al atardecer | 傍晚服一粒藥丸 | Uống 1 viên vào buổi tối | Принимать по 1 таблетке вечером |
| Take 2 pills in the morning and 1 pill in the evening | 아침에 2 알, 저녁에 1 알씩 복용하십시오 | Tome 2 pastillas por la mañana y 1 pastilla al atardecer | 早上服兩粒藥丸和傍晚服一粒藥丸 | Uống 2 viên vào buổi sáng và 1 viên vào buổi tối | Принимать по 2 таблетки утром и по 1 таблетке вечером |
| Take 5 pills in the morning | 아침에 5 알을 복용하십시오 | Tome 5 pastillas por la mañana | 早上服五粒藥丸 | Uống 5 viên vào buổi sáng | Принимать по 5 таблеток утром |
| Take 1 pill in the morning, 1 pill at noon, 1 pill in the evening and 1 pill at bedtime | 아침에 1 알, 정오에 1 알, 저녁에 1 알, 취침 전 1 알씩 복용하십시오 | Tome 1 pastilla por la mañana, 1 pastilla al mediodía, 1 pastilla al atardecer y 1 pastilla a la hora de acostarse | 早上服一粒藥丸，中午服一粒藥丸，傍晚服一粒藥丸和睡前服一粒藥丸 | Uống 1 viên vào buổi sáng, 1 viên vào buổi trưa, 1 viên vào buổi tối, và 1 viên trước khi đi ngủ | Принимать по 1 таблетке утром, по 1 таблетке в полдень, по 1 таблетке вечером и по 1 таблетке перед сном |

## Every sentence, with an example: ours

In the first row the pill direction is the Board's and the rest is ours.

| Pattern | English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- | --- |
| `med` | Furosemide 40 mg, for extra water: take 2 pills in the morning. | Furosemide 40 mg, 수분을 빼는 이뇨제: 아침에 2 알을 복용하십시오. | Furosemide 40 mg, para eliminar el exceso de líquido: Tome 2 pastillas por la mañana. | Furosemide 40 mg，排出體內多餘水分：早上服兩粒藥丸。 | Furosemide 40 mg, để thải bớt nước dư trong người: Uống 2 viên vào buổi sáng. | Furosemide 40 mg, от лишней жидкости: Принимать по 2 таблетки утром. |
| `med need` | Acetaminophen 500 mg, for pain: take 1 pill only when you need it, at least 6 hours apart, no more than 4 pills a day. | Acetaminophen 500 mg, 진통제: 필요할 때만 1 알을 복용하십시오. 6시간 이상 간격을 두고, 하루에 4 알을 넘기지 마십시오. | Acetaminophen 500 mg, para el dolor: Tome 1 pastilla solo cuando lo necesite, con al menos 6 horas entre tomas, y no más de 4 pastillas al día. | Acetaminophen 500 mg，止痛：只在需要時服一粒藥丸，每次至少相隔 6 小時，一天不要超過四粒藥丸。 | Acetaminophen 500 mg, để giảm đau: Chỉ uống 1 viên khi cần, mỗi lần cách nhau ít nhất 6 tiếng, không quá 4 viên một ngày. | Acetaminophen 500 mg, от боли: Принимать 1 таблетку только при необходимости, перерыв минимум 6 часов, максимум 4 таблетки в день. |
| `stop` | Do not take ibuprofen (Advil, Motrin) or naproxen (Aleve). | 다음 약은 드시지 마세요: ibuprofen (Advil, Motrin) 또는 naproxen (Aleve). | No tome ibuprofen (Advil, Motrin) ni naproxen (Aleve). | 請勿服用 ibuprofen（Advil、Motrin）或 naproxen（Aleve）。 | Không uống ibuprofen (Advil, Motrin) hoặc naproxen (Aleve). | Не принимайте ibuprofen (Advil, Motrin) или naproxen (Aleve). |
| `cap sodium` | Sodium: no more than 2,000 mg a day. | 나트륨: 하루에 2,000 mg을 넘기지 마세요. | Sodio: no más de 2,000 mg al día. | 鈉：一天不要超過 2,000 mg。 | Natri: không quá 2,000 mg một ngày. | Натрий: максимум 2,000 мг в день. |
| `cap drinks` | Drinks: no more than 2 liters a day. | 물과 음료: 하루에 2리터를 넘기지 마세요. | Bebidas, incluida el agua: no más de 2 litros al día. | 水和飲料：一天不要超過 2 公升。 | Nước và đồ uống: không quá 2 lít một ngày. | Вода и другие напитки: максимум 2 литра в день. |
| `cap acetaminophen` | Acetaminophen (Tylenol): no more than 3,000 mg a day. | Acetaminophen (Tylenol): 하루에 3,000 mg을 넘기지 마세요. | Acetaminophen (Tylenol): no más de 3,000 mg al día. | Acetaminophen（Tylenol）：一天不要超過 3,000 mg。 | Acetaminophen (Tylenol): không quá 3,000 mg một ngày. | Acetaminophen (Tylenol): максимум 3,000 мг в день. |
| `cap lifting` | Lifting: no more than 10 lb. | 10 lb(4.5 kg)보다 무거운 물건은 들지 마세요. | No levante más de 10 lb (4.5 kg). | 提重物不要超過 10 lb（4.5 kg）。 | Không nâng vật nặng quá 10 lb (4.5 kg). | Не поднимайте больше 10 lb (4.5 кг). |
| `cap insulin-warm` | Insulin out of the fridge: no more than 28 days. | 냉장고 밖에 둔 인슐린: 최대 28일까지만 쓰세요. | Insulina fuera del refrigerador: no más de 28 días. | 放在冰箱外的胰島素：不要超過 28 天。 | Insulin để ngoài tủ lạnh: không quá 28 ngày. | Инсулин вне холодильника: максимум 28 дней. |
| `limit weight up` | Weight up 3 lb or more in 1 day: call Ward 5 West. | 1일 사이에 체중이 3 lb(1.4 kg) 이상 늘면 Ward 5 West에 전화하세요. | Si sube 3 lb (1.4 kg) o más de peso en 1 día, llame a Ward 5 West. | 如果體重在 1 天內增加 3 lb（1.4 kg）或以上，請致電 Ward 5 West。 | Nếu tăng 3 lb (1.4 kg) trở lên trong 1 ngày, hãy gọi Ward 5 West. | Если вес вырос на 3 lb (1.4 кг) или больше за 1 день, позвоните в Ward 5 West. |
| `limit weight down` | Weight down 3 lb or more in 1 day: call Ward 5 West. | 1일 사이에 체중이 3 lb(1.4 kg) 이상 줄면 Ward 5 West에 전화하세요. | Si baja 3 lb (1.4 kg) o más de peso en 1 día, llame a Ward 5 West. | 如果體重在 1 天內減少 3 lb（1.4 kg）或以上，請致電 Ward 5 West。 | Nếu sụt 3 lb (1.4 kg) trở lên trong 1 ngày, hãy gọi Ward 5 West. | Если вес снизился на 3 lb (1.4 кг) или больше за 1 день, позвоните в Ward 5 West. |
| `limit fever at-least` | Fever 100.4 F or higher: call Ward 5 West. | 열이 100.4°F(38°C) 이상이면 Ward 5 West에 전화하세요. | Fiebre de 100.4 °F (38 °C) o más: llame a Ward 5 West. | 發燒達 100.4°F（38°C）或以上：請致電 Ward 5 West。 | Sốt từ 100.4 °F (38 °C) trở lên: hãy gọi Ward 5 West. | Температура 100.4 °F (38 °C) или выше: позвоните в Ward 5 West. |
| `limit blood-sugar at-least` | Blood sugar 300 mg/dL or higher: call Ward 5 West. | 혈당이 300 mg/dL 이상이면 Ward 5 West에 전화하세요. | Azúcar en la sangre de 300 mg/dL o más: llame a Ward 5 West. | 血糖達 300 mg/dL（16.7 mmol/L）或以上：請致電 Ward 5 West。 | Đường huyết từ 300 mg/dL (16.7 mmol/L) trở lên: hãy gọi Ward 5 West. | Сахар в крови 300 мг/дл (16.7 ммоль/л) или выше: позвоните в Ward 5 West. |
| `limit blood-sugar at-most` | Blood sugar 70 mg/dL or lower: call Ward 5 West. | 혈당이 70 mg/dL 이하이면 Ward 5 West에 전화하세요. | Azúcar en la sangre de 70 mg/dL o menos: llame a Ward 5 West. | 血糖為 70 mg/dL（3.9 mmol/L）或以下：請致電 Ward 5 West。 | Đường huyết từ 70 mg/dL (3.9 mmol/L) trở xuống: hãy gọi Ward 5 West. | Сахар в крови 70 мг/дл (3.9 ммоль/л) или ниже: позвоните в Ward 5 West. |
| `limit blood-pressure at-least` | Top blood pressure number 180 or higher: call Ward 5 West. | 수축기 혈압(위 숫자)이 180 이상이면 Ward 5 West에 전화하세요. | Presión arterial, número de arriba, 180 o más: llame a Ward 5 West. | 收縮壓（上面的數字）達 180 或以上：請致電 Ward 5 West。 | Huyết áp, số trên, từ 180 trở lên: hãy gọi Ward 5 West. | Верхнее давление 180 или выше: позвоните в Ward 5 West. |
| `limit blood-pressure at-most` | Top blood pressure number 90 or lower: call Ward 5 West. | 수축기 혈압(위 숫자)이 90 이하이면 Ward 5 West에 전화하세요. | Presión arterial, número de arriba, 90 o menos: llame a Ward 5 West. | 收縮壓（上面的數字）為 90 或以下：請致電 Ward 5 West。 | Huyết áp, số trên, từ 90 trở xuống: hãy gọi Ward 5 West. | Верхнее давление 90 или ниже: позвоните в Ward 5 West. |
| `limit pulse at-least` | Pulse 120 or higher: call Ward 5 West. | 맥박이 분당 120회 이상이면 Ward 5 West에 전화하세요. | Pulso de 120 o más: llame a Ward 5 West. | 脈搏每分鐘 120 下或以上：請致電 Ward 5 West。 | Mạch từ 120 trở lên: hãy gọi Ward 5 West. | Пульс 120 или выше: позвоните в Ward 5 West. |
| `limit pulse at-most` | Pulse 50 or lower: call Ward 5 West. | 맥박이 분당 50회 이하이면 Ward 5 West에 전화하세요. | Pulso de 50 o menos: llame a Ward 5 West. | 脈搏每分鐘 50 下或以下：請致電 Ward 5 West。 | Mạch từ 50 trở xuống: hãy gọi Ward 5 West. | Пульс 50 или ниже: позвоните в Ward 5 West. |
| `limit oxygen at-most` | Oxygen level 90% or lower: call Ward 5 West. | 산소포화도가 90% 이하이면 Ward 5 West에 전화하세요. | Nivel de oxígeno de 90% o menos: llame a Ward 5 West. | 血氧為 90% 或以下：請致電 Ward 5 West。 | Nồng độ oxy từ 90% trở xuống: hãy gọi Ward 5 West. | Кислород в крови 90% или ниже: позвоните в Ward 5 West. |
| `limit no-urine at-least` | No urine for 8 hours or more: call Ward 5 West. | 8시간 이상 소변을 못 보면 Ward 5 West에 전화하세요. | Sin orinar por 8 horas o más: llame a Ward 5 West. | 8 小時或以上沒有小便：請致電 Ward 5 West。 | Không đi tiểu từ 8 tiếng trở lên: hãy gọi Ward 5 West. | Нет мочи 8 часов или дольше: позвоните в Ward 5 West. |
| `limit no-stool at-least` | No bowel movement for 3 days or more: call Ward 5 West. | 3일 이상 대변을 못 보면 Ward 5 West에 전화하세요. | Sin evacuar el intestino por 3 días o más: llame a Ward 5 West. | 3 天或以上沒有大便：請致電 Ward 5 West。 | Không đi tiêu từ 3 ngày trở lên: hãy gọi Ward 5 West. | Нет стула 3 дня или дольше: позвоните в Ward 5 West. |
| `limit vomiting at-least` | Throwing up for 24 hours or more: call Ward 5 West. | 24시간 이상 계속 토하면 Ward 5 West에 전화하세요. | Vómitos por 24 horas o más: llame a Ward 5 West. | 持續嘔吐 24 小時或以上：請致電 Ward 5 West。 | Nôn ói từ 24 tiếng trở lên: hãy gọi Ward 5 West. | Рвота 24 часа или дольше: позвоните в Ward 5 West. |
| `limit power-out at-least` | Power out 4 hours or more: throw out meat, fish, eggs, milk and leftovers from the fridge. | 정전이 4시간 이상 계속되면 냉장고에 있는 고기, 생선, 달걀, 우유, 남은 음식을 버리세요. | Sin luz por 4 horas o más: tire la carne, el pescado, los huevos, la leche y las sobras del refrigerador. | 停電 4 小時或以上：請丟掉冰箱裡的肉、魚、蛋、牛奶和剩菜。 | Mất điện từ 4 tiếng trở lên: hãy bỏ thịt, cá, trứng, sữa và đồ ăn thừa trong tủ lạnh. | Нет света 4 часа или дольше: выбросьте мясо, рыбу, яйца, молоко и остатки еды из холодильника. |
| `urgent` | Chest pain, trouble breathing or fainting: call 911. | 가슴 통증, 호흡 곤란 또는 실신: 911에 전화하세요. | Dolor de pecho, dificultad para respirar o desmayo: llame al 911. | 胸痛、呼吸困難或暈倒：請致電 911。 | Đau ngực, khó thở hoặc ngất xỉu: hãy gọi 911. | Боль в груди, затруднённое дыхание или обморок: позвоните по номеру 911. |
| `visit` | Heart clinic: Friday, January 15, 2027, 10:30 am, Room 210. | 심장내과 진료: 2027년 1월 15일 금요일 오전 10:30, Room 210. | Clínica del corazón: viernes, 15 de enero de 2027, 10:30 a. m., Room 210. | 心臟門診：2027 年 1 月 15 日星期五上午 10:30，Room 210。 | Phòng khám tim: Thứ Sáu, ngày 15 tháng 1 năm 2027, 10:30 sáng, Room 210. | Приём у кардиолога: пятница, 15 января 2027 г., 10:30 утра, Room 210. |
| `place` | Shelter: Marrow Point High School, 40 Harbor Road. Pets are welcome. | 대피소: Marrow Point High School, 40 Harbor Road. 반려동물과 함께 오셔도 됩니다. | Refugio: Marrow Point High School, 40 Harbor Road. Se aceptan mascotas. | 避難所：Marrow Point High School，40 Harbor Road。可以帶寵物。 | Nơi trú ẩn: Marrow Point High School, 40 Harbor Road. Được mang theo thú cưng. | Убежище: Marrow Point High School, 40 Harbor Road. Можно с животными. |
| `call` | Questions, day or night: Ward 5 West, 555-0142. | 문의, 밤낮 언제든지: Ward 5 West, 555-0142. | Preguntas, de día o de noche: Ward 5 West, 555-0142. | 有疑問，日夜均可：Ward 5 West，555-0142。 | Khi có thắc mắc, bất kể ngày đêm: Ward 5 West, 555-0142. | Вопросы, в любое время суток: Ward 5 West, 555-0142. |
| `do weigh-morning` | Weigh yourself every morning. | 매일 아침 체중을 재세요. | Pésese todas las mañanas. | 每天早上量體重。 | Cân mỗi buổi sáng. | Взвешивайтесь каждое утро. |
| `do write-weight` | Write down your weight every day. | 체중을 매일 적어 두세요. | Anote su peso todos los días. | 每天記下體重。 | Ghi lại cân nặng mỗi ngày. | Записывайте свой вес каждый день. |
| `do walk` | Walk for 10 minutes, 3 times a day. | 하루 3번, 10분씩 걸으세요. | Camine 10 minutos, 3 veces al día. | 每天走路 3 次，每次 10 分鐘。 | Đi bộ 10 phút, 3 lần mỗi ngày. | Ходите пешком по 10 минут, 3 раза в день. |
| `do deep-breaths` | Breathe in deeply 10 times every hour while you are awake. | 깨어 있는 동안 한 시간마다 10번씩 심호흡하세요. | Mientras no duerma, respire hondo 10 veces cada hora. | 醒著的時候，每小時深呼吸 10 次。 | Khi thức, mỗi giờ hít thật sâu 10 lần. | Пока не спите, каждый час делайте глубокий вдох 10 раз. |
| `do feet-up` | Put your feet up when you sit. | 앉아 있을 때는 다리를 올려 두세요. | Ponga los pies en alto cuando se siente. | 坐著時把腳抬高。 | Gác chân lên cao khi ngồi. | Когда сидите, держите ноги приподнятыми. |
| `do with-food` | Take your pills with food. | 약은 음식과 함께 드세요. | Tome sus pastillas con comida. | 藥丸要和食物一起服用。 | Uống thuốc cùng với thức ăn. | Принимайте таблетки во время еды. |
| `do finish-antibiotic` | Take all of your antibiotic, even when you feel better. | 증상이 좋아져도 항생제는 끝까지 다 드세요. | Tómese todo el antibiótico, aunque ya se sienta mejor. | 即使感覺好轉，也要把抗生素全部服完。 | Uống hết thuốc kháng sinh, dù đã thấy khỏe hơn. | Пропейте весь курс антибиотика, даже если стало лучше. |
| `do no-grapefruit` | Do not eat grapefruit or drink its juice. | 자몽과 자몽 주스는 드시지 마세요. | No coma toronja ni tome su jugo. | 不要吃葡萄柚，也不要喝葡萄柚汁。 | Không ăn bưởi chùm hoặc uống nước ép bưởi chùm. | Не ешьте грейпфрут и не пейте грейпфрутовый сок. |
| `do no-driving` | Do not drive while you take pain pills. | 진통제를 드시는 동안에는 운전하지 마세요. | No maneje mientras tome pastillas para el dolor. | 服用止痛藥期間不要開車。 | Không lái xe khi đang dùng thuốc giảm đau. | Не садитесь за руль, пока принимаете обезболивающие. |
| `do wound-dry` | Keep the wound clean and dry. | 상처를 깨끗하고 건조하게 유지하세요. | Mantenga la herida limpia y seca. | 保持傷口清潔乾燥。 | Giữ vết thương sạch và khô. | Держите рану чистой и сухой. |
| `do no-baths` | No baths or swimming for 14 days. | 14일 동안 통목욕이나 수영을 하지 마세요. | No se bañe en tina ni nade durante 14 días. | 14 天內不要泡澡或游泳。 | Không ngâm bồn hoặc bơi trong 14 ngày. | Не принимайте ванну и не плавайте 14 дней. |
| `do no-alcohol` | Do not drink alcohol. | 술은 드시지 마세요. | No tome alcohol. | 不要喝酒。 | Không uống rượu bia. | Не употребляйте алкоголь. |
| `do no-smoking` | Do not smoke. | 담배를 피우지 마세요. | No fume. | 不要抽菸。 | Không hút thuốc. | Не курите. |
| `do bring-sheet` | Bring this sheet and all your pills to every visit. | 진료받으러 오실 때마다 이 종이와 드시는 약을 모두 가져오세요. | Traiga esta hoja y todas sus pastillas a cada cita. | 每次看診都請帶這張紙和所有的藥。 | Mang theo tờ giấy này và tất cả thuốc của quý vị mỗi lần đi khám. | На каждый приём приносите этот лист и все свои таблетки. |
| `do keep-fridge-closed` | Keep the fridge and freezer closed. | 냉장고와 냉동고 문을 열지 마세요. | Mantenga cerrados el refrigerador y el congelador. | 冰箱和冷凍櫃的門要關好。 | Đóng kín tủ lạnh và tủ đông. | Не открывайте холодильник и морозильник. |
| `do keep-insulin-below` | Keep insulin below 86 F. | 인슐린은 86°F(30°C) 미만의 온도에서 보관하세요. | Mantenga la insulina a menos de 86 °F (30 °C). | 胰島素要放在低於 86°F（30°C）的地方。 | Giữ insulin ở nhiệt độ dưới 86 °F (30 °C). | Храните инсулин при температуре ниже 86 °F (30 °C). |
| `do boil-water` | Boil tap water for 1 minute before you drink it. | 수돗물은 1분 동안 끓인 다음 드세요. | Hierva el agua de la llave durante 1 minuto antes de tomarla. | 自來水要煮沸 1 分鐘才能喝。 | Đun sôi nước máy trong 1 phút rồi mới uống. | Кипятите воду из-под крана 1 минуту, прежде чем пить. |
| `do generator-outside` | Run a generator outside only, 20 feet or more from doors, windows and vents. | 발전기는 반드시 실외에서, 문·창문·환기구에서 20피트(6.1 m) 이상 떨어진 곳에서 사용하세요. | Use el generador solo afuera, a 20 pies (6.1 m) o más de puertas, ventanas y rejillas de ventilación. | 發電機只能在戶外使用，離門、窗和通風口 20 英尺（6.1 m）或以上。 | Chỉ chạy máy phát điện ở ngoài trời, cách cửa ra vào, cửa sổ và lỗ thông hơi từ 20 bộ (6.1 m) trở lên. | Включайте генератор только на улице, минимум 20 футов (6.1 м) от дверей, окон и вентиляции. |
| `do no-flood-water` | Do not walk or drive through flood water. | 물에 잠긴 곳을 걷거나 차로 지나가지 마세요. | No camine ni maneje por zonas inundadas. | 不要走過或開車穿過淹水的地方。 | Không đi bộ hoặc lái xe qua nước lũ. | Не ходите и не ездите по затопленным местам. |
| `do no-grill-inside` | Never use a grill or camp stove inside. | 그릴이나 캠핑용 버너는 절대로 실내에서 쓰지 마세요. | Nunca use una parrilla ni una estufa de campamento adentro. | 絕對不要在室內使用烤爐或露營爐。 | Tuyệt đối không dùng bếp nướng hoặc bếp cắm trại trong nhà. | Никогда не используйте гриль или походную плитку в помещении. |
| `do store-water` | Store 1 gallon of water a day for each person. | 물은 한 사람당 하루 1갤런(3.8 L)씩 준비해 두세요. | Guarde 1 galón (3.8 L) de agua al día por persona. | 每人每天儲備 1 加侖（3.8 L）的水。 | Trữ 1 ga-lông (3.8 L) nước mỗi ngày cho mỗi người. | Запасите 1 галлон (3.8 л) воды в день на каждого человека. |
| `do flashlights` | Use flashlights, not candles. | 촛불 대신 손전등을 쓰세요. | Use linternas, no velas. | 請用手電筒，不要用蠟燭。 | Dùng đèn pin, đừng dùng nến. | Пользуйтесь фонариками, а не свечами. |
| `do downed-lines` | Stay away from power lines on the ground. | 땅에 떨어진 전선에는 가까이 가지 마세요. | No se acerque a los cables eléctricos caídos. | 遠離掉在地上的電線。 | Tránh xa dây điện rơi dưới đất. | Не подходите к упавшим проводам. |
| `do unplug` | Unplug TVs and computers. | 텔레비전과 컴퓨터의 플러그를 뽑아 두세요. | Desenchufe televisores y computadoras. | 拔掉電視和電腦的插頭。 | Rút phích cắm ti vi và máy tính. | Отключите телевизоры и компьютеры от розетки. |
| `do charge-now` | Charge phones and medical devices now. | 휴대전화와 의료 기기를 지금 충전해 두세요. | Cargue ahora los teléfonos y los aparatos médicos. | 現在就把手機和醫療設備充好電。 | Sạc điện thoại và thiết bị y tế ngay bây giờ. | Зарядите телефоны и медицинские приборы сейчас. |
| `do check-neighbors` | Check on neighbors who live alone. | 혼자 사는 이웃의 안부를 확인하세요. | Vea cómo están los vecinos que viven solos. | 請關心獨居的鄰居。 | Hỏi thăm hàng xóm sống một mình. | Проведайте соседей, которые живут одни. |

## The top of the sheet: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Going home | 퇴원 후 안내 | De regreso a casa | 出院回家須知 | Về nhà sau khi xuất viện | После выписки домой |
| Storm sheet | 폭풍 대비 안내 | Hoja para tormentas | 風暴須知 | Hướng dẫn khi có bão | Памятка на случай бури |
| Sheet 5W-0108-07 from Marrow Point General, Ward 5 West. Printed January 8, 2027. Good until April 8, 2027. | Marrow Point General, Ward 5 West, 번호 5W-0108-07. 인쇄일 2027년 1월 8일. 2027년 4월 8일까지 유효. | Hoja 5W-0108-07 de Marrow Point General, Ward 5 West. Impresa el 8 de enero de 2027. Válida hasta el 8 de abril de 2027. | Marrow Point General，Ward 5 West，編號 5W-0108-07。列印日期 2027 年 1 月 8 日。有效期至 2027 年 4 月 8 日。 | Tờ 5W-0108-07 của Marrow Point General, Ward 5 West. In ngày 8 tháng 1 năm 2027. Có giá trị đến ngày 8 tháng 4 năm 2027. | Лист 5W-0108-07, Marrow Point General, Ward 5 West. Напечатано 8 января 2027 г. Действует до 8 апреля 2027 г. |

## What a medicine is for: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| extra water | 수분을 빼는 이뇨제 | para eliminar el exceso de líquido | 排出體內多餘水分 | để thải bớt nước dư trong người | от лишней жидкости |
| the heart | 심장약 | para el corazón | 用於心臟 | thuốc tim | для сердца |
| blood pressure | 혈압약 | para la presión arterial | 控制血壓 | thuốc huyết áp | от давления |
| cholesterol | 콜레스테롤약 | para el colesterol | 降膽固醇 | để giảm mỡ trong máu | от холестерина |
| pain | 진통제 | para el dolor | 止痛 | để giảm đau | от боли |
| blood sugar | 혈당약 | para el azúcar en la sangre | 控制血糖 | để giữ đường huyết ổn định | для контроля сахара в крови |
| blood clots | 혈전 예방약 | para prevenir coágulos de sangre | 預防血栓 | để ngừa cục máu đông | от тромбов |
| an infection | 감염 치료제 | para una infección | 治療感染 | để trị nhiễm trùng | от инфекции |
| heartburn | 속쓰림약 | para la acidez | 治療胃灼熱 | để trị ợ nóng | от изжоги |
| breathing | 호흡을 편하게 하는 약 | para respirar mejor | 幫助呼吸 | để dễ thở hơn | для облегчения дыхания |
| sleep | 수면을 돕는 약 | para dormir | 幫助睡眠 | để dễ ngủ | для сна |
| nausea | 메스꺼움을 가라앉히는 약 | para las náuseas | 緩解噁心 | để bớt buồn nôn | от тошноты |
| the thyroid | 갑상선약 | para la tiroides | 用於甲狀腺 | thuốc tuyến giáp | для щитовидной железы |
| low potassium | 칼륨 보충제 | para el potasio bajo | 補充鉀 | để bù kali | для восполнения калия |
| swelling | 부기를 빼는 약 | para la hinchazón | 消腫 | để giảm sưng | от отёков |
| allergies | 알레르기약 | para las alergias | 治療過敏 | để trị dị ứng | от аллергии |
| constipation | 변비약 | para el estreñimiento | 治療便秘 | để trị táo bón | от запора |
| seizures | 발작 예방약 | para prevenir convulsiones | 預防抽搐 | để ngừa co giật | от судорог |

## Warning signs: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| chest pain | 가슴 통증 | dolor de pecho | 胸痛 | đau ngực | боль в груди |
| trouble breathing | 호흡 곤란 | dificultad para respirar | 呼吸困難 | khó thở | затруднённое дыхание |
| fainting | 실신 | desmayo | 暈倒 | ngất xỉu | обморок |
| one side of the face drooping | 한쪽 얼굴이 처짐 | un lado de la cara caído | 一側臉下垂 | méo một bên mặt | опущение одной стороны лица |
| sudden weakness on one side | 갑자기 몸 한쪽에 힘이 빠짐 | debilidad repentina en un lado del cuerpo | 一側身體突然無力 | đột ngột yếu một bên người | внезапная слабость с одной стороны тела |
| trouble speaking | 말이 잘 나오지 않음 | dificultad para hablar | 說話困難 | khó nói | затруднённая речь |
| new confusion | 갑자기 의식이 흐려짐 | confusión repentina | 突然神志不清 | lú lẫn đột ngột | внезапная спутанность сознания |
| bleeding that does not stop | 멈추지 않는 출혈 | sangrado que no para | 流血不止 | chảy máu không cầm được | кровотечение без остановки |
| blood in the stool | 대변에 피가 섞임 | sangre en las heces | 大便帶血 | đi tiêu ra máu | кровь в стуле |
| a seizure | 발작 | una convulsión | 抽搐 | co giật | судороги |
| blue lips | 입술이 파래짐 | labios azules | 嘴唇發紫 | môi tím tái | посиневшие губы |
| swelling of the face | 얼굴이 부음 | hinchazón de la cara | 臉部腫脹 | sưng mặt | отёк лица |
| swelling in one leg | 한쪽 다리만 부음 | hinchazón en una pierna | 單腿腫脹 | sưng một bên chân | отёк одной ноги |
| pus from the wound | 상처에서 고름이 나옴 | pus en la herida | 傷口流膿 | vết thương chảy mủ | гной из раны |
| the worst headache of your life | 지금까지 겪은 것 중 가장 심한 두통 | el peor dolor de cabeza de su vida | 這輩子最嚴重的頭痛 | cơn đau đầu dữ dội nhất từ trước đến nay | самая сильная головная боль в жизни |
| trouble waking up | 잘 깨어나지 못함 | dificultad para despertar | 難以叫醒 | khó đánh thức | трудное пробуждение |
| smell gas | 가스 냄새 | olor a gas | 聞到瓦斯味 | ngửi thấy mùi khí ga | запах газа |
| carbon monoxide alarm | 일산화탄소 경보 | alarma de monóxido de carbono | 一氧化碳警報 | chuông báo khí độc CO | сигнал датчика угарного газа |
| sparks from an outlet | 콘센트에서 불꽃이 튐 | chispas en un enchufe | 插座冒火花 | ổ điện tóe lửa | искры из розетки |

## What to do: ours

{to} is the person or place to call, with the small word the language needs.

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| call {who} | {to} 전화하세요 | llame {to} | 請致電 {who} | hãy gọi {who} | позвоните{to} |
| leave the house, then call {who} | 집 밖으로 나간 다음 {to} 전화하세요 | salga de la casa y luego llame {to} | 請先離開屋子，再致電 {who} | hãy ra khỏi nhà, rồi gọi {who} | выйдите из дома, затем позвоните{to} |
| eat or drink something sweet, then call {who} | 단 음식이나 음료를 먼저 드신 다음 {to} 전화하세요 | coma o beba algo dulce y luego llame {to} | 請先吃或喝甜的東西，再致電 {who} | hãy ăn hoặc uống đồ ngọt, rồi gọi {who} | съешьте или выпейте что-нибудь сладкое, затем позвоните{to} |
| go to the emergency room | 응급실로 가세요 | vaya a la sala de emergencias | 請去急診室 | hãy đến phòng cấp cứu | поезжайте в отделение неотложной помощи |
| throw out {foods} from the {from} | {from}에 있는 {foods} 버리세요 | tire {foods} del {from} | 請丟掉{from}裡的{foods} | hãy bỏ {foods} trong {from} | выбросьте {foods} из {from} |

## Food, and where it is: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| meat | 고기 | la carne | 肉 | thịt | мясо |
| fish | 생선 | el pescado | 魚 | cá | рыбу |
| eggs | 달걀 | los huevos | 蛋 | trứng | яйца |
| milk | 우유 | la leche | 牛奶 | sữa | молоко |
| soft cheese | 소프트 치즈 | el queso blando | 軟起司 | phô mai mềm | мягкий сыр |
| cut fruit | 잘라 둔 과일 | la fruta cortada | 切開的水果 | trái cây đã cắt | нарезанные фрукты |
| cooked food | 조리한 음식 | la comida cocinada | 煮熟的食物 | thức ăn đã nấu | готовую еду |
| baby formula | 타 놓은 분유 | la fórmula para bebé | 沖好的嬰兒奶粉 | sữa công thức đã pha | разведённую детскую смесь |
| leftovers | 남은 음식 | las sobras | 剩菜 | đồ ăn thừa | остатки еды |
| thawed food | 녹은 음식 | la comida descongelada | 已解凍的食物 | đồ đã rã đông | размороженные продукты |
| fridge | 냉장고 | refrigerador | 冰箱 | tủ lạnh | холодильника |
| freezer | 냉동고 | congelador | 冷凍櫃 | tủ đông | морозильника |

## Places: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Shelter | 대피소 | Refugio | 避難所 | Nơi trú ẩn | Убежище |
| Drinking water | 식수 | Agua potable | 飲用水 | Nước uống | Питьевая вода |
| Phone charging | 휴대전화 충전 | Carga de teléfonos | 手機充電 | Sạc điện thoại | Зарядка телефонов |
| Hot meals | 따뜻한 식사 | Comida caliente | 熱食 | Bữa ăn nóng | Горячая еда |
| Ice | 얼음 | Hielo | 冰塊 | Nước đá | Лёд |
| Cooling center | 무더위 쉼터 | Centro para refrescarse | 避暑中心 | Nơi tránh nóng | Пункт охлаждения |
| Warming center | 한파 쉼터 | Centro con calefacción | 取暖中心 | Nơi sưởi ấm | Пункт обогрева |
| Pharmacy | 약국 | Farmacia | 藥房 | Nhà thuốc | Аптека |
| Hospital | 병원 | Hospital | 醫院 | Bệnh viện | Больница |
| Pets are welcome. | 반려동물과 함께 오셔도 됩니다. | Se aceptan mascotas. | 可以帶寵物。 | Được mang theo thú cưng. | Можно с животными. |
| No pets. | 반려동물은 데려올 수 없습니다. | No se aceptan mascotas. | 不可帶寵物。 | Không nhận thú cưng. | С животными нельзя. |
| There is a wheelchair ramp. | 휠체어 경사로가 있습니다. | Hay una rampa para sillas de ruedas. | 有輪椅坡道。 | Có lối dốc cho xe lăn. | Есть пандус для колясок. |
| There is power for medical devices. | 의료 기기에 쓸 전기가 있습니다. | Hay electricidad para aparatos médicos. | 有電源可供醫療設備使用。 | Có điện cho thiết bị y tế. | Есть электричество для медицинских приборов. |
| Open day and night. | 밤낮없이 운영합니다. | Abierto día y noche. | 日夜開放。 | Mở cửa cả ngày lẫn đêm. | Открыто круглосуточно. |

## Calls and their hours: ours

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Questions | 문의 | Preguntas | 有疑問 | Khi có thắc mắc | Вопросы |
| Pill refills | 처방약 리필 | Resurtido de medicinas | 續領藥物 | Lấy thêm thuốc | Получить ещё лекарства |
| Change a visit | 진료 예약 변경 | Cambiar una cita | 更改預約 | Đổi lịch hẹn | Перенести приём |
| An interpreter | 통역이 필요할 때 | Un intérprete | 需要口譯員 | Cần thông dịch viên | Нужен переводчик |
| Nurse advice | 간호사 상담 | Consejos de una enfermera | 護士諮詢 | Y tá tư vấn | Совет медсестры |
| A ride to a visit | 통원 교통편 | Transporte para ir a una cita | 就診接送 | Xe đưa đi khám | Поездка на приём |
| Report an outage | 정전 신고 | Reportar un apagón | 通報停電 | Báo mất điện | Сообщить об отключении света |
| Report a gas leak | 가스 누출 신고 | Reportar una fuga de gas | 通報瓦斯外洩 | Báo rò rỉ khí ga | Сообщить об утечке газа |
| Help that is not an emergency | 비응급 문의 | Ayuda que no es una emergencia | 非緊急求助 | Cần giúp nhưng không khẩn cấp | Помощь в несрочных случаях |
| Poison help | 독극물 중독 상담 | Ayuda por envenenamiento | 中毒求助 | Trợ giúp khi bị ngộ độc | Помощь при отравлении |
| Someone to talk to | 마음이 힘들 때 | Alguien con quien hablar | 想找人談心 | Cần người trò chuyện | Поговорить с кем-нибудь |
| day or night | 밤낮 언제든지 | de día o de noche | 日夜均可 | bất kể ngày đêm | в любое время суток |
| weekdays | 평일 | de lunes a viernes | 平日 | các ngày trong tuần | по будням |
| daytime | 낮 시간 | durante el día | 白天 | ban ngày | днём |
| nights and weekends | 야간·주말 | noches y fines de semana | 夜間和週末 | ban đêm và cuối tuần | ночью и в выходные |

## Visits we can name: ours

A visit with another name is shown as printed.

| English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- |
| Heart clinic | 심장내과 진료 | Clínica del corazón | 心臟門診 | Phòng khám tim | Приём у кардиолога |
| Kidney clinic | 신장내과 진료 | Clínica del riñón | 腎臟門診 | Phòng khám thận | Приём у нефролога |
| Lung clinic | 호흡기내과 진료 | Clínica del pulmón | 肺部門診 | Phòng khám phổi | Приём у пульмонолога |
| Diabetes clinic | 당뇨 진료 | Clínica de diabetes | 糖尿病門診 | Phòng khám tiểu đường | Приём по диабету |
| Eye clinic | 안과 진료 | Clínica de ojos | 眼科門診 | Phòng khám mắt | Приём у окулиста |
| Surgery clinic | 외과 진료 | Clínica de cirugía | 外科門診 | Phòng khám ngoại khoa | Приём у хирурга |
| Family doctor | 주치의 진료 | Médico de familia | 家庭醫生 | Bác sĩ gia đình | Семейный врач |
| Follow-up visit | 재진 | Cita de seguimiento | 複診 | Tái khám | Повторный приём |
| Blood test | 피검사 | Análisis de sangre | 抽血檢查 | Xét nghiệm máu | Анализ крови |
| X-ray | 엑스레이 | Radiografía | 照 X 光 | Chụp X-quang | Рентген |
| Wound check | 상처 확인 | Revisión de la herida | 傷口檢查 | Kiểm tra vết thương | Осмотр раны |
| Physical therapy | 물리치료 | Fisioterapia | 物理治療 | Vật lý trị liệu | Физиотерапия |

## Words on the screen: ours

| Key | English | Korean | Spanish | Chinese (Traditional) | Vietnamese | Russian |
| --- | --- | --- | --- | --- | --- | --- |
| `ask` | Ask | 질문 | Preguntar | 提問 | Hỏi | Спросить |
| `askHint` | Ask about this sheet | 이 안내문에 대해 물어보세요 | Pregunte sobre esta hoja | 詢問這張紙的內容 | Hỏi về tờ giấy này | Спросите об этом листе |
| `listen` | Listen | 듣기 | Escuchar | 朗讀 | Nghe | Слушать |
| `stop` | Stop | 중지 | Parar | 停止 | Dừng | Стоп |
| `asPrinted` | As printed | 인쇄본 원문 | Como está impreso | 紙上原文 | Như bản in | Как напечатано |
| `tonight` | Tonight | 오늘 밤 | Esta noche | 今晚 | Tối nay | Сегодня вечером |
| `now` | Now | 지금 | Ahora | 現在 | Bây giờ | Сейчас |
| `morning` | Morning | 아침 | Mañana | 早上 | Buổi sáng | Утро |
| `noon` | Noon | 정오 | Mediodía | 中午 | Buổi trưa | Полдень |
| `evening` | Evening | 저녁 | Atardecer | 傍晚 | Buổi tối | Вечер |
| `bedtime` | Bedtime | 취침 전 | Hora de acostarse | 睡前 | Trước khi đi ngủ | Перед сном |
| `noPills` | This sheet lists no pills for this time. | 안내문에 이 시간대에 먹는 약은 적혀 있지 않습니다. | Esta hoja no indica pastillas para esta hora. | 這張紙沒有列出這個時間要服的藥。 | Tờ giấy này không ghi thuốc nào cho giờ này. | На этом листе нет таблеток на это время. |
| `pillsDue` | Pills listed for this time | 이 시간대에 먹는 약 | Pastillas para esta hora | 這個時間要服的藥 | Thuốc uống vào giờ này | Таблетки на это время |
| `over` | Over the limit on line {n} | {n}번 항목의 기준을 넘었습니다 | Pasa el límite de la línea {n} | 已超過第 {n} 行的限度 | Đã vượt giới hạn ở dòng {n} | Превышен предел в строке {n} |
| `reached` | Line {n} applies | {n}번 항목에 해당합니다 | Se aplica la línea {n} | 符合第 {n} 行的情況 | Đúng với dòng {n} | Это случай из строки {n} |
| `under` | Not over the limit on line {n} | {n}번 항목의 기준은 넘지 않았습니다 | No pasa el límite de la línea {n} | 沒有超過第 {n} 行的限度 | Chưa vượt giới hạn ở dòng {n} | Предел в строке {n} не превышен |
| `short` | Less than line {n} asks for | {n}번 항목의 기준에 못 미칩니다 | Menos de lo que pide la línea {n} | 少於第 {n} 行的要求 | Ít hơn mức ở dòng {n} | Меньше, чем указано в строке {n} |
| `notShort` | Not less than line {n} asks for | {n}번 항목의 기준 이상입니다 | No es menos de lo que pide la línea {n} | 沒有少於第 {n} 行的要求 | Không ít hơn mức ở dòng {n} | Не меньше, чем указано в строке {n} |
| `unsure` | Line {n} is about {span}, so the two cannot be compared reliably. | {n}번 항목은 {span} 기준이라 정확히 비교할 수 없습니다. | La línea {n} habla de {span}, así que no se puede comparar con seguridad. | 第 {n} 行說的是 {span}，所以無法確定。 | Dòng {n} nói về {span}, nên không thể so sánh chắc chắn. | В строке {n} указан срок {span}, поэтому точно сравнить нельзя. |
| `cannotTell` | This could not be compared reliably. Read line {n}, and call if you are not sure. | 정확히 비교할 수 없었습니다. {n}번 항목을 확인하고, 잘 모르겠으면 전화하세요. | No se pudo comparar con seguridad. Lea la línea {n} y llame si no está seguro. | 無法確定比較的結果。請看第 {n} 行，不確定就打電話。 | Không so sánh được chắc chắn. Hãy đọc dòng {n}, và gọi nếu quý vị không chắc. | Точно сравнить не удалось. Прочитайте строку {n} и позвоните, если не уверены. |
| `because` | You said “{quote}”, so there is no clear answer. | “{quote}”라고 하셔서 정확히 판단하기 어렵습니다. | Usted dijo «{quote}». Por eso no se puede asegurar. | 您說「{quote}」，所以無法確定。 | Quý vị nói “{quote}”, nên không thể nói chắc. | Вы сказали: «{quote}». Поэтому точно сказать нельзя. |
| `ifWorse` | If you or they feel worse, or you are not sure, call. | 상태가 나빠졌거나 확실하지 않으면 전화하세요. | Si se siente peor, o si no está seguro, llame. | 如果感覺更差，或者您不確定，請打電話。 | Nếu thấy mệt hơn, hoặc quý vị không chắc, hãy gọi. | Если стало хуже или вы не уверены, позвоните. |
| `callNow` | Call {who} | {to} 전화하기 | Llamar {to} | 致電 {who} | Gọi {who} | Позвонить{to} |
| `callQuestion` | Call {who} at {tel}? | {who}, {tel}번으로 전화할까요? | ¿Llamar a {who}, {tel}? | 要致電 {who}，{tel} 嗎？ | Gọi {who}, số {tel}? | Позвонить: {who}, {tel}? |
| `call` | Call | 전화하기 | Llamar | 打電話 | Gọi | Позвонить |
| `notNow` | Not now | 나중에 | Ahora no | 先不要 | Để sau | Не сейчас |
| `notOnSheet` | The sheet does not say. | 안내문에 없는 내용입니다. | La hoja no lo dice. | 這張紙沒有提到。 | Tờ giấy này không nói đến. | На этом листе этого нет. |
| `nothingAbout` | This sheet says nothing about “{quote}”. | 안내문에 없는 내용입니다: “{quote}” | Esta hoja no dice nada sobre «{quote}». | 這張紙沒有提到「{quote}」。 | Tờ giấy này không nói gì về “{quote}”. | Этого на листе нет: «{quote}». |
| `needAmount` | How much? Please enter a number. | 얼마나 되나요? 숫자로 알려 주세요. | ¿Cuánto? Escriba el número. | 是多少？請寫出數字。 | Bao nhiêu? Xin ghi con số. | Сколько? Напишите число. |
| `needUnit` | In which unit? For example kg or lb, °F or °C, feet or meters. | 단위가 무엇인가요? 예: kg 또는 lb, °F 또는 °C, 피트 또는 미터. | ¿En qué unidad? Por ejemplo, kg o lb, °F o °C, pies o metros. | 是什麼單位？例如 kg 或 lb、°F 或 °C、英尺或公尺。 | Đơn vị nào? Ví dụ kg hoặc lb, °F hoặc °C, bộ hoặc mét. | В каких единицах? Например, кг или lb, °F или °C, футы или метры. |
| `needTime` | Since when, or over how long? | 언제부터, 또는 얼마 동안인가요? | ¿Desde cuándo, o en cuánto tiempo? | 從什麼時候開始，或者持續多久？ | Từ khi nào, hoặc trong bao lâu? | С какого времени или за какой срок? |
| `signedBy` | Signed by {who} | {who} 서명 | Firmado por {who} | 由 {who} 簽署 | Có chữ ký của {who} | Подписано: {who} |
| `signedUnchecked` | Signed, sender not checked yet | 서명 있음, 발신처 미확인 | Firmado, remitente aún sin verificar | 已簽署，尚未核對發出者 | Đã ký, chưa kiểm tra nơi gửi | Подписано, отправитель ещё не проверен |
| `notSigned` | Not signed | 서명 없음 | Sin firma | 未簽署 | Chưa ký | Без подписи |
| `changed` | Changed after it was signed. Do not use this sheet. | 서명 후 내용이 변경되었습니다. 이 안내문을 사용하지 마세요. | Se cambió después de firmarse. No use esta hoja. | 簽署後內容被更改。請勿使用這張紙。 | Đã bị sửa sau khi ký. Đừng dùng tờ giấy này. | Лист изменён после подписи. Не пользуйтесь им. |
| `pastDate` | This sheet was good until {date}. Ask for a new one. | 이 안내문은 {date}까지 유효했습니다. 새 안내문을 받으세요. | Esta hoja era válida hasta el {date}. Pida una nueva. | 這張紙的有效期到 {date} 為止。請索取新的。 | Tờ giấy này chỉ có giá trị đến {date}. Hãy xin tờ mới. | Срок действия этого листа: до {date} Попросите новый. |
| `helperWords` | The helper's own words | 도우미가 덧붙인 말 | Palabras del asistente | 小幫手的話 | Lời của trợ lý | Слова помощника |
| `heldBack` | The helper's reply is not shown. Please read the printed lines. | 도우미의 답변은 표시하지 않습니다. 안내문의 항목을 확인하세요. | No se muestran las palabras del asistente. Lea las líneas. | 小幫手的話沒有顯示。請看紙上的內容。 | Lời của trợ lý không được hiển thị. Xin đọc các dòng. | Слова помощника не показаны. Читайте строки. |
| `noModel` | The helper is not available. You can still read the lines and check the limits. | 지금은 도우미를 사용할 수 없습니다. 항목 보기와 기준 확인은 그대로 쓸 수 있습니다. | No hay asistente ahora. Las líneas y los límites siguen funcionando. | 目前沒有小幫手。紙上的內容和限度檢查仍可使用。 | Hiện không có trợ lý. Các dòng và giới hạn vẫn dùng được. | Помощника сейчас нет. Строки и пределы работают. |
| `offline` | You are offline. This sheet still works. | 인터넷이 끊겼지만 이 안내문은 계속 사용할 수 있습니다. | Sin conexión. Esta hoja sigue funcionando. | 沒有網路。這張紙仍可使用。 | Không có mạng. Tờ giấy này vẫn dùng được. | Нет сети. Этот лист всё равно работает. |
| `scan` | Scan a sheet | 안내문 스캔 | Escanear una hoja | 掃描紙張 | Quét tờ giấy | Сканировать лист |
| `openPicture` | Open a picture | 사진 열기 | Abrir una foto | 開啟圖片 | Mở ảnh | Открыть снимок |
| `language` | Language | 언어 | Idioma | 語言 | Ngôn ngữ | Язык |
| `lines` | Lines | 항목 | Líneas | 內容 | Các dòng | Строки |
| `consentTitle` | Ask {site}? | {site}에 물어볼까요? | ¿Preguntar a {site}? | 要詢問 {site} 嗎？ | Hỏi {site}? | Спросить у {site}? |
| `consentBody` | Only the sheet number and your question will be sent to {site}. | {site}에는 안내문 번호와 질문만 보냅니다. | Solo se enviarán a {site} el número de la hoja y su pregunta. | 只會把紙張編號和您的問題傳給 {site}。 | Chỉ gửi số của tờ giấy và câu hỏi của quý vị đến {site}. | В {site} будут отправлены только номер листа и ваш вопрос. |
| `consentYes` | Send | 보내기 | Enviar | 傳送 | Gửi | Отправить |
| `consentNo` | Do not send | 보내지 않음 | No enviar | 不傳送 | Không gửi | Не отправлять |
| `ourTranslation` | Our own translation, not yet checked by a professional translator. | 자체 번역입니다. 전문 번역가의 검수는 아직 받지 않았습니다. | Traducción nuestra. Aún no la ha revisado un traductor profesional. | 我們的翻譯，尚未經專業翻譯人員審核。 | Bản dịch của chúng tôi. Chưa được dịch giả chuyên nghiệp kiểm tra. | Наш перевод. Профессиональный переводчик его ещё не проверял. |
| `boardTranslation` | Pill directions: official wording of the California State Board of Pharmacy. | 약 복용법: 캘리포니아주 약사위원회의 공식 문구입니다. | Indicaciones de las pastillas: texto oficial de la Junta de Farmacia de California. | 服藥說明：採用加州藥劑委員會的官方用語。 | Hướng dẫn uống thuốc: lời chính thức của Hội đồng Dược California. | Как принимать таблетки: официальный текст Фармацевтического совета Калифорнии. |
| `medicines` | Medicines | 약 | Medicinas | 藥物 | Thuốc | Лекарства |
| `every-day` | Every day | 매일 할 일 | Todos los días | 每天 | Mỗi ngày | Каждый день |
| `call-if` | Call if | 이럴 때 전화하세요 | Llame si | 何時要打電話 | Gọi khi | Когда звонить |
| `emergency` | Emergency | 응급 상황 | Emergencia | 緊急情況 | Khẩn cấp | Экстренный случай |
| `next` | What is next | 다음 일정 | Lo que sigue | 接下來 | Sắp tới | Что дальше |
| `questions` | Questions | 문의 | Preguntas | 有疑問 | Thắc mắc | Вопросы |
| `food-medicine` | Food and medicine | 음식과 약 | Comida y medicinas | 食物和藥物 | Thức ăn và thuốc | Еда и лекарства |
| `stay-safe` | Stay safe | 안전 수칙 | Para su seguridad | 注意安全 | Giữ an toàn | Безопасность |
| `where-to-go` | Where to go | 가야 할 곳 | A dónde ir | 去哪裡 | Đi đâu | Куда идти |
| `who-to-call` | Who to call | 연락처 | A quién llamar | 打給誰 | Gọi cho ai | Кому звонить |
| `notes` | Notes | 메모 | Notas | 備註 | Ghi chú | Заметки |

5 translations of 52 sentences and 61 screen words.
