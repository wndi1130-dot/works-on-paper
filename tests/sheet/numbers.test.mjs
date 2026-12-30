// Every whole number from 1 to 120 and a dozen larger ones, written in words in six languages with each unit that matters, and read back.
import test from "node:test";
import assert from "node:assert/strict";
import { hear } from "../../site/sheet/hear.js";

const LARGE = [150, 200, 365, 500, 750, 999, 1000, 1500, 1900, 2000, 2300, 3000, 4500, 9999];
const ALL = [...Array.from({ length: 120 }, (_, i) => i + 1), ...LARGE];
const split = (n) => [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];

const EN = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), EN10 = "x x twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const en = (n) => { const [k, h, t, o] = split(n), rest = n % 100, low = rest < 20 ? (rest ? EN[rest] : "") : EN10[t] + (o ? `-${EN[o]}` : ""); return [k && `${EN[k]} thousand`, h && `${EN[h]} hundred`, low].filter(Boolean).join(" "); };
const ES = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split(" "), ES10 = "x x x treinta cuarenta cincuenta sesenta setenta ochenta noventa".split(" "), ES100 = "x ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split(" ");
const es = (n) => { const [k, h, t, o] = split(n), rest = n % 100, low = rest < 30 ? (rest ? ES[rest] : "") : ES10[t] + (o ? ` y ${ES[o]}` : ""); return [k && (k === 1 ? "mil" : `${ES[k]} mil`), h && (h === 1 && !rest ? "cien" : ES100[h]), low].filter(Boolean).join(" "); };
const RU = "ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать".split(" "), RU10 = "x x двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто".split(" "), RU100 = "x сто двести триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот".split(" ");
const ru = (n) => { const [k, h, t, o] = split(n), rest = n % 100, low = rest < 20 ? (rest ? RU[rest] : "") : RU10[t] + (o ? ` ${RU[o]}` : ""); return [k && (k === 1 ? "тысяча" : k === 2 ? "две тысячи" : k < 5 ? `${RU[k]} тысячи` : `${RU[k]} тысяч`), h && RU100[h], low].filter(Boolean).join(" "); };
const VI = "không một hai ba bốn năm sáu bảy tám chín".split(" ");
const vi = (n) => { const [k, h, t, o] = split(n), low = t === 0 ? (o ? (n > 100 ? `linh ${VI[o]}` : VI[o]) : "") : `${t === 1 ? "mười" : `${VI[t]} mươi`}${o ? ` ${o === 5 ? "lăm" : o === 1 && t > 1 ? "mốt" : VI[o]}` : ""}`; return [k && `${VI[k]} nghìn`, h && `${VI[h]} trăm`, low].filter(Boolean).join(" "); };
const place = (digits, places, one) => (n) => split(n).map((d, i) => (d ? (d === 1 && i < 3 && !one(i, n) ? "" : digits[d]) + places[i] : i === 2 && n > 100 && n % 10 && places[0] === "千" ? "零" : i === 1 && n > 1000 && n % 100 && places[0] === "千" ? "零" : "")).join("").replace(/零零/g, "零");
const sino = place([..."영일이삼사오육칠팔구"], ["천", "백", "십", ""], () => false);
const zh = place([..."零一二三四五六七八九"], ["千", "百", "十", ""], (i, n) => i < 2 || n > 100);
const KO1 = "x 한 두 세 네 다섯 여섯 일곱 여덟 아홉".split(" "), KO10 = "x 열 스물 서른 마흔 쉰 예순 일흔 여든 아흔".split(" ");
const native = (n) => (n === 20 ? "스무" : [KO10[Math.floor(n / 10)], KO1[n % 10]].filter((w) => w !== "x").join(""));
const plainVi = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

const UNITS = {
  en: { say: en, units: { hours: "hour", days: "day", seconds: "second", minutes: "minute", pounds: "lb", kilos: "kg", "mg": "mg", ounces: "oz", feet: "feet", meters: "m", "degrees F": "F", cups: "cups", cc: "mL" } },
  es: { say: es, units: { horas: "hour", días: "day", segundos: "second", minutos: "minute", libras: "lb", kilos: "kg", miligramos: "mg", onzas: "oz", pies: "feet", metros: "m", "grados F": "F", vasos: "cups" } },
  ru: { say: ru, units: { часов: "hour", дней: "day", секунд: "second", минут: "minute", фунтов: "lb", кг: "kg", миллиграмм: "mg", футов: "feet", метров: "m", стаканов: "cups", мл: "mL" } },
  vi: { say: vi, units: { tiếng: "hour", ngày: "day", giây: "second", phút: "minute", ký: "kg", mg: "mg", bộ: "feet", mét: "m", "độ F": "F", ly: "cups", cc: "mL" } },
  zh: { say: zh, units: { 小時: "hour", 個鐘: "hour", 天: "day", 秒: "second", 分鐘: "minute", 磅: "lb", 公斤: "kg", 毫克: "mg", 盎司: "oz", 英尺: "feet", 公尺: "m", 杯: "cups", 西西: "mL" } },
  ko: { say: sino, units: { 초: "second", 분: "minute", 일: "day", 파운드: "lb", 킬로: "kg", 밀리그램: "mg", 온스: "oz", 피트: "feet", 미터: "m", 시시: "mL" } },
};

/** @param {string} text @param {number} n @param {string} unit */
function reads(text, n, unit) {
  const { amounts, spans, loose } = hear(text), all = [...amounts.map((a) => [a.value, a.unit]), ...spans.map((s) => [s.n, s.unit])];
  return all.length === 1 && all[0][0] === n && all[0][1] === unit && !loose.length ? null : `${text}: ${JSON.stringify(all)} loose ${loose.map((l) => l.text)} instead of ${n} ${unit}`;
}

for (const [lang, { say, units }] of Object.entries(UNITS)) {
  test(`${lang}: numbers in words with their units`, () => {
    const wrong = [];
    for (const n of ALL) for (const [word, unit] of Object.entries(units)) {
      const number = say(n), join = lang === "zh" ? "" : " ";
      if (lang === "ko" && n === 1 && unit === "day") continue; // 일 일 is written 하루
      const miss = reads(`${number}${join}${word}`, n, unit);
      if (miss) wrong.push(miss);
      if (lang === "ko" && n > 9 && reads(`${number}${word}`, n, unit)) wrong.push(`glued ${reads(`${number}${word}`, n, unit)}`);
      if (lang === "vi" && !["bộ"].includes(word)) { const bare = reads(plainVi(`${number} ${word}`), n, unit); if (bare) wrong.push(`no accents: ${bare}`); }
      if (lang === "es") { const bare = reads(plainVi(`${number} ${word}`), n, unit); if (bare) wrong.push(`no accents: ${bare}`); }
    }
    assert.deepEqual(wrong.slice(0, 25), [], `${wrong.length} wrong\n${wrong.slice(0, 25).join("\n")}`);
  });
}

test("digits with a word for a thousand, and the short ways to say hundreds", () => {
  for (const [text, n] of [["2 thousand 300 mg", 2300], ["1.5 thousand mg", 1500], ["2.3k mg", 2300], ["2 mil 300 mg", 2300], ["2,5 тыс мг", 2500], ["2 тысячи 300 мг", 2300], ["2 nghìn 3 trăm mg", 2300], ["2 ngàn rưỡi mg", 2500], ["hai nghìn ba mg", 2300], ["một nghìn chín mg", 1900], ["hai trăm rưỡi mg", 250], ["một trăm hai mg", 120], ["1,040, 990 mg", 990]]) {
    const amounts = hear(text).amounts;
    assert.deepEqual([amounts.at(-1)?.value, amounts.at(-1)?.unit], [n, "mg"], text);
  }
  assert.equal(hear("turkey 1,040, pizza 990 mg").amounts[0].value, 1040);
});

test("ko: the other row of numbers, with what it counts", () => {
  const wrong = [];
  for (let n = 1; n < 100; n++) for (const [word, unit] of [["시간", "hour"], ["컵", "cups"], ["잔", "cups"], ["날", "day"]]) for (const gap of ["", " "]) { const miss = reads(`${native(n)}${gap}${word}`, n, unit); if (miss) wrong.push(miss); }
  for (const [text, n, unit] of [["서른여섯 도", 36, "C"], ["마흔다섯 초", 45, "second"], ["백스무 시간", 120, "hour"], ["2천3백 밀리그램", 2300, "mg"], ["천 오백 미리", 1500, "mL"]]) { const miss = reads(text, n, unit); if (miss) wrong.push(miss); }
  assert.deepEqual(wrong.slice(0, 20), []);
});

test("halves and the short decimals of speech", () => {
  const wrong = [];
  for (const [text, n, unit] of [
    ["two and a half liters", 2.5, "L"], ["three pounds and a half", 3.5, "lb"], ["half a gallon", 0.5, "gallons"], ["one liter five hundred", 1.5, "L"], ["nineteen hundred milligrams", 1900, "mg"],
    ["uno y medio litros", 1.5, "L"], ["dos litros y medio", 2.5, "L"], ["dos litros doscientos", 2.2, "L"], ["treinta y seis horas y media", 36.5, "hour"], ["kilo y medio", 1.5, "kg"],
    ["полтора литра", 1.5, "L"], ["три с половиной часа", 3.5, "hour"], ["полтора кило", 1.5, "kg"], ["полтысячи мг", 500, "mg"], ["литр восемьсот", 1.8, "L"], ["полторы тысячи мг", 1500, "mg"],
    ["세 시간 반", 3.5, "hour"], ["이 리터 이백", 2.2, "L"], ["일 리터 반", 1.5, "L"], ["일점오 킬로", 1.5, "kg"], ["1리터 500", 1.5, "L"],
    ["兩公升半", 2.5, "L"], ["兩個半小時", 2.5, "hour"], ["三個半鐘", 3.5, "hour"], ["一公升八", 1.8, "L"], ["三千五毫克", 3500, "mg"], ["一點八公升", 1.8, "L"], ["半個鐘頭", 0.5, "hour"],
    ["một ký tám", 1.8, "kg"], ["một lít tám", 1.8, "L"], ["ký rưỡi", 1.5, "kg"], ["hai ngày rưỡi", 2.5, "day"], ["mot ky tam", 1.8, "kg"], ["một phẩy năm lít", 1.5, "L"], ["1 ký 8", 1.8, "kg"], ["hai lít rưỡi", 2.5, "L"],
  ]) { const miss = reads(text, n, unit); if (miss) wrong.push(miss); }
  assert.deepEqual(wrong, []);
});

test("what is loose, and what is not", () => {
  const wrong = [];
  for (const [text, want] of [
    ["it was forty-eight something", ["forty-eight"]], ["about 37 flurbs of it", ["37"]], ["treinta y dos de esos", ["treinta y dos"]], ["выпил девятнадцать", ["девятнадцать"]], ["대략 서른여섯이래요", ["서른여섯"]], ["大概三十五吧", ["三十五"]], ["chừng mười tám gì đó", ["muoi tam"]],
    ["call Ward 5 West, line 9, Room 210, 911 or 555-0142", []], ["my 3 grandchildren ate 4 eggs in 2 rooms", []], ["mis 3 nietos y 2 perros", []], ["손주 세 명이랑 강아지 두 마리", []], ["我有兩個孫子，三隻貓", []], ["ba đứa cháu với 2 con chó", []], ["у меня трое внуков и 2 кошки", []],
    ["one of my pills", []], ["一直很好，一點都不痛，萬一呢", []], ["천천히 걸었어요, 만약에요", []], ["за одну минуту", []], ["Friday the 15th, January 15, 2027", []], ["it cost $20 in 2019", []], ["I am 82 years old", []], ["sheet 5W-0108-07", []], ["5 West", []],
  ]) { const got = hear(text).loose.map((l) => l.text); if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(`${text}: ${JSON.stringify(got)}`); }
  assert.deepEqual(wrong, []);
});

test("a thousand characters are heard within 20 ms", () => {
  hear("warm up 3 lb since yesterday"); for (let i = 0; i < 30; i++) hear("어제부터 서른여섯 시간 two and a half liters вчера полтора литра hai ngày rưỡi 二十九天".repeat(4));
  for (const piece of ["I gained 3 lb since yesterday and drank two cups of tea, ", "어제부터 물을 서른여섯 컵 마셨고 정전이 세 시간 반이에요, ", "停電從昨天晚上八點到現在二十九個鐘，喝了三千西西，", "từ hôm qua tăng một ký tám, uống hai lít rưỡi nước, ", "вчера выпил полтора литра и ещё сорок пять секунд, ", "desde ayer treinta y seis horas y media sin luz, ", "1".repeat(50), "一".repeat(50), "한 ", "a ", "boil 3 min power ", "smell ", "nang ", "2 pm ", "- - , , "]) {
    const text = piece.repeat(Math.ceil(1000 / piece.length)).slice(0, 1000), times = [0, 1, 2, 3, 4].map(() => { const start = performance.now(); hear(text); return performance.now() - start; }).sort((a, b) => a - b);
    assert.ok(times[1] < 20, `${times[1].toFixed(1)} ms for ${piece}`);
  }
});
