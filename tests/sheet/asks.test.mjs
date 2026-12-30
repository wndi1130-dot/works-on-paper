// How hot, how long, how far: the three "do" sentences that hold a number people compare with.
// broken is `passed: true`. notShort and under are never good news, only "this line is not broken".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLimit, checkSaid, limitAsked, measured } from "../../site/sheet/check.js";
import { hear, LANGS, ui } from "../../site/sheet/words.js";
import { count } from "../../site/sheet/units.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const home = read("take_home_sheet"), storm = read("storm_sheet"), now = new Date(2027, 0, 20, 19, 0);
const LINE = { "insulin-temp": 5, "boil-time": 6, "generator-distance": 7 };
const word = (r) => (r.ok ? r.word : r.reason);

test("measured names everything a sheet can judge, in line order", () => {
  assert.deepEqual(measured(home), ["sodium", "drinks", "weight"]);
  assert.deepEqual(measured(storm), ["power-out", "insulin-warm", "insulin-temp", "boil-time", "generator-distance"]);
  assert.deepEqual(measured({ ...home, lines: [] }), []);
});

test("typed questions about heat, boiling and distance", () => {
  const wrong = [];
  for (const [what, text, want] of [
    // heat: broken at 86 F or more
    ["insulin-temp", "insulin sat at 86 F", "reached"], ["insulin-temp", "insulin sat at 85.9 F", "under"], ["insulin-temp", "insulin at 30 C", "reached"], ["insulin-temp", "insulin at 29 C", "under"], ["insulin-temp", "insulin at 31 celsius", "over"],
    ["insulin-temp", "my insulin hit 90 degrees", "over"], ["insulin-temp", "insulin got up to 95 in the car", "over"], ["insulin-temp", "my insulin is in a room at 75 degrees", "under"], ["insulin-temp", "insulin is at 25 degrees", "under"],
    ["insulin-temp", "the insulin was 32 degrees", "need-unit"], ["insulin-temp", "insulin in the fridge at 40 degrees", "need-unit"], ["insulin-temp", "insulin was under 86 F the whole time", "under"], ["insulin-temp", "insulin stayed below 90 F", "unsure"], ["insulin-temp", "insulin was 70 F then got to 91 F", "over"],
    ["insulin-temp", "is my insulin ok, it got hot", "need-amount"], ["insulin-temp", "my 100 units insulin pen was at 72 F", "under"], ["insulin-temp", "ninety degrees in the car with the insulin", "over"],
    ["insulin-temp", "인슐린을 섭씨 31도에 뒀어요", "over"], ["insulin-temp", "차 안이 95도였는데 인슐린이 있었어요", "over"], ["insulin-temp", "인슐린 있는 방 온도가 화씨 80도예요", "under"], ["insulin-temp", "인슐린 35도", "over"],
    ["insulin-temp", "la insulina llegó a 33 °C", "over"], ["insulin-temp", "insulina a 90 grados fahrenheit", "over"], ["insulin-temp", "la insulina está a 20 grados", "under"],
    ["insulin-temp", "胰島素放在攝氏32度的地方", "over"], ["insulin-temp", "胰島素在華氏85度的房間", "under"], ["insulin-temp", "胰島素旁邊有九十度", "over"],
    ["insulin-temp", "insulin để chỗ 31 độ C", "over"], ["insulin-temp", "insulin ở 84 độ F", "under"], ["insulin-temp", "insulin để trong xe 95 độ", "over"],
    ["insulin-temp", "инсулин был на жаре, 35 градусов", "over"], ["insulin-temp", "инсулин при +25", "under"], ["insulin-temp", "инсулин нагрелся до 90 градусов по фаренгейту", "over"], ["insulin-temp", "инсулин хранится при температуре 29", "under"],
    ["insulin-temp", "insulin at 98.6", "over"], ["insulin-temp", "I have 3 insulin pens and it is 90 outside", "over"],
    // boiling: broken when less than 1 minute
    ["boil-time", "boiled the water for 1 minute", "notShort"], ["boil-time", "boiled it 59 seconds", "short"], ["boil-time", "i boiled it for 60 seconds", "notShort"], ["boil-time", "boiled the tap water half a minute", "short"], ["boil-time", "boiled water for a minute and a half", "notShort"],
    ["boil-time", "boiled it for less than a minute", "short"], ["boil-time", "boiled it about a minute", "unsure"], ["boil-time", "boiled it for more than 30 seconds", "unsure"], ["boil-time", "boiled it 30-60 seconds", "unsure"], ["boil-time", "1 minute 10 seconds of boiling", "notShort"],
    ["boil-time", "power out 5 hours, I boiled the water for 20 seconds", "short"], ["boil-time", "I boiled the water", "need-time"], ["boil-time", "boiled water 5 minutes ago", "need-time"], ["boil-time", "boil water for 3 people", "need-time"], ["boil-time", "hace 5 minutos herví el agua", "need-time"], ["boil-time", "boiled the water for 30", "need-unit"],
    ["boil-time", "물을 45초 끓였어요", "short"], ["boil-time", "수돗물 삼십 초만 끓이면 돼요?", "short"], ["boil-time", "물 2분 끓였어요", "notShort"], ["boil-time", "정전인데 물을 반 분 끓였어", "short"],
    ["boil-time", "herví el agua medio minuto", "short"], ["boil-time", "el agua hirvió dos minutos", "notShort"], ["boil-time", "水煮了三十秒", "short"], ["boil-time", "自來水煮沸一分鐘", "notShort"], ["boil-time", "水滾了半分鐘", "short"],
    ["boil-time", "đun sôi nước nửa phút", "short"], ["boil-time", "nước đun sôi 1 phút rưỡi", "notShort"], ["boil-time", "вода кипела полминуты", "short"], ["boil-time", "кипятил воду минуту", "notShort"], ["boil-time", "кипятила 40 сек", "short"],
    // distance: broken when less than 20 feet
    ["generator-distance", "generator is 20 feet from the door", "notShort"], ["generator-distance", "generator is 19 feet from the door", "short"], ["generator-distance", "generator 19 feet 11 inches from the window", "short"], ["generator-distance", "generator 20 feet 6 inches away", "notShort"], ["generator-distance", "generator 10' from the house", "short"],
    ["generator-distance", "generator 6 meters away", "short"], ["generator-distance", "generator 6.1 m away", "notShort"], ["generator-distance", "generator 7 yards from the window", "notShort"], ["generator-distance", "generator 200 cm from the door", "short"], ["generator-distance", "generator 100 inches away", "short"],
    ["generator-distance", "generator almost 20 feet from the window", "unsure"], ["generator-distance", "generator less than 20 feet away", "short"], ["generator-distance", "generator 15-25 ft from the window", "unsure"], ["generator-distance", "generator 25 feet from the door and 10 feet from a window", "short"],
    ["generator-distance", "generator is 5 from the window", "short"], ["generator-distance", "generator is 10 from the window", "need-unit"], ["generator-distance", "my 5000 watt generator is 25 feet from the window", "notShort"], ["generator-distance", "2 generators, how far from the window", "need-amount"], ["generator-distance", "generator on the 2nd floor near the window", "need-amount"], ["generator-distance", "how far away does the generator go", "need-amount"],
    ["generator-distance", "발전기가 창문에서 이십 피트", "notShort"], ["generator-distance", "발전기를 문에서 3미터 떨어진 곳에 뒀어요", "short"], ["generator-distance", "발전기 20피트 이상 떨어뜨렸어요", "notShort"], ["generator-distance", "발전기가 문에서 20피트가 안 돼요", "short"],
    ["generator-distance", "el generador está a tres metros de la puerta", "short"], ["generator-distance", "generador a veinte pies de la ventana", "notShort"], ["generator-distance", "generador a menos de 20 pies", "short"],
    ["generator-distance", "發電機離門二十英尺", "notShort"], ["generator-distance", "發電機離窗戶5公尺", "short"], ["generator-distance", "發電機離窗不到20英尺", "short"], ["generator-distance", "máy phát điện cách cửa 5 mét", "short"], ["generator-distance", "máy phát điện cách nhà 25 bộ", "notShort"],
    ["generator-distance", "генератор в пяти метрах от двери", "short"], ["generator-distance", "генератор в 20 футах от окна", "notShort"], ["generator-distance", "генератор стоит в 3 м от дома", "short"],
  ]) {
    const asked = limitAsked(storm, text, now), got = checkSaid(storm, what, { said: text, now });
    if (word(got) !== want || (got.ok && (got.line !== LINE[what] || got.passed !== ["over", "reached", "short"].includes(want))) || (asked !== what && !(got.ok === false && asked === null) && !text.startsWith("power out"))) wrong.push(`${text}: ${word(got)} instead of ${want}, asked ${asked}, heard ${JSON.stringify(hear(text).amounts)}`);
  }
  assert.deepEqual(wrong, [], wrong.join("\n"));
});

test("claims of a model are held to what was typed", () => {
  const run = (what, said, args) => word(checkLimit(storm, { what, ...args }, { said, now })), one = (amount, unit) => ({ amounts: [{ amount, unit }] });
  assert.equal(run("insulin-temp", "insulin got to 90 degrees", one(90, "F")), "over");
  assert.equal(run("insulin-temp", "insulin got to 90 degrees", one(90, "C")), "over", "both units say the same");
  assert.equal(run("insulin-temp", "insulin got to 90 degrees", one(90, "degrees")), "over");
  assert.equal(run("insulin-temp", "insulin was 32 degrees", one(32, "C")), "need-unit", "the scale is the model's guess");
  assert.equal(run("insulin-temp", ["insulin was 32 degrees", "celsius"], one(32, "C")), "over", "the scale came when we asked");
  assert.equal(run("insulin-temp", ["insulin was 32 degrees", "F"], one(32, "F")), "under");
  assert.equal(run("insulin-temp", "insulin at 32 C", one(32, "F")), "not-said");
  assert.equal(run("insulin-temp", "insulin at 80 F", one(90, "F")), "not-said");
  assert.equal(run("insulin-temp", "insulin at 80 F, later 95 F", one(80, "F")), "unsure", "the model left one out");
  assert.equal(run("boil-time", "boiled it 30 seconds", one(30, "seconds")), "short");
  assert.equal(run("boil-time", "boiled it 30 seconds", one(30, "minutes")), "not-said");
  assert.equal(run("boil-time", "boiled it 30 seconds", { over: "30 seconds" }), "short");
  assert.equal(run("generator-distance", "generator 10 feet from the door", one(10, "ft")), "short");
  assert.equal(run("generator-distance", "generator 10 feet from the door", one(10, "m")), "not-said");
  assert.equal(run("generator-distance", ["how far should the generator be from the window", "it is at 12 feet"], one(12, "feet")), "short");
});

test("how long water boiled is not how long the power was out", () => {
  assert.equal(word(checkSaid(storm, "power-out", { said: "power is out, I boiled the water for 30 seconds", now })), "need-time");
  assert.equal(limitAsked(storm, "power is out, I boiled the water for 30 seconds", now), "boil-time");
  assert.equal(limitAsked(storm, "정전인데 물을 30초 끓였어요", now), "boil-time");
  const both = "power out for 90 minutes, do I have to boil the water";
  assert.equal(limitAsked(storm, both, now), "power-out");
  assert.equal(word(checkSaid(storm, "boil-time", { said: both, now })), "need-time");
  assert.equal(word(checkSaid(storm, "power-out", { said: "power out 5 hours, boiled water for 2 minutes", now })), "over");
});

test("a length that is about something else is not a distance", () => {
  assert.equal(word(checkSaid(storm, "generator-distance", { said: "the flood water is 2 feet deep", now })), "no-limit", "nobody named a generator");
  assert.equal(word(checkSaid(storm, "generator-distance", { said: "the generator is loud and the fence is 6 feet tall", now })), "need-amount");
});

test("when two lines fit, the broken one is asked about", () => {
  assert.equal(limitAsked(storm, "insulin has been out for 5 weeks at 72 F", now), "insulin-warm");
  assert.equal(limitAsked(storm, "insulin was in the car for 3 hours at 95 F", now), "insulin-temp");
});

test("the result has the shape of the others, and can be said", () => {
  const r = checkSaid(storm, "generator-distance", { said: "generator 10 feet from the window", now });
  assert.deepEqual(r, { ok: true, line: 7, passed: true, word: "short", unsure: [], also: [], given: { amount: 10, unit: "feet" }, limit: { amount: 20, unit: "feet", span: null }, then: null, call: 12 });
  for (const text of ["boiled water 30 seconds", "generator 6 m away", "generator 7 yards away", "generator 90 inches away", "generator 90 cm away", "insulin at 31 C", "generator 19 feet 6 inches away"]) {
    const got = checkSaid(storm, limitAsked(storm, text, now), { said: text, now });
    assert.ok(got.ok);
    for (const { id } of LANGS) for (const { amount, unit } of [got.given, got.limit]) assert.match(count(amount, unit, id), /\d/);
  }
});

test("the new words hold in every language, whatever is quoted", () => {
  const marks = { en: "“”", ko: "“”", es: "«»", zh: "「」", vi: "“”", ru: "«»" };
  for (const { id } of LANGS) {
    for (const quote of ["이 약", "can I give him", "$& {n}", "за"]) assert.ok(ui("nothingAbout", id, { quote }).includes(`${marks[id][0]}${quote}${marks[id][1]}`));
    for (const key of ["short", "notShort"]) assert.match(ui(key, id, { n: 7 }), /7/);
  }
  assert.equal(ui("nothingAbout", "en", { quote: "aspirin" }), "This sheet says nothing about “aspirin”.");
  assert.equal(ui("short", "en", { n: 7 }), "Less than line 7 asks for");
});
