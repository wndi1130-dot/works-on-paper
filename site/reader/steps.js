// The receipt: what happened while an answer was made, in short plain words.
// `who` acted and `what` reads on from it: "limit_watch" "compared 1.5 kg, 1 day with the limits".
// On a sheet nothing a model wrote is in here: "said" holds the lines it pointed at and the
// person's own words it quoted, as pointer.js took them. Only a plain agent's words are its own.
import { amount, count } from "../sheet/units.js";
import { ui } from "../sheet/words.js";

/** @typedef {"heard" | "asked" | "ran" | "found" | "said" | "held" | "consent" | "partner" | "failed"} Did */
/** @typedef {{ at: number, depth: number, who: string, did: Did, what: string, line?: number, ok?: boolean }} Step at: milliseconds since the question. ok: the visitor's answer to a consent or a call */

// en | ko | es | zh | vi | ru
const ORDER = ["en", "ko", "es", "zh", "vi", "ru"];
/** @type {Record<string, string>} */
const ROWS = {
  asked: "asked {to} | {to}에게 물었습니다 | preguntó a {to} | 詢問了 {to} | đã hỏi {to} | спросил у {to}",
  limit: "compared {given} with the limits | 기준과 비교: {given} | comparó {given} con los límites | 把 {given} 和限度做了比較 | đã so {given} với các giới hạn | сравнил {given} с пределами",
  doses: "looked up the pills for: {slot} | 복용할 약 확인: {slot} | buscó las pastillas de: {slot} | 查了這個時間的藥：{slot} | đã tìm thuốc cho: {slot} | нашёл таблетки на время: {slot}",
  copy: "read the copy printed on {date} | {date}에 인쇄된 사본을 읽었습니다 | leyó la copia impresa el {date} | 讀了 {date} 印的副本 | đã đọc bản in ngày {date} | прочитал копию, напечатанную {date}",
  home: "can only do this on its own site. Nothing was done | 해당 사이트에서만 가능한 작업이라 실행하지 않았습니다 | necesita su propio sitio para esto. No se hizo nada | 這件事要在它自己的網站上做。沒有執行任何動作 | cần trang web riêng để làm việc này. Chưa làm gì cả | для этого нужен его собственный сайт. Ничего не сделано",
  notSaid: "used a number you did not type, so it was refused | 입력하지 않은 숫자를 사용해 거부되었습니다 | usó un número que usted no escribió. Se rechazó | 用了您沒有輸入的數字，已拒絕 | đã dùng một con số quý vị không gõ. Đã từ chối | использовал число, которого вы не вводили. Отклонено",
  disputed: "counted separately and got the opposite result, so there is no verdict | 따로 계산한 결과가 반대로 나와 판정을 보류했습니다 | también hizo la cuenta y quedó al otro lado del límite. La respuesta queda abierta | 自己也算了一次，結果在限量的另一邊，所以不下定論 | cũng tự tính và ra kết quả ở phía bên kia giới hạn. Vì vậy chưa kết luận | посчитал сам и оказался по другую сторону предела. Ответ остаётся открытым",
  pointed: "pointed to your words “{quote}”, so there is no verdict | 입력하신 “{quote}” 때문에 판정을 보류했습니다 | señaló sus palabras: «{quote}». La respuesta queda abierta | 指出您說的話：「{quote}」，所以不下定論 | đã chỉ ra lời của quý vị: “{quote}”. Vì vậy chưa kết luận | указал на ваши слова: «{quote}». Поэтому ответ открыт",
  twice: "read the rest of your message again and found nothing that contradicts the number | 입력하신 내용을 다시 확인했습니다. 숫자와 어긋나는 내용은 없습니다 | leyó otra vez lo demás que escribió. Nada contradice el número | 把您說的其他話再看了一遍，沒有和這個數字不合的地方 | đã đọc lại những điều khác quý vị nói. Không có gì trái với con số | ещё раз прочитал остальное, что вы написали. С числом ничего не расходится",
  found: "found {lines} | 찾은 항목: {lines} | encontró: {lines} | 找到：{lines} | đã tìm thấy: {lines} | нашёл: {lines}",
  callYes: "you said yes, so the phone opens to call {who} | 동의하셨습니다. {who} 전화 화면을 엽니다 | usted dijo que sí. Se abre el teléfono para {who} | 您同意了。正在開啟電話：{who} | quý vị đã đồng ý. Mở điện thoại gọi {who} | вы согласились. Открывается звонок: {who}",
  callNo: "you said no. No call was made | 취소하셨습니다. 전화하지 않았습니다 | usted dijo que no. No se llamó | 您沒有同意。沒有打電話 | quý vị đã từ chối. Không có cuộc gọi nào | вы отказались. Звонка не было",
  askYes: "you said yes to asking {site} | {site}에 문의하는 데 동의하셨습니다 | usted aceptó preguntar a {site} | 您同意詢問 {site} | quý vị đồng ý hỏi {site} | вы разрешили спросить у {site}",
  askNo: "you said no. Nothing was sent to {site} | 취소하셨습니다. {site}에 아무것도 보내지 않았습니다 | usted dijo que no. No se envió nada a {site} | 您沒有同意。沒有傳送任何資料給 {site} | quý vị đã từ chối. Không gửi gì đến {site} | вы отказались. В {site} ничего не отправлено",
  askStopped: "may not ask {site}. Nothing was sent | {site}에는 문의할 수 없어 아무것도 보내지 않았습니다 | no puede preguntar a {site}. No se envió nada | 不能詢問 {site}。沒有傳送任何資料 | không được hỏi {site}. Không gửi gì cả | не может спрашивать у {site}. Ничего не отправлено",
  askNamed: "put a name in the question to {site}. It was stopped | {site}에 보낼 질문에 이름이 포함되어 전송을 차단했습니다 | puso un nombre en la pregunta a {site}. Se detuvo | 給 {site} 的問題裡有姓名，已攔下 | đã ghi tên người vào câu hỏi gửi {site}. Đã chặn lại | вставил имя в вопрос для {site}. Остановлено",
  partner: "asked {site} | {site}에 문의했습니다 | preguntó a {site} | 詢問了 {site} | đã hỏi {site} | спросил у {site}",
  current: "says this sheet is current | 이 안내문은 현재 유효하다고 답했습니다 | dice que esta hoja está vigente | 表示這張紙仍然有效 | cho biết tờ giấy này còn hiệu lực | сообщает, что этот лист действует",
  replaced: "says sheet {by} has replaced this one | 새 안내문 {by}(으)로 대체되었다고 답했습니다 | dice que la hoja {by} reemplaza a esta | 表示這張紙已由 {by} 取代 | cho biết tờ {by} đã thay tờ này | сообщает, что этот лист заменён листом {by}",
  unknown: "does not know this sheet | 이 안내문의 기록이 없다고 답했습니다 | no conoce esta hoja | 查不到這張紙 | không có tờ giấy này | не знает этого листа",
  answered: "answered | 답했습니다 | respondió | 已回覆 | đã trả lời | ответил",
  code: "answered without a helper | 도우미 없이 답했습니다 | respondió sin asistente | 沒有用小幫手直接回答 | đã trả lời mà không cần trợ lý | ответил без помощника",
  failed: "gave no answer, so the printed lines are used instead | 답변이 없어 안내문 내용으로 대신 답합니다 | no respondió. Responden las líneas impresas | 沒有回答。改由紙上的內容回答 | không trả lời được. Các dòng in trả lời thay | не ответил. Вместо него отвечают строки листа",
  toolFailed: "could not use {to} | {to} 기능을 사용하지 못했습니다 | no pudo usar {to} | 無法使用 {to} | không dùng được {to} | не смог использовать {to}",
  busy: "reached the step limit for one question | 질문당 허용된 단계 수를 초과했습니다 | llegó al máximo de pasos por pregunta | 已達到一個問題的步驟上限 | đã đến số bước tối đa cho một câu hỏi | достиг предела шагов для одного вопроса",
};
/** @type {Record<string, Record<string, string>>} */
const WORDS = Object.fromEntries(Object.entries(ROWS).map(([key, row]) => [key, Object.fromEntries(row.split(" | ").map((text, i) => [ORDER[i], text.trim()]))]));

/** @param {string} key @param {string} lang @param {Record<string, string>} [values] */
export function phrase(key, lang, values = {}) {
  return (WORDS[key][lang] || WORDS[key].en).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");
}

/** What was compared: "1.5 kg, 1 day". @param {{ amount: number, unit: string, days?: number | null }} given @param {string} lang */
export function sayGiven({ amount: n, unit, days }, lang) {
  const size = amount(n, unit, lang);
  return days ? `${size}, ${count(days, "day", lang)}` : size;
}

/** @param {import("./local.js").Verdict} v @param {string} lang */
export const sayVerdict = (v, lang) => (v.word === "unsure" && v.why === "number" ? ui("cannotTell", lang, { n: v.line }) : ui(v.word, lang, { n: v.line, span: v.limit.span || { n: v.limit.amount, unit: v.limit.unit } }));
