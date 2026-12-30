// How people say the time, and parts of a liter or an hour, in six languages. A clock that is read half an hour wrong can turn "4 hours or more" around.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hear } from "../../site/sheet/hear.js";

/** Minutes after midnight. Where nobody said morning or evening, either half of the day is right. @type {Record<string, [string, number][]>} */
const CLOCKS = {
  en: [["at twenty past two", 140], ["at quarter of nine", 525], ["at ten of six", 350], ["at 20 till 8", 460], ["at half eight", 510], ["at eight thirty", 510], ["at seven forty-five in the morning", 465], ["at ten oh five", 605], ["since six fifteen pm", 1095], ["since 7 30", 450], ["at eight-thirty", 510], ["at quarter to 9 pm", 1245], ["at five after ten", 605]],
  es: [["a las ocho y veinte", 500], ["a las ocho menos veinte", 460], ["a un cuarto para las cinco", 285], ["a veinte para las ocho", 460], ["faltando diez para las ocho", 470], ["a las tres y cuarto de la tarde", 915], ["a la una y media", 90], ["a las ocho y veinticinco de la noche", 1225], ["a las siete y treinta y cinco", 455], ["a las dos treinta de la tarde", 870], ["diez para la una", 50], ["a cuarto para las cinco de la tarde", 1005]],
  ko: [["저녁 8시 반에", 1230], ["여덟 시 십오 분에", 495], ["오후 세 시 이십 분에", 920], ["8시 10분 전부터", 470]],
  zh: [["八點一刻", 495], ["八點三刻", 525], ["八點二十", 500], ["八点四十五分", 525], ["差十分八點", 470], ["八點差十分", 470], ["晚上差十分八點", 1190], ["八點零五分", 485], ["早上七點五十", 470], ["晚上八點二十", 1220], ["下午三點半", 930]],
  vi: [["lúc 8 giờ kém 15", 465], ["lúc 9 giờ kém mười", 530], ["lúc 8 giờ 20 tối", 1220], ["lúc tám giờ rưỡi", 510], ["lúc 3 rưỡi chiều", 930], ["lúc tám giờ hai mươi", 500], ["lúc tám giờ hai mươi lăm phút sáng", 505], ["từ 7 giờ kém 10 tối", 1130], ["lúc 8h kém 5", 475]],
  ru: [["в двадцать минут третьего", 140], ["с двадцати минут третьего", 140], ["в четверть десятого", 555], ["в десять минут девятого утра", 490], ["в 20 минут третьего дня", 860], ["без двадцати пяти семь", 395], ["без двадцати пять", 280], ["в половине восьмого вечера", 1170], ["с четверти пятого", 255], ["к пяти минутам первого", 5], ["без пятнадцати девять", 525], ["без пяти минут шесть", 355], ["в полвосьмого", 450], ["в полдевятого вечера", 1230], ["в восемь двадцать", 500], ["в 8 часов 20 минут", 500], ["в семь часов сорок минут вечера", 1180], ["без десяти час", 50], ["без 15 девять вечера", 1245], ["в четверть двенадцатого ночи", 1395]],
};
/** What stands in front, or behind in Chinese and Korean. */
const OUT = { en: "The power went out ", es: "Se fue la luz ", ko: " 정전됐어요", zh: "停電", vi: "Mất điện ", ru: "Свет погас " };

for (const [lang, all] of Object.entries(CLOCKS)) test(`${lang}: the clock as people say it`, () => {
  const out = OUT[/** @type {keyof typeof OUT} */ (lang)];
  for (const [said, want] of all) {
    const text = ["ko", "zh"].includes(lang) ? said + out : out + said, { times, now, spans } = hear(text), [clock, ...more] = [...times, ...now].filter((t) => t.lo === t.hi);
    assert.ok(clock && !more.length, `one clock in: ${text}`);
    assert.equal(clock.half ? clock.lo % 720 : clock.lo, clock.half ? want % 720 : want, text);
    assert.deepEqual(spans.map((s) => `${s.n} ${s.unit}`), [], `no length of time in: ${text}`);
  }
});

test("parts of a liter, an hour or a minute", () => {
  for (const [said, want] of [
    ["three quarters of a minute", "0.75 minute"], ["a quarter of an hour", "0.25 hour"], ["an hour and three quarters", "1.75 hour"], ["two thirds of a liter", "0.67 L"], ["a liter and three quarters", "1.75 L"], ["3/4 of a liter", "0.75 L"], ["two and a quarter pounds", "2.25 lb"],
    ["tres cuartos de minuto", "0.75 minute"], ["tres cuartos de hora", "0.75 hour"], ["hora y cuarto", "1.25 hour"], ["un cuarto de litro", "0.25 L"], ["dos litros y cuarto", "2.25 L"], ["libra y media", "1.5 lb"],
    ["四分之三公升", "0.75 L"], ["一刻鐘", "15 minute"], ["兩小時一刻", "2.25 hour"], ["半分鐘", "0.5 minute"], ["一公升半", "1.5 L"], ["ba phần tư lít", "0.75 L"], ["nửa phút", "0.5 minute"], ["hai cân rưỡi", "2.5 kg"],
    ["три четверти минуты", "0.75 minute"], ["четверть литра", "0.25 L"], ["литр с четвертью", "1.25 L"], ["час с четвертью", "1.25 hour"], ["полтора кило", "1.5 kg"], ["4분의 3리터", "0.75 L"], ["한 시간 반", "1.5 hour"], ["한 리터 반", "1.5 L"],
  ]) {
    const { amounts, spans } = hear(said), got = [...amounts.map((a) => `${+a.value.toFixed(2)} ${a.unit}`), ...spans.map((s) => `${+s.n.toFixed(2)} ${s.unit}`)].join(", ");
    assert.equal(got, want, said);
  }
});
