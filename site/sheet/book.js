// The phrase book: every fixed word the sheet can print, in six languages, one row per phrase.
// Columns: id | English | Korean | Spanish | Traditional Chinese | Vietnamese | Russian.
// English is what the paper prints and what lines.js parses, so a change here changes the printed language.
// Slots in braces are filled by code. A form with ";" is one;many (Russian: one;few;many) and "#" is the number.

export const CODES = ["en", "ko", "es", "zh", "vi", "ru"];

/** @typedef {Record<string, Record<string, string>>} Table */

/** @param {string} text @returns {Table} */
export function table(text) {
  return Object.fromEntries(text.trim().split("\n").map((row) => {
    const [id, ...cells] = row.split("|").map((cell) => cell.trim());
    return [id, Object.fromEntries(CODES.map((code, i) => [code, cells[i]]))];
  }));
}

export const PURPOSES = table(`
extra-water | extra water | 수분을 빼는 이뇨제 | para eliminar el exceso de líquido | 排出體內多餘水分 | để thải bớt nước dư trong người | от лишней жидкости
heart | the heart | 심장약 | para el corazón | 用於心臟 | thuốc tim | для сердца
blood-pressure | blood pressure | 혈압약 | para la presión arterial | 控制血壓 | thuốc huyết áp | от давления
cholesterol | cholesterol | 콜레스테롤약 | para el colesterol | 降膽固醇 | để giảm mỡ trong máu | от холестерина
pain | pain | 진통제 | para el dolor | 止痛 | để giảm đau | от боли
blood-sugar | blood sugar | 혈당약 | para el azúcar en la sangre | 控制血糖 | để giữ đường huyết ổn định | для контроля сахара в крови
blood-clots | blood clots | 혈전 예방약 | para prevenir coágulos de sangre | 預防血栓 | để ngừa cục máu đông | от тромбов
infection | an infection | 감염 치료제 | para una infección | 治療感染 | để trị nhiễm trùng | от инфекции
heartburn | heartburn | 속쓰림약 | para la acidez | 治療胃灼熱 | để trị ợ nóng | от изжоги
breathing | breathing | 호흡을 편하게 하는 약 | para respirar mejor | 幫助呼吸 | để dễ thở hơn | для облегчения дыхания
sleep | sleep | 수면을 돕는 약 | para dormir | 幫助睡眠 | để dễ ngủ | для сна
nausea | nausea | 메스꺼움을 가라앉히는 약 | para las náuseas | 緩解噁心 | để bớt buồn nôn | от тошноты
thyroid | the thyroid | 갑상선약 | para la tiroides | 用於甲狀腺 | thuốc tuyến giáp | для щитовидной железы
low-potassium | low potassium | 칼륨 보충제 | para el potasio bajo | 補充鉀 | để bù kali | для восполнения калия
swelling | swelling | 부기를 빼는 약 | para la hinchazón | 消腫 | để giảm sưng | от отёков
allergies | allergies | 알레르기약 | para las alergias | 治療過敏 | để trị dị ứng | от аллергии
constipation | constipation | 변비약 | para el estreñimiento | 治療便秘 | để trị táo bón | от запора
seizures | seizures | 발작 예방약 | para prevenir convulsiones | 預防抽搐 | để ngừa co giật | от судорог
`);

export const SIGNS = table(`
chest-pain | chest pain | 가슴 통증 | dolor de pecho | 胸痛 | đau ngực | боль в груди
trouble-breathing | trouble breathing | 호흡 곤란 | dificultad para respirar | 呼吸困難 | khó thở | затруднённое дыхание
fainting | fainting | 실신 | desmayo | 暈倒 | ngất xỉu | обморок
face-drooping | one side of the face drooping | 한쪽 얼굴이 처짐 | un lado de la cara caído | 一側臉下垂 | méo một bên mặt | опущение одной стороны лица
weak-side | sudden weakness on one side | 갑자기 몸 한쪽에 힘이 빠짐 | debilidad repentina en un lado del cuerpo | 一側身體突然無力 | đột ngột yếu một bên người | внезапная слабость с одной стороны тела
trouble-speaking | trouble speaking | 말이 잘 나오지 않음 | dificultad para hablar | 說話困難 | khó nói | затруднённая речь
confusion | new confusion | 갑자기 의식이 흐려짐 | confusión repentina | 突然神志不清 | lú lẫn đột ngột | внезапная спутанность сознания
heavy-bleeding | bleeding that does not stop | 멈추지 않는 출혈 | sangrado que no para | 流血不止 | chảy máu không cầm được | кровотечение без остановки
blood-in-stool | blood in the stool | 대변에 피가 섞임 | sangre en las heces | 大便帶血 | đi tiêu ra máu | кровь в стуле
seizure | a seizure | 발작 | una convulsión | 抽搐 | co giật | судороги
blue-lips | blue lips | 입술이 파래짐 | labios azules | 嘴唇發紫 | môi tím tái | посиневшие губы
face-swelling | swelling of the face | 얼굴이 부음 | hinchazón de la cara | 臉部腫脹 | sưng mặt | отёк лица
leg-swelling | swelling in one leg | 한쪽 다리만 부음 | hinchazón en una pierna | 單腿腫脹 | sưng một bên chân | отёк одной ноги
wound-pus | pus from the wound | 상처에서 고름이 나옴 | pus en la herida | 傷口流膿 | vết thương chảy mủ | гной из раны
worst-headache | the worst headache of your life | 지금까지 겪은 것 중 가장 심한 두통 | el peor dolor de cabeza de su vida | 這輩子最嚴重的頭痛 | cơn đau đầu dữ dội nhất từ trước đến nay | самая сильная головная боль в жизни
hard-to-wake | trouble waking up | 잘 깨어나지 못함 | dificultad para despertar | 難以叫醒 | khó đánh thức | трудное пробуждение
smell-gas | smell gas | 가스 냄새 | olor a gas | 聞到瓦斯味 | ngửi thấy mùi khí ga | запах газа
co-alarm | carbon monoxide alarm | 일산화탄소 경보 | alarma de monóxido de carbono | 一氧化碳警報 | chuông báo khí độc CO | сигнал датчика угарного газа
sparks | sparks from an outlet | 콘센트에서 불꽃이 튐 | chispas en un enchufe | 插座冒火花 | ổ điện tóe lửa | искры из розетки
`);

export const FOODS = table(`
meat | meat | 고기 | la carne | 肉 | thịt | мясо
fish | fish | 생선 | el pescado | 魚 | cá | рыбу
eggs | eggs | 달걀 | los huevos | 蛋 | trứng | яйца
milk | milk | 우유 | la leche | 牛奶 | sữa | молоко
soft-cheese | soft cheese | 소프트 치즈 | el queso blando | 軟起司 | phô mai mềm | мягкий сыр
cut-fruit | cut fruit | 잘라 둔 과일 | la fruta cortada | 切開的水果 | trái cây đã cắt | нарезанные фрукты
cooked-food | cooked food | 조리한 음식 | la comida cocinada | 煮熟的食物 | thức ăn đã nấu | готовую еду
baby-formula | baby formula | 타 놓은 분유 | la fórmula para bebé | 沖好的嬰兒奶粉 | sữa công thức đã pha | разведённую детскую смесь
leftovers | leftovers | 남은 음식 | las sobras | 剩菜 | đồ ăn thừa | остатки еды
thawed-food | thawed food | 녹은 음식 | la comida descongelada | 已解凍的食物 | đồ đã rã đông | размороженные продукты
`);

export const FROM = table(`
fridge | fridge | 냉장고 | refrigerador | 冰箱 | tủ lạnh | холодильника
freezer | freezer | 냉동고 | congelador | 冷凍櫃 | tủ đông | морозильника
`);

// {to} is the person or place to call, with the small word its language needs in front or behind.
export const THENS = table(`
call | call {who} | {to} 전화하세요 | llame {to} | 請致電 {who} | hãy gọi {who} | позвоните{to}
leave-then-call | leave the house, then call {who} | 집 밖으로 나간 다음 {to} 전화하세요 | salga de la casa y luego llame {to} | 請先離開屋子，再致電 {who} | hãy ra khỏi nhà, rồi gọi {who} | выйдите из дома, затем позвоните{to}
sweet-then-call | eat or drink something sweet, then call {who} | 단 음식이나 음료를 먼저 드신 다음 {to} 전화하세요 | coma o beba algo dulce y luego llame {to} | 請先吃或喝甜的東西，再致電 {who} | hãy ăn hoặc uống đồ ngọt, rồi gọi {who} | съешьте или выпейте что-нибудь сладкое, затем позвоните{to}
go | go to the emergency room | 응급실로 가세요 | vaya a la sala de emergencias | 請去急診室 | hãy đến phòng cấp cứu | поезжайте в отделение неотложной помощи
throw-out | throw out {foods} from the {from} | {from}에 있는 {foods} 버리세요 | tire {foods} del {from} | 請丟掉{from}裡的{foods} | hãy bỏ {foods} trong {from} | выбросьте {foods} из {from}
`);

export const PLACES = table(`
shelter | Shelter | 대피소 | Refugio | 避難所 | Nơi trú ẩn | Убежище
water | Drinking water | 식수 | Agua potable | 飲用水 | Nước uống | Питьевая вода
charging | Phone charging | 휴대전화 충전 | Carga de teléfonos | 手機充電 | Sạc điện thoại | Зарядка телефонов
meals | Hot meals | 따뜻한 식사 | Comida caliente | 熱食 | Bữa ăn nóng | Горячая еда
ice | Ice | 얼음 | Hielo | 冰塊 | Nước đá | Лёд
cooling | Cooling center | 무더위 쉼터 | Centro para refrescarse | 避暑中心 | Nơi tránh nóng | Пункт охлаждения
warming | Warming center | 한파 쉼터 | Centro con calefacción | 取暖中心 | Nơi sưởi ấm | Пункт обогрева
pharmacy | Pharmacy | 약국 | Farmacia | 藥房 | Nhà thuốc | Аптека
hospital | Hospital | 병원 | Hospital | 醫院 | Bệnh viện | Больница
`);

export const EXTRAS = table(`
pets-welcome | Pets are welcome. | 반려동물과 함께 오셔도 됩니다. | Se aceptan mascotas. | 可以帶寵物。 | Được mang theo thú cưng. | Можно с животными.
no-pets | No pets. | 반려동물은 데려올 수 없습니다. | No se aceptan mascotas. | 不可帶寵物。 | Không nhận thú cưng. | С животными нельзя.
ramp | There is a wheelchair ramp. | 휠체어 경사로가 있습니다. | Hay una rampa para sillas de ruedas. | 有輪椅坡道。 | Có lối dốc cho xe lăn. | Есть пандус для колясок.
device-power | There is power for medical devices. | 의료 기기에 쓸 전기가 있습니다. | Hay electricidad para aparatos médicos. | 有電源可供醫療設備使用。 | Có điện cho thiết bị y tế. | Есть электричество для медицинских приборов.
all-night | Open day and night. | 밤낮없이 운영합니다. | Abierto día y noche. | 日夜開放。 | Mở cửa cả ngày lẫn đêm. | Открыто круглосуточно.
`);

export const TOPICS = table(`
questions | Questions | 문의 | Preguntas | 有疑問 | Khi có thắc mắc | Вопросы
refills | Pill refills | 처방약 리필 | Resurtido de medicinas | 續領藥物 | Lấy thêm thuốc | Получить ещё лекарства
change-visit | Change a visit | 진료 예약 변경 | Cambiar una cita | 更改預約 | Đổi lịch hẹn | Перенести приём
interpreter | An interpreter | 통역이 필요할 때 | Un intérprete | 需要口譯員 | Cần thông dịch viên | Нужен переводчик
nurse | Nurse advice | 간호사 상담 | Consejos de una enfermera | 護士諮詢 | Y tá tư vấn | Совет медсестры
ride | A ride to a visit | 통원 교통편 | Transporte para ir a una cita | 就診接送 | Xe đưa đi khám | Поездка на приём
report-outage | Report an outage | 정전 신고 | Reportar un apagón | 通報停電 | Báo mất điện | Сообщить об отключении света
report-gas | Report a gas leak | 가스 누출 신고 | Reportar una fuga de gas | 通報瓦斯外洩 | Báo rò rỉ khí ga | Сообщить об утечке газа
not-emergency | Help that is not an emergency | 비응급 문의 | Ayuda que no es una emergencia | 非緊急求助 | Cần giúp nhưng không khẩn cấp | Помощь в несрочных случаях
poison | Poison help | 독극물 중독 상담 | Ayuda por envenenamiento | 中毒求助 | Trợ giúp khi bị ngộ độc | Помощь при отравлении
talk | Someone to talk to | 마음이 힘들 때 | Alguien con quien hablar | 想找人談心 | Cần người trò chuyện | Поговорить с кем-нибудь
`);

export const HOURS = table(`
any | day or night | 밤낮 언제든지 | de día o de noche | 日夜均可 | bất kể ngày đêm | в любое время суток
weekdays | weekdays | 평일 | de lunes a viernes | 平日 | các ngày trong tuần | по будням
daytime | daytime | 낮 시간 | durante el día | 白天 | ban ngày | днём
nights | nights and weekends | 야간·주말 | noches y fines de semana | 夜間和週末 | ban đêm và cuối tuần | ночью и в выходные
`);

// A visit keeps any printed name. These common ones are also said in the reader's language.
export const VISITS = table(`
Heart clinic | Heart clinic | 심장내과 진료 | Clínica del corazón | 心臟門診 | Phòng khám tim | Приём у кардиолога
Kidney clinic | Kidney clinic | 신장내과 진료 | Clínica del riñón | 腎臟門診 | Phòng khám thận | Приём у нефролога
Lung clinic | Lung clinic | 호흡기내과 진료 | Clínica del pulmón | 肺部門診 | Phòng khám phổi | Приём у пульмонолога
Diabetes clinic | Diabetes clinic | 당뇨 진료 | Clínica de diabetes | 糖尿病門診 | Phòng khám tiểu đường | Приём по диабету
Eye clinic | Eye clinic | 안과 진료 | Clínica de ojos | 眼科門診 | Phòng khám mắt | Приём у окулиста
Surgery clinic | Surgery clinic | 외과 진료 | Clínica de cirugía | 外科門診 | Phòng khám ngoại khoa | Приём у хирурга
Family doctor | Family doctor | 주치의 진료 | Médico de familia | 家庭醫生 | Bác sĩ gia đình | Семейный врач
Follow-up visit | Follow-up visit | 재진 | Cita de seguimiento | 複診 | Tái khám | Повторный приём
Blood test | Blood test | 피검사 | Análisis de sangre | 抽血檢查 | Xét nghiệm máu | Анализ крови
X-ray | X-ray | 엑스레이 | Radiografía | 照 X 光 | Chụp X-quang | Рентген
Wound check | Wound check | 상처 확인 | Revisión de la herida | 傷口檢查 | Kiểm tra vết thương | Осмотр раны
Physical therapy | Physical therapy | 물리치료 | Fisioterapia | 物理治療 | Vật lý trị liệu | Физиотерапия
`);

/** Fixed sentences. `values` gives [what is counted, least, most] for each number. */
export const DO_GROUPS = /** @type {Record<string, { group: string, values?: [string, number, number][] }>} */ ({
  "weigh-morning": { group: "every-day" }, "write-weight": { group: "every-day" },
  walk: { group: "every-day", values: [["minute", 1, 60], ["time", 1, 6]] },
  "deep-breaths": { group: "every-day", values: [["time", 2, 20]] },
  "feet-up": { group: "every-day" }, "with-food": { group: "medicines" }, "finish-antibiotic": { group: "medicines" },
  "no-grapefruit": { group: "medicines" }, "no-driving": { group: "medicines" },
  "wound-dry": { group: "every-day" }, "no-baths": { group: "every-day", values: [["day", 1, 60]] },
  "no-alcohol": { group: "every-day" }, "no-smoking": { group: "every-day" }, "bring-sheet": { group: "next" },
  "keep-fridge-closed": { group: "food-medicine" }, "keep-insulin-below": { group: "food-medicine", values: [["F", 40, 100]] },
  "boil-water": { group: "stay-safe", values: [["minute", 1, 10]] },
  "generator-outside": { group: "stay-safe", values: [["foot", 10, 100]] },
  "no-flood-water": { group: "stay-safe" }, "no-grill-inside": { group: "stay-safe" },
  "store-water": { group: "stay-safe", values: [["gallon", 1, 5]] },
  flashlights: { group: "stay-safe" }, "downed-lines": { group: "stay-safe" }, unplug: { group: "stay-safe" },
  "charge-now": { group: "stay-safe" }, "check-neighbors": { group: "stay-safe" },
});

/**
 * What a limit can be about. units: [least, most, decimals]. dirs: how it is passed.
 * @type {Record<string, { type: "limit" | "cap", group: string, dirs?: string[], span?: boolean, per?: string | null,
 *   units: Record<string, [number, number, number]>, then?: string[] }>}
 */
export const MEASURES = {
  weight: { type: "limit", group: "call-if", dirs: ["up", "down"], span: true, units: { lb: [1, 50, 1], kg: [0.5, 25, 1] }, then: ["call", "go"] },
  fever: { type: "limit", group: "call-if", dirs: ["at-least"], units: { F: [99, 106, 1], C: [37, 41, 1] }, then: ["call", "go"] },
  "blood-sugar": { type: "limit", group: "call-if", dirs: ["at-least", "at-most"], units: { "mg/dL": [40, 600, 0], "mmol/L": [2, 33, 1] }, then: ["call", "sweet-then-call", "go"] },
  "blood-pressure": { type: "limit", group: "call-if", dirs: ["at-least", "at-most"], units: { mmHg: [70, 250, 0] }, then: ["call", "go"] },
  pulse: { type: "limit", group: "call-if", dirs: ["at-least", "at-most"], units: { bpm: [30, 200, 0] }, then: ["call", "go"] },
  oxygen: { type: "limit", group: "call-if", dirs: ["at-most"], units: { "%": [70, 99, 0] }, then: ["call", "go"] },
  "no-urine": { type: "limit", group: "call-if", dirs: ["at-least"], units: { hours: [1, 48, 0] }, then: ["call", "go"] },
  "no-stool": { type: "limit", group: "call-if", dirs: ["at-least"], units: { days: [1, 14, 0] }, then: ["call", "go"] },
  vomiting: { type: "limit", group: "call-if", dirs: ["at-least"], units: { hours: [1, 72, 0] }, then: ["call", "go"] },
  "power-out": { type: "limit", group: "food-medicine", dirs: ["at-least"], units: { hours: [1, 96, 0], days: [1, 14, 0] }, then: ["throw-out", "call"] },
  sodium: { type: "cap", group: "every-day", per: "day", units: { mg: [500, 6000, 0], g: [0.5, 6, 1] } },
  drinks: { type: "cap", group: "every-day", per: "day", units: { L: [0.5, 5, 2], mL: [500, 5000, 0], cups: [1, 20, 1], oz: [8, 160, 0] } },
  acetaminophen: { type: "cap", group: "medicines", per: "day", units: { mg: [325, 4000, 0], g: [1, 4, 2] } },
  lifting: { type: "cap", group: "every-day", per: null, units: { lb: [1, 100, 0], kg: [0.5, 50, 1] } },
  "insulin-warm": { type: "cap", group: "food-medicine", per: null, units: { days: [1, 60, 0] } },
};

/** The sentences themselves. The first word of the id is the line's type. */
export const SENTENCES = table(`
med | {name} {strength}, for {purpose}: {doses}. | {name} {strength}, {purpose}: {doses}. | {name} {strength}, {purpose}: {doses}. | {name} {strength}，{purpose}：{doses}。 | {name} {strength}, {purpose}: {doses}. | {name} {strength}, {purpose}: {doses}.
med need | {name} {strength}, for {purpose}: take {pills} only when you need it, at least {hours} apart, no more than {max} a day. | {name} {strength}, {purpose}: 필요할 때만 {pills}을 복용하십시오. {hours} 이상 간격을 두고, 하루에 {max}을 넘기지 마십시오. | {name} {strength}, {purpose}: Tome {pills} solo cuando lo necesite, con al menos {hours} entre tomas, y no más de {max} al día. | {name} {strength}，{purpose}：只在需要時服{pills}，每次至少相隔 {hours}，一天不要超過{max}。 | {name} {strength}, {purpose}: Chỉ uống {pills} khi cần, mỗi lần cách nhau ít nhất {hours}, không quá {max} một ngày. | {name} {strength}, {purpose}: Принимать {pills} только при необходимости, перерыв минимум {hours}, максимум {max} в день.
stop | Do not take {items}. | 다음 약은 드시지 마세요: {items}. | No tome {items}. | 請勿服用 {items}。 | Không uống {items}. | Не принимайте {items}.
cap sodium | Sodium: no more than {a} a day. | 나트륨: 하루에 {a}을 넘기지 마세요. | Sodio: no más de {a} al día. | 鈉：一天不要超過 {a}。 | Natri: không quá {a} một ngày. | Натрий: максимум {a} в день.
cap drinks | Drinks: no more than {a} a day. | 물과 음료: 하루에 {a}를 넘기지 마세요. | Bebidas, incluida el agua: no más de {a} al día. | 水和飲料：一天不要超過 {a}。 | Nước và đồ uống: không quá {a} một ngày. | Вода и другие напитки: максимум {a} в день.
cap acetaminophen | Acetaminophen (Tylenol): no more than {a} a day. | Acetaminophen (Tylenol): 하루에 {a}을 넘기지 마세요. | Acetaminophen (Tylenol): no más de {a} al día. | Acetaminophen（Tylenol）：一天不要超過 {a}。 | Acetaminophen (Tylenol): không quá {a} một ngày. | Acetaminophen (Tylenol): максимум {a} в день.
cap lifting | Lifting: no more than {a}. | {a}보다 무거운 물건은 들지 마세요. | No levante más de {a}. | 提重物不要超過 {a}。 | Không nâng vật nặng quá {a}. | Не поднимайте больше {a}.
cap insulin-warm | Insulin out of the fridge: no more than {a}. | 냉장고 밖에 둔 인슐린: 최대 {a}까지만 쓰세요. | Insulina fuera del refrigerador: no más de {a}. | 放在冰箱外的胰島素：不要超過 {a}。 | Insulin để ngoài tủ lạnh: không quá {a}. | Инсулин вне холодильника: максимум {a}.
limit weight up | Weight up {a} or more in {span}: {then}. | {span} 사이에 체중이 {a} 이상 늘면 {then}. | Si sube {a} o más de peso en {span}, {then}. | 如果體重在 {span}內增加 {a} 或以上，{then}。 | Nếu tăng {a} trở lên trong {span}, {then}. | Если вес вырос на {a} или больше за {span}, {then}.
limit weight down | Weight down {a} or more in {span}: {then}. | {span} 사이에 체중이 {a} 이상 줄면 {then}. | Si baja {a} o más de peso en {span}, {then}. | 如果體重在 {span}內減少 {a} 或以上，{then}。 | Nếu sụt {a} trở lên trong {span}, {then}. | Если вес снизился на {a} или больше за {span}, {then}.
limit fever at-least | Fever {a} or higher: {then}. | 열이 {a} 이상이면 {then}. | Fiebre de {a} o más: {then}. | 發燒達 {a} 或以上：{then}。 | Sốt từ {a} trở lên: {then}. | Температура {a} или выше: {then}.
limit blood-sugar at-least | Blood sugar {a} or higher: {then}. | 혈당이 {a} 이상이면 {then}. | Azúcar en la sangre de {a} o más: {then}. | 血糖達 {a} 或以上：{then}。 | Đường huyết từ {a} trở lên: {then}. | Сахар в крови {a} или выше: {then}.
limit blood-sugar at-most | Blood sugar {a} or lower: {then}. | 혈당이 {a} 이하이면 {then}. | Azúcar en la sangre de {a} o menos: {then}. | 血糖為 {a} 或以下：{then}。 | Đường huyết từ {a} trở xuống: {then}. | Сахар в крови {a} или ниже: {then}.
limit blood-pressure at-least | Top blood pressure number {a} or higher: {then}. | 수축기 혈압(위 숫자)이 {a} 이상이면 {then}. | Presión arterial, número de arriba, {a} o más: {then}. | 收縮壓（上面的數字）達 {a} 或以上：{then}。 | Huyết áp, số trên, từ {a} trở lên: {then}. | Верхнее давление {a} или выше: {then}.
limit blood-pressure at-most | Top blood pressure number {a} or lower: {then}. | 수축기 혈압(위 숫자)이 {a} 이하이면 {then}. | Presión arterial, número de arriba, {a} o menos: {then}. | 收縮壓（上面的數字）為 {a} 或以下：{then}。 | Huyết áp, số trên, từ {a} trở xuống: {then}. | Верхнее давление {a} или ниже: {then}.
limit pulse at-least | Pulse {a} or higher: {then}. | 맥박이 분당 {a}회 이상이면 {then}. | Pulso de {a} o más: {then}. | 脈搏每分鐘 {a} 下或以上：{then}。 | Mạch từ {a} trở lên: {then}. | Пульс {a} или выше: {then}.
limit pulse at-most | Pulse {a} or lower: {then}. | 맥박이 분당 {a}회 이하이면 {then}. | Pulso de {a} o menos: {then}. | 脈搏每分鐘 {a} 下或以下：{then}。 | Mạch từ {a} trở xuống: {then}. | Пульс {a} или ниже: {then}.
limit oxygen at-most | Oxygen level {a} or lower: {then}. | 산소포화도가 {a} 이하이면 {then}. | Nivel de oxígeno de {a} o menos: {then}. | 血氧為 {a} 或以下：{then}。 | Nồng độ oxy từ {a} trở xuống: {then}. | Кислород в крови {a} или ниже: {then}.
limit no-urine at-least | No urine for {a} or more: {then}. | {a} 이상 소변을 못 보면 {then}. | Sin orinar por {a} o más: {then}. | {a}或以上沒有小便：{then}。 | Không đi tiểu từ {a} trở lên: {then}. | Нет мочи {a} или дольше: {then}.
limit no-stool at-least | No bowel movement for {a} or more: {then}. | {a} 이상 대변을 못 보면 {then}. | Sin evacuar el intestino por {a} o más: {then}. | {a}或以上沒有大便：{then}。 | Không đi tiêu từ {a} trở lên: {then}. | Нет стула {a} или дольше: {then}.
limit vomiting at-least | Throwing up for {a} or more: {then}. | {a} 이상 계속 토하면 {then}. | Vómitos por {a} o más: {then}. | 持續嘔吐 {a}或以上：{then}。 | Nôn ói từ {a} trở lên: {then}. | Рвота {a} или дольше: {then}.
limit power-out at-least | Power out {a} or more: {then}. | 정전이 {a} 이상 계속되면 {then}. | Sin luz por {a} o más: {then}. | 停電 {a}或以上：{then}。 | Mất điện từ {a} trở lên: {then}. | Нет света {a} или дольше: {then}.
urgent | {signs}: {then}. | {signs}: {then}. | {signs}: {then}. | {signs}：{then}。 | {signs}: {then}. | {signs}: {then}.
visit | {what}: {at}, {place}. | {what}: {at}, {place}. | {what}: {at}, {place}. | {what}：{at}，{place}。 | {what}: {at}, {place}. | {what}: {at}, {place}.
place | {kind}: {name}, {address}.{extra} | {kind}: {name}, {address}.{extra} | {kind}: {name}, {address}.{extra} | {kind}：{name}，{address}。{extra} | {kind}: {name}, {address}.{extra} | {kind}: {name}, {address}.{extra}
call | {topic}{hours}: {who}, {tel}. | {topic}{hours}: {who}, {tel}. | {topic}{hours}: {who}, {tel}. | {topic}{hours}：{who}，{tel}。 | {topic}{hours}: {who}, {tel}. | {topic}{hours}: {who}, {tel}.
do weigh-morning | Weigh yourself every morning. | 매일 아침 체중을 재세요. | Pésese todas las mañanas. | 每天早上量體重。 | Cân mỗi buổi sáng. | Взвешивайтесь каждое утро.
do write-weight | Write down your weight every day. | 체중을 매일 적어 두세요. | Anote su peso todos los días. | 每天記下體重。 | Ghi lại cân nặng mỗi ngày. | Записывайте свой вес каждый день.
do walk | Walk for {v0}, {v1} a day. | 하루 {v1}, {v0}씩 걸으세요. | Camine {v0}, {v1} al día. | 每天走路 {v1}，每次 {v0}。 | Đi bộ {v0}, {v1} mỗi ngày. | Ходите пешком по {v0}, {v1} в день.
do deep-breaths | Breathe in deeply {v0} every hour while you are awake. | 깨어 있는 동안 한 시간마다 {v0}씩 심호흡하세요. | Mientras no duerma, respire hondo {v0} cada hora. | 醒著的時候，每小時深呼吸 {v0}。 | Khi thức, mỗi giờ hít thật sâu {v0}. | Пока не спите, каждый час делайте глубокий вдох {v0}.
do feet-up | Put your feet up when you sit. | 앉아 있을 때는 다리를 올려 두세요. | Ponga los pies en alto cuando se siente. | 坐著時把腳抬高。 | Gác chân lên cao khi ngồi. | Когда сидите, держите ноги приподнятыми.
do with-food | Take your pills with food. | 약은 음식과 함께 드세요. | Tome sus pastillas con comida. | 藥丸要和食物一起服用。 | Uống thuốc cùng với thức ăn. | Принимайте таблетки во время еды.
do finish-antibiotic | Take all of your antibiotic, even when you feel better. | 증상이 좋아져도 항생제는 끝까지 다 드세요. | Tómese todo el antibiótico, aunque ya se sienta mejor. | 即使感覺好轉，也要把抗生素全部服完。 | Uống hết thuốc kháng sinh, dù đã thấy khỏe hơn. | Пропейте весь курс антибиотика, даже если стало лучше.
do no-grapefruit | Do not eat grapefruit or drink its juice. | 자몽과 자몽 주스는 드시지 마세요. | No coma toronja ni tome su jugo. | 不要吃葡萄柚，也不要喝葡萄柚汁。 | Không ăn bưởi chùm hoặc uống nước ép bưởi chùm. | Не ешьте грейпфрут и не пейте грейпфрутовый сок.
do no-driving | Do not drive while you take pain pills. | 진통제를 드시는 동안에는 운전하지 마세요. | No maneje mientras tome pastillas para el dolor. | 服用止痛藥期間不要開車。 | Không lái xe khi đang dùng thuốc giảm đau. | Не садитесь за руль, пока принимаете обезболивающие.
do wound-dry | Keep the wound clean and dry. | 상처를 깨끗하고 건조하게 유지하세요. | Mantenga la herida limpia y seca. | 保持傷口清潔乾燥。 | Giữ vết thương sạch và khô. | Держите рану чистой и сухой.
do no-baths | No baths or swimming for {v0}. | {v0} 동안 통목욕이나 수영을 하지 마세요. | No se bañe en tina ni nade durante {v0}. | {v0}內不要泡澡或游泳。 | Không ngâm bồn hoặc bơi trong {v0}. | Не принимайте ванну и не плавайте {v0}.
do no-alcohol | Do not drink alcohol. | 술은 드시지 마세요. | No tome alcohol. | 不要喝酒。 | Không uống rượu bia. | Не употребляйте алкоголь.
do no-smoking | Do not smoke. | 담배를 피우지 마세요. | No fume. | 不要抽菸。 | Không hút thuốc. | Не курите.
do bring-sheet | Bring this sheet and all your pills to every visit. | 진료받으러 오실 때마다 이 종이와 드시는 약을 모두 가져오세요. | Traiga esta hoja y todas sus pastillas a cada cita. | 每次看診都請帶這張紙和所有的藥。 | Mang theo tờ giấy này và tất cả thuốc của quý vị mỗi lần đi khám. | На каждый приём приносите этот лист и все свои таблетки.
do keep-fridge-closed | Keep the fridge and freezer closed. | 냉장고와 냉동고 문을 열지 마세요. | Mantenga cerrados el refrigerador y el congelador. | 冰箱和冷凍櫃的門要關好。 | Đóng kín tủ lạnh và tủ đông. | Не открывайте холодильник и морозильник.
do keep-insulin-below | Keep insulin below {v0}. | 인슐린은 {v0} 미만의 온도에서 보관하세요. | Mantenga la insulina a menos de {v0}. | 胰島素要放在低於 {v0} 的地方。 | Giữ insulin ở nhiệt độ dưới {v0}. | Храните инсулин при температуре ниже {v0}.
do boil-water | Boil tap water for {v0} before you drink it. | 수돗물은 {v0} 동안 끓인 다음 드세요. | Hierva el agua de la llave durante {v0} antes de tomarla. | 自來水要煮沸 {v0}才能喝。 | Đun sôi nước máy trong {v0} rồi mới uống. | Кипятите воду из-под крана {v0}, прежде чем пить.
do generator-outside | Run a generator outside only, {v0} or more from doors, windows and vents. | 발전기는 반드시 실외에서, 문·창문·환기구에서 {v0} 이상 떨어진 곳에서 사용하세요. | Use el generador solo afuera, a {v0} o más de puertas, ventanas y rejillas de ventilación. | 發電機只能在戶外使用，離門、窗和通風口 {v0}或以上。 | Chỉ chạy máy phát điện ở ngoài trời, cách cửa ra vào, cửa sổ và lỗ thông hơi từ {v0} trở lên. | Включайте генератор только на улице, минимум {v0} от дверей, окон и вентиляции.
do no-flood-water | Do not walk or drive through flood water. | 물에 잠긴 곳을 걷거나 차로 지나가지 마세요. | No camine ni maneje por zonas inundadas. | 不要走過或開車穿過淹水的地方。 | Không đi bộ hoặc lái xe qua nước lũ. | Не ходите и не ездите по затопленным местам.
do no-grill-inside | Never use a grill or camp stove inside. | 그릴이나 캠핑용 버너는 절대로 실내에서 쓰지 마세요. | Nunca use una parrilla ni una estufa de campamento adentro. | 絕對不要在室內使用烤爐或露營爐。 | Tuyệt đối không dùng bếp nướng hoặc bếp cắm trại trong nhà. | Никогда не используйте гриль или походную плитку в помещении.
do store-water | Store {v0} of water a day for each person. | 물은 한 사람당 하루 {v0}씩 준비해 두세요. | Guarde {v0} de agua al día por persona. | 每人每天儲備 {v0}的水。 | Trữ {v0} nước mỗi ngày cho mỗi người. | Запасите {v0} воды в день на каждого человека.
do flashlights | Use flashlights, not candles. | 촛불 대신 손전등을 쓰세요. | Use linternas, no velas. | 請用手電筒，不要用蠟燭。 | Dùng đèn pin, đừng dùng nến. | Пользуйтесь фонариками, а не свечами.
do downed-lines | Stay away from power lines on the ground. | 땅에 떨어진 전선에는 가까이 가지 마세요. | No se acerque a los cables eléctricos caídos. | 遠離掉在地上的電線。 | Tránh xa dây điện rơi dưới đất. | Не подходите к упавшим проводам.
do unplug | Unplug TVs and computers. | 텔레비전과 컴퓨터의 플러그를 뽑아 두세요. | Desenchufe televisores y computadoras. | 拔掉電視和電腦的插頭。 | Rút phích cắm ti vi và máy tính. | Отключите телевизоры и компьютеры от розетки.
do charge-now | Charge phones and medical devices now. | 휴대전화와 의료 기기를 지금 충전해 두세요. | Cargue ahora los teléfonos y los aparatos médicos. | 現在就把手機和醫療設備充好電。 | Sạc điện thoại và thiết bị y tế ngay bây giờ. | Зарядите телефоны и медицинские приборы сейчас.
do check-neighbors | Check on neighbors who live alone. | 혼자 사는 이웃의 안부를 확인하세요. | Vea cómo están los vecinos que viven solos. | 請關心獨居的鄰居。 | Hỏi thăm hàng xóm sống một mình. | Проведайте соседей, которые живут одни.
`);

export const HEADS = table(`
take-home | Going home | 퇴원 후 안내 | De regreso a casa | 出院回家須知 | Về nhà sau khi xuất viện | После выписки домой
storm | Storm sheet | 폭풍 대비 안내 | Hoja para tormentas | 風暴須知 | Hướng dẫn khi có bão | Памятка на случай бури
meta | Sheet {id} from {from}. Printed {printed}. Good until {until}. | {from}, 번호 {id}. 인쇄일 {printed}. {until}까지 유효. | Hoja {id} de {from}. Impresa el {printed}. Válida hasta el {until}. | {from}，編號 {id}。列印日期 {printed}。有效期至 {until}。 | Tờ {id} của {from}. In {printed}. Có giá trị đến {until}. | Лист {id}, {from}. Напечатано {printed} Действует до {until}
`);
