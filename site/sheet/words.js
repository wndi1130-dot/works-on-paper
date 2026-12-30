// Words of the screen around the paper, in six languages, and the door to hear().
import { table } from "./book.js";
import { fill, toward } from "./lines.js";
import { count } from "./units.js";

export { hear } from "./hear.js";

export const LANGS = [
  { id: "en", name: "English" }, { id: "ko", name: "한국어" }, { id: "es", name: "Español" },
  { id: "zh", name: "繁體中文" }, { id: "vi", name: "Tiếng Việt" }, { id: "ru", name: "Русский" },
];

/** Same columns as the phrase book: key | English | Korean | Spanish | Traditional Chinese | Vietnamese | Russian. */
export const UI = table(`
ask | Ask | 질문 | Preguntar | 提問 | Hỏi | Спросить
askHint | Ask about this sheet | 이 안내문에 대해 물어보세요 | Pregunte sobre esta hoja | 詢問這張紙的內容 | Hỏi về tờ giấy này | Спросите об этом листе
listen | Listen | 듣기 | Escuchar | 朗讀 | Nghe | Слушать
stop | Stop | 중지 | Parar | 停止 | Dừng | Стоп
asPrinted | As printed | 인쇄본 원문 | Como está impreso | 紙上原文 | Như bản in | Как напечатано
tonight | Tonight | 오늘 밤 | Esta noche | 今晚 | Tối nay | Сегодня вечером
now | Now | 지금 | Ahora | 現在 | Bây giờ | Сейчас
morning | Morning | 아침 | Mañana | 早上 | Buổi sáng | Утро
noon | Noon | 정오 | Mediodía | 中午 | Buổi trưa | Полдень
evening | Evening | 저녁 | Atardecer | 傍晚 | Buổi tối | Вечер
bedtime | Bedtime | 취침 전 | Hora de acostarse | 睡前 | Trước khi đi ngủ | Перед сном
noPills | This sheet lists no pills for this time. | 안내문에 이 시간대에 먹는 약은 적혀 있지 않습니다. | Esta hoja no indica pastillas para esta hora. | 這張紙沒有列出這個時間要服的藥。 | Tờ giấy này không ghi thuốc nào cho giờ này. | На этом листе нет таблеток на это время.
pillsDue | Pills listed for this time | 이 시간대에 먹는 약 | Pastillas para esta hora | 這個時間要服的藥 | Thuốc uống vào giờ này | Таблетки на это время
over | Over the limit on line {n} | {n}번 항목의 기준을 넘었습니다 | Pasa el límite de la línea {n} | 已超過第 {n} 行的限度 | Đã vượt giới hạn ở dòng {n} | Превышен предел в строке {n}
reached | Line {n} applies | {n}번 항목에 해당합니다 | Se aplica la línea {n} | 符合第 {n} 行的情況 | Đúng với dòng {n} | Это случай из строки {n}
under | Not over the limit on line {n} | {n}번 항목의 기준은 넘지 않았습니다 | No pasa el límite de la línea {n} | 沒有超過第 {n} 行的限度 | Chưa vượt giới hạn ở dòng {n} | Предел в строке {n} не превышен
short | Less than line {n} asks for | {n}번 항목의 기준에 못 미칩니다 | Menos de lo que pide la línea {n} | 少於第 {n} 行的要求 | Ít hơn mức ở dòng {n} | Меньше, чем указано в строке {n}
notShort | Not less than line {n} asks for | {n}번 항목의 기준 이상입니다 | No es menos de lo que pide la línea {n} | 沒有少於第 {n} 行的要求 | Không ít hơn mức ở dòng {n} | Не меньше, чем указано в строке {n}
unsure | Line {n} is about {span}, so the two cannot be compared reliably. | {n}번 항목은 {span} 기준이라 정확히 비교할 수 없습니다. | La línea {n} habla de {span}, así que no se puede comparar con seguridad. | 第 {n} 行說的是 {span}，所以無法確定。 | Dòng {n} nói về {span}, nên không thể so sánh chắc chắn. | В строке {n} указан срок {span}, поэтому точно сравнить нельзя.
cannotTell | This could not be compared reliably. Read line {n}, and call if you are not sure. | 정확히 비교할 수 없었습니다. {n}번 항목을 확인하고, 잘 모르겠으면 전화하세요. | No se pudo comparar con seguridad. Lea la línea {n} y llame si no está seguro. | 無法確定比較的結果。請看第 {n} 行，不確定就打電話。 | Không so sánh được chắc chắn. Hãy đọc dòng {n}, và gọi nếu quý vị không chắc. | Точно сравнить не удалось. Прочитайте строку {n} и позвоните, если не уверены.
because | You said “{quote}”, so there is no clear answer. | “{quote}”라고 하셔서 정확히 판단하기 어렵습니다. | Usted dijo «{quote}». Por eso no se puede asegurar. | 您說「{quote}」，所以無法確定。 | Quý vị nói “{quote}”, nên không thể nói chắc. | Вы сказали: «{quote}». Поэтому точно сказать нельзя.
ifWorse | If you or they feel worse, or you are not sure, call. | 상태가 나빠졌거나 확실하지 않으면 전화하세요. | Si se siente peor, o si no está seguro, llame. | 如果感覺更差，或者您不確定，請打電話。 | Nếu thấy mệt hơn, hoặc quý vị không chắc, hãy gọi. | Если стало хуже или вы не уверены, позвоните.
callNow | Call {who} | {to} 전화하기 | Llamar {to} | 致電 {who} | Gọi {who} | Позвонить{to}
callQuestion | Call {who} at {tel}? | {who}, {tel}번으로 전화할까요? | ¿Llamar a {who}, {tel}? | 要致電 {who}，{tel} 嗎？ | Gọi {who}, số {tel}? | Позвонить: {who}, {tel}?
call | Call | 전화하기 | Llamar | 打電話 | Gọi | Позвонить
notNow | Not now | 나중에 | Ahora no | 先不要 | Để sau | Не сейчас
notOnSheet | The sheet does not say. | 안내문에 없는 내용입니다. | La hoja no lo dice. | 這張紙沒有提到。 | Tờ giấy này không nói đến. | На этом листе этого нет.
nothingAbout | This sheet says nothing about “{quote}”. | 안내문에 없는 내용입니다: “{quote}” | Esta hoja no dice nada sobre «{quote}». | 這張紙沒有提到「{quote}」。 | Tờ giấy này không nói gì về “{quote}”. | Этого на листе нет: «{quote}».
needAmount | How much? Please enter a number. | 얼마나 되나요? 숫자로 알려 주세요. | ¿Cuánto? Escriba el número. | 是多少？請寫出數字。 | Bao nhiêu? Xin ghi con số. | Сколько? Напишите число.
needUnit | In which unit? For example kg or lb, °F or °C, feet or meters. | 단위가 무엇인가요? 예: kg 또는 lb, °F 또는 °C, 피트 또는 미터. | ¿En qué unidad? Por ejemplo, kg o lb, °F o °C, pies o metros. | 是什麼單位？例如 kg 或 lb、°F 或 °C、英尺或公尺。 | Đơn vị nào? Ví dụ kg hoặc lb, °F hoặc °C, bộ hoặc mét. | В каких единицах? Например, кг или lb, °F или °C, футы или метры.
needTime | Since when, or over how long? | 언제부터, 또는 얼마 동안인가요? | ¿Desde cuándo, o en cuánto tiempo? | 從什麼時候開始，或者持續多久？ | Từ khi nào, hoặc trong bao lâu? | С какого времени или за какой срок?
signedBy | Signed by {who} | {who} 서명 | Firmado por {who} | 由 {who} 簽署 | Có chữ ký của {who} | Подписано: {who}
signedUnchecked | Signed, sender not checked yet | 서명 있음, 발신처 미확인 | Firmado, remitente aún sin verificar | 已簽署，尚未核對發出者 | Đã ký, chưa kiểm tra nơi gửi | Подписано, отправитель ещё не проверен
notSigned | Not signed | 서명 없음 | Sin firma | 未簽署 | Chưa ký | Без подписи
changed | Changed after it was signed. Do not use this sheet. | 서명 후 내용이 변경되었습니다. 이 안내문을 사용하지 마세요. | Se cambió después de firmarse. No use esta hoja. | 簽署後內容被更改。請勿使用這張紙。 | Đã bị sửa sau khi ký. Đừng dùng tờ giấy này. | Лист изменён после подписи. Не пользуйтесь им.
pastDate | This sheet was good until {date}. Ask for a new one. | 이 안내문은 {date}까지 유효했습니다. 새 안내문을 받으세요. | Esta hoja era válida hasta el {date}. Pida una nueva. | 這張紙的有效期到 {date} 為止。請索取新的。 | Tờ giấy này chỉ có giá trị đến {date}. Hãy xin tờ mới. | Срок действия этого листа: до {date} Попросите новый.
helperWords | The helper's own words | 도우미가 덧붙인 말 | Palabras del asistente | 小幫手的話 | Lời của trợ lý | Слова помощника
heldBack | The helper's reply is not shown. Please read the printed lines. | 도우미의 답변은 표시하지 않습니다. 안내문의 항목을 확인하세요. | No se muestran las palabras del asistente. Lea las líneas. | 小幫手的話沒有顯示。請看紙上的內容。 | Lời của trợ lý không được hiển thị. Xin đọc các dòng. | Слова помощника не показаны. Читайте строки.
noModel | The helper is not available. You can still read the lines and check the limits. | 지금은 도우미를 사용할 수 없습니다. 항목 보기와 기준 확인은 그대로 쓸 수 있습니다. | No hay asistente ahora. Las líneas y los límites siguen funcionando. | 目前沒有小幫手。紙上的內容和限度檢查仍可使用。 | Hiện không có trợ lý. Các dòng và giới hạn vẫn dùng được. | Помощника сейчас нет. Строки и пределы работают.
offline | You are offline. This sheet still works. | 인터넷이 끊겼지만 이 안내문은 계속 사용할 수 있습니다. | Sin conexión. Esta hoja sigue funcionando. | 沒有網路。這張紙仍可使用。 | Không có mạng. Tờ giấy này vẫn dùng được. | Нет сети. Этот лист всё равно работает.
scan | Scan a sheet | 안내문 스캔 | Escanear una hoja | 掃描紙張 | Quét tờ giấy | Сканировать лист
openPicture | Open a picture | 사진 열기 | Abrir una foto | 開啟圖片 | Mở ảnh | Открыть снимок
language | Language | 언어 | Idioma | 語言 | Ngôn ngữ | Язык
lines | Lines | 항목 | Líneas | 內容 | Các dòng | Строки
consentTitle | Ask {site}? | {site}에 물어볼까요? | ¿Preguntar a {site}? | 要詢問 {site} 嗎？ | Hỏi {site}? | Спросить у {site}?
consentBody | Only the sheet number and your question will be sent to {site}. | {site}에는 안내문 번호와 질문만 보냅니다. | Solo se enviarán a {site} el número de la hoja y su pregunta. | 只會把紙張編號和您的問題傳給 {site}。 | Chỉ gửi số của tờ giấy và câu hỏi của quý vị đến {site}. | В {site} будут отправлены только номер листа и ваш вопрос.
consentYes | Send | 보내기 | Enviar | 傳送 | Gửi | Отправить
consentNo | Do not send | 보내지 않음 | No enviar | 不傳送 | Không gửi | Не отправлять
ourTranslation | Our own translation, not yet checked by a professional translator. | 자체 번역입니다. 전문 번역가의 검수는 아직 받지 않았습니다. | Traducción nuestra. Aún no la ha revisado un traductor profesional. | 我們的翻譯，尚未經專業翻譯人員審核。 | Bản dịch của chúng tôi. Chưa được dịch giả chuyên nghiệp kiểm tra. | Наш перевод. Профессиональный переводчик его ещё не проверял.
boardTranslation | Pill directions: official wording of the California State Board of Pharmacy. | 약 복용법: 캘리포니아주 약사위원회의 공식 문구입니다. | Indicaciones de las pastillas: texto oficial de la Junta de Farmacia de California. | 服藥說明：採用加州藥劑委員會的官方用語。 | Hướng dẫn uống thuốc: lời chính thức của Hội đồng Dược California. | Как принимать таблетки: официальный текст Фармацевтического совета Калифорнии.
medicines | Medicines | 약 | Medicinas | 藥物 | Thuốc | Лекарства
every-day | Every day | 매일 할 일 | Todos los días | 每天 | Mỗi ngày | Каждый день
call-if | Call if | 이럴 때 전화하세요 | Llame si | 何時要打電話 | Gọi khi | Когда звонить
emergency | Emergency | 응급 상황 | Emergencia | 緊急情況 | Khẩn cấp | Экстренный случай
next | What is next | 다음 일정 | Lo que sigue | 接下來 | Sắp tới | Что дальше
questions | Questions | 문의 | Preguntas | 有疑問 | Thắc mắc | Вопросы
food-medicine | Food and medicine | 음식과 약 | Comida y medicinas | 食物和藥物 | Thức ăn và thuốc | Еда и лекарства
stay-safe | Stay safe | 안전 수칙 | Para su seguridad | 注意安全 | Giữ an toàn | Безопасность
where-to-go | Where to go | 가야 할 곳 | A dónde ir | 去哪裡 | Đi đâu | Куда идти
who-to-call | Who to call | 연락처 | A quién llamar | 打給誰 | Gọi cho ai | Кому звонить
notes | Notes | 메모 | Notas | 備註 | Ghi chú | Заметки
`);

/**
 * @param {string} key @param {string} lang
 * @param {Record<string, any>} [values] {span} may be a line's span, { n, unit }
 */
export function ui(key, lang, values = {}) {
  const row = UI[key];
  if (!row) throw new RangeError(`There is no interface word "${key}".`);
  return fill(row[lang] ?? row.en, (name) => {
    if (name === "to") return toward(String(values.who ?? ""), lang);
    const value = values[name];
    return name === "span" && value?.unit ? count(value.n, value.unit, lang) : String(value ?? "");
  });
}
