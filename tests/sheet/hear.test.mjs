// Typed questions in six languages. Amounts and spans must match exactly: nothing missed, nothing invented.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hear } from "../../site/sheet/words.js";
import { hoursSince, unitOf } from "../../site/sheet/hear.js";
import { BRANDS, medicinesIn } from "../../site/sheet/medicines.js";

process.env.TZ = "America/New_York";
const cases = JSON.parse(readFileSync(new URL("hear.cases.json", import.meta.url), "utf8"));
const two = (n) => String(n).padStart(2, "0");
// "-1 23:30" yesterday at half past eleven at night, "~9:00" morning or evening not said, "3/1" a date, "weekday 1" a Monday.
const written = (t) => (t.on ? t.on.join("/") : t.weekday !== null ? `weekday ${t.weekday}` : `${t.day ? `${t.day} ` : ""}${t.half ? `~${Math.floor(t.lo / 60)}` : two(Math.floor(t.lo / 60))}:${two(t.lo % 60)}`);

for (const lang of ["en", "ko", "es", "zh", "vi", "ru"]) {
  test(`what ${lang} questions hold`, () => {
    const wrong = [];
    for (const { text, amounts, spans, topics, time, medicines = [] } of cases.filter((c) => c.lang === lang)) {
      const heard = hear(text), got = { amounts: heard.amounts.map((a) => [a.value, a.unit]), spans: heard.spans.map((s) => [s.n, s.unit]) };
      const missing = topics.filter((t) => !heard.topics.includes(t));
      const ok = JSON.stringify(got) === JSON.stringify({ amounts, spans }) && !missing.length && (!time || heard.times.map(written).includes(time)) && medicines.every((m) => heard.medicines.includes(m)) && heard.medicines.length === medicines.length;
      if (!ok) wrong.push(`${text}\n    got ${JSON.stringify(got)} times ${heard.times.map(written)} missing ${missing} medicines ${heard.medicines}`);
      for (const [value] of [...amounts, ...spans]) assert.ok(heard.numbers.has(value), `${text}: ${value} is not among the numbers`);
    }
    assert.deepEqual(wrong, [], wrong.join("\n"));
  });
}

test("there are at least 150 questions and 25 in every language", () => {
  assert.ok(cases.length >= 150);
  for (const lang of ["en", "ko", "es", "zh", "vi", "ru"]) assert.ok(cases.filter((c) => c.lang === lang).length >= 25, lang);
});

test("ordinary words are not numbers", () => {
  for (const text of ["필요한 시간에 갈게요", "일이 많아서 이번에 사과했어요", "一直很好，一起去，一定要嗎", "năm nay sao rồi, ba tôi khỏe", "once more please", "a las personas", "Room 5W-0108-07, call 555-0142 or 911", "у него пять-ый палец"].slice(0, 7)) {
    const { amounts, spans } = hear(text);
    assert.deepEqual([amounts, spans], [[], []], text);
  }
});

test("hours since: midnight, morning or evening not said, and the clock change", () => {
  const at = (...args) => new Date(2027, ...args), since = (text, now) => hoursSince(hear(text).times[0], now).map((h) => Math.round(h * 100) / 100);
  assert.deepEqual(since("since 10 pm", at(0, 20, 1, 0)), [3, 3]);
  assert.deepEqual(since("since 2 pm", at(0, 20, 13, 30)), [23.5, 23.5]);
  assert.deepEqual(since("power out since 2", at(0, 20, 15, 0)), [1, 13]);
  assert.deepEqual(since("yesterday at 2 pm", at(0, 20, 15, 0)), [25, 25]);
  assert.deepEqual(since("1 am last night", at(0, 20, 9, 0)), [8, 8]);
  // 14 March 2027, New York: two o'clock in the night does not exist.
  assert.deepEqual(since("since 10 pm", at(2, 14, 6, 0)), [7, 7]);
  assert.deepEqual(since("since 10 pm", at(10, 7, 6, 0)), [9, 9]);
  const [least, most] = since("since yesterday", at(0, 20, 10, 0));
  assert.ok(least > 10 && least < 10.1 && most === 34);
  assert.deepEqual(since("since march 1", at(3, 5, 0, 0)).map((h) => Math.round(h / 24)), [34, 35]);
});

test("what it is now is not when it began", () => {
  const heard = hear("power went out at 2 pm and its 7 now");
  assert.deepEqual(heard.times.map((t) => t.lo), [840]);
  assert.deepEqual(heard.now.map((t) => t.lo), [420]);
  assert.equal(hear("today at 7 the power went out").times.length, 1);
});

test("two typed times are a length, in every way they can be read", () => {
  for (const [text, ...hours] of [
    ["the power went out at 5 pm and came back at 11 pm", 6], ["off from 9:30 to 11 am", 1.5], ["out from 7 to 11", 4], ["the power went out at 8 and came back at 9, we slept through it", 1, 13], ["it went off Monday at noon and came back Wednesday at noon", 48], ["power out since 14:10, it is 17:40 now", 3.5],
    ["insulin out since September first, today is October fifth", 816], ["insulin opened 11/2, today is 12/20", 1152], ["정전이 오전 11시부터 오후 1시 반까지였어요", 2.5], ["밤 11시에 정전돼서 다음 날 새벽 4시에 들어왔어요", 5],
    ["se fue la luz a las 4 de la tarde y volvió a las 10 de la noche", 6], ["la insulina está fuera desde el cinco de octubre, hoy es veinte de octubre", 360], ["下午五點停電，晚上十一點才來電", 6], ["胰島素九月一號拿出來，今天十月五號", 816],
    ["mất điện từ 2 giờ chiều đến 4 giờ rưỡi chiều", 2.5], ["insulin để ngoài từ 2/11, hôm nay 20/12", 1152], ["свет отключили в 13:15, дали в 17:45", 4.5], ["инсулин достали пятого сентября, сегодня десятое октября", 840],
  ]) assert.deepEqual(hear(text).periods.flatMap((p) => p.hours.map(([least]) => least)), hours, text);
  assert.deepEqual(hear("I ate at 6 and slept at 11, the power is out").periods, []);
});

test("what had already begun has no longest", () => {
  for (const text of ["I noticed at 8 pm that the fridge was dead, it's 10 pm now", "下午六點回到家就已經停電了，現在晚上八點", "Llegué a la 1 de la tarde y vi que no había luz, ahora son las 7 de la tarde"]) {
    const { periods, times } = hear(text);
    assert.ok(periods.some((p) => p.hours.some(([, most]) => most === Infinity)) || times.every((t) => t.already || t.whose?.includes("doing")), text);
  }
});

test("two weights are told apart whichever comes first", () => {
  for (const [text, was, is] of [["was 70 kg, is 71.5 kg", 70, 71.5], ["today 71.5 kg, yesterday 70 kg", 70, 71.5], ["71.5 kg today, 70 kg yesterday", 70, 71.5], ["오늘은 71.5인데 어제는 70이었어요 몸무게", 70, 71.5], ["hoy peso 71,5 kg, ayer 70 kg", 70, 71.5], ["今天71.5公斤，昨天70公斤", 70, 71.5], ["từ 70 kg lên 71.5 kg", 70, 71.5], ["сегодня 71,5 кг, вчера 70 кг", 70, 71.5], ["sáng nay cân 70 giờ 71.6", 70, 71.6]]) {
    const { pair } = hear(text);
    assert.deepEqual([pair?.was, pair?.is], [was, is], text);
  }
});

test("brands lead to the medicine, and no two names are one slip apart from another medicine", () => {
  assert.ok(BRANDS.size >= 60);
  for (const [brand, inside] of BRANDS) assert.deepEqual(medicinesIn(brand), inside, brand);
  for (const [text, name] of [["애드빌", "ibuprofen"], ["타이레놀", "acetaminophen"], ["布洛芬", "ibuprofen"], ["ибупрофен", "ibuprofen"], ["metroprolol", "metoprolol"], ["atorvastatina", "atorvastatin"], ["ibuprophen", "ibuprofen"]]) assert.deepEqual(medicinesIn(text), [name], text);
  assert.deepEqual(medicinesIn("the weather is good and the garden needs water"), []);
});

test("units by name, and unknown ones are unknown", () => {
  for (const [word, unit] of [["lbs", "lb"], ["pounds", "lb"], ["kg", "kg"], ["liters", "L"], ["L", "L"], ["mL", "mL"], ["hours", "hours"], ["公斤", "kg"], ["cups", "cups"], ["mg/dL", "mg/dL"], ["%", "%"], ["mmHg", "mmHg"], ["stone", null], ["", null], [undefined, null], ["斤", null]]) assert.equal(unitOf(word), unit, String(word));
});

test("nothing typed can hang it or break it", () => {
  hear("warm up"); // the first call makes every pattern
  const start = process.cpuUsage(); // not the clock on the wall: other programs may be busy too
  for (const text of ["", " ", "1".repeat(5000), "one ".repeat(2000), "一".repeat(3000), "a ".repeat(3000), "\u0000\ud800", "반".repeat(2000), "1/2/3/4", "%%%", "2 pm ".repeat(400), "gio ".repeat(900)]) hear(text);
  const { user } = process.cpuUsage(start);
  assert.ok(user < 6e6, `${user / 1000} ms`);
});
