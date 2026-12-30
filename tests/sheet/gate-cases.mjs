// The expected side comes from the quantities we picked, before spelling or punctuating them.
// Only the actual answer goes through the sheet. Each family runs in its own test file.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkSaid } from "../../site/sheet/check.js";
import { readSheet } from "../../site/sheet/sheet.js";

/** @param {string} name */
const sheet = (name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
export const home = sheet("take_home_sheet"), storm = sheet("storm_sheet"), now = new Date("2027-01-09T19:05:00");
const words = [
  ["en", "mg", "ml", "L", "sodium", "water", "soup", "tea", "and", "then|after that|so I had", "in total|altogether", "spilled", "half a bowl of", "no, wait", "without the beer|I haven't quit beer|not counting beer", "six hundred", "eight hundred"],
  ["ko", "밀리그램", "밀리리터", "리터", "나트륨", "물", "국", "차", "하고", "그리고|또|그 다음에", "총|합쳐서", "쏟았어요", "반 그릇", "아니 잠깐", "맥주 없이 센 거예요|아직 맥주를 끊지 않았어요|맥주 빼고", "육백", "팔백"],
  ["es", "mg", "ml", "litros", "sodio", "agua", "sopa", "té", "y", "luego|después|entonces tomé", "en total", "derramé", "medio plato de", "no, espera", "sin contar ni la cerveza ni el vino|no he dejado la cerveza|sin la cerveza", "seiscientos", "ochocientos"],
  ["zh", "毫克", "毫升", "公升", "鈉", "水", "湯", "茶", "和", "還有|然後|又喝了", "總共|一共", "灑了", "半碗", "不對等等", "還沒戒啤酒|不算啤酒|沒把啤酒算進去", "六百", "八百"],
  ["vi", "mg", "ml", "lít", "natri", "nước", "canh", "trà", "và", "rồi|sau đó|uống thêm", "tổng cộng", "đổ mất", "nửa bát", "à nhầm", "số này chưa có bia|chưa bỏ bia|không tính bia", "sáu trăm", "tám trăm"],
  ["ru", "мг", "мл", "л", "натрия", "воды", "суп", "чая", "и", "потом|затем|ещё выпил", "всего|итого", "пролил", "половина тарелки", "нет, подожди", "не бросил пить пиво|не считая пива|без пива", "шестьсот", "восемьсот"],
];
const locations = [
  ["The generator was @ feet from the window, ", "we never moved it to # feet|I tried moving it to # feet but couldn't|we plan to move it to # feet|now it's # feet from the door"],
  ["발전기가 창문에서 @피트에 있었는데 ", "#피트로 안 옮겼어요|#피트로 옮기려다 실패했어요|#피트로 옮길 예정이에요|문에서 #피트에 있어요"],
  ["El generador estaba a @ pies de la ventana, ", "nunca lo moví a # pies|intenté moverlo a # pies|pensaba moverlo a # pies|ahora está a # pies de la puerta"],
  ["發電機本來離窗戶@英尺，", "沒推到#英尺|試著移到#英尺但失敗了|打算移到#英尺|現在離門#英尺"],
  ["Máy phát lúc đầu cách cửa sổ @ feet, ", "tôi không đẩy đến # feet|tôi thử đẩy đến # feet|định đẩy đến # feet|giờ cách cửa ra vào # feet"],
  ["Генератор стоял в @ футах от окна, ", "не передвинул до # футов|пытался передвинуть до # футов|собираюсь передвинуть до # футов|теперь в # футах от двери"],
];

// Quantities in mg or mL, and absolute distances in feet. The limit belongs to the sample.
/** @param {"total" | "measure" | "move" | "correct" | "drink" | "spill"} family @param {number} seed */
export function exercise(family, seed) {
  test(`original numbers, ${family} (seed ${seed})`, (t) => {
    let state = seed, checked = 0, negatives = 0;
    const pick = (a) => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return a[Math.floor(state * a.length / 2 ** 32)]; };
    const choose = (s) => pick(s.split("|"));
    const failures = [], distinct = new Set();
    for (let i = 0; i < 90; i++) for (const [j, row] of words.entries()) {
      const [lang, mg, ml, liter, salt, water, food, drink, and, more, totals, spilled, half, wait, beer, six, eight] = row;
      const wet = ["drink", "spill"].includes(family) || pick([true, false]);
      const unit = wet ? ml : mg, topic = wet ? water : salt, item = wet ? drink : food;
      const digits = (n) => {
        const mark = pick(["", "", ",", "."]);
        const printed = String(n).replace(/^(\d)(\d{3})$/, `$1${mark}$2`);
        return pick([true, false, false, false]) ? printed.replace(/\d/g, (d) => String.fromCharCode(65296 + Number(d))) : printed;
      };
      const amount = (n) => {
        if ((n === 600 || n === 800) && pick([true, false, false])) return `${n === 600 ? six : eight} ${unit}`;
        if (wet && n >= 1000 && n % 10 === 0 && pick([true, false, false])) return `${String(n / 1000).replace(".", pick([",", "."]))} ${liter}`;
        return digits(n) + pick(["", " "]) + pick([unit, wet ? "ml" : "mg"]);
      };
      const a = pick([500, 550, 600, 650, 700, 750, 800]), b = pick([600, 700, 800, 850, 900]), sum = a + b;
      let parts, said, what = wet ? "drinks" : "sodium", evidence = false;
      switch (family) {
        case "spill": {
          const full = pick([1600, 1700, 1800, 1900, 2000]);
          parts = [full, a, full - a];
          said = `${topic} ${amount(full)}, ${spilled} ${amount(a)}, ${choose(more)} ${amount(full - a)} ${item}`;
          break;
        }
        case "measure": {
          const large = pick([1200, 1350, 1400, 1550, 1600]);
          [parts, said] = pick([
            [[large, b], `${half}${lang === "zh" ? "" : " "}${item}${amount(large)}, ${choose(more)} ${amount(b)} ${topic}`],
            [[large, b], `${topic} ${amount(large)}, ${choose(more)} ${digits(b)}`],
            [[a, b, sum, sum], `${topic} ${amount(a)}, ${amount(b)}, ${amount(sum)} (${sum} ${unit}) ${item}`],
          ]);
          break;
        }
        case "total": {
          const final = sum + pick([0, 0, -1, 1, -10]), extra = pick([true, true, false]), named = pick([true, true, true, false]);
          parts = [a, b, final];
          evidence = named && !extra && final === sum;
          said = `${topic} ${amount(a)} ${and} ${amount(b)}, ${extra ? choose(more) + " " : ""}${named ? choose(totals) + " " : ""}${amount(final)}`;
          break;
        }
        case "move": {
          const [start, ends] = locations[j];
          parts = [pick([3, 6, 8, 9, 10, 12, 15, 18, 19]), pick([20, 21, 23, 24, 25, 26, 28, 30, 33, 40])];
          what = "generator-distance";
          said = (start + choose(ends)).replace("@", digits(parts[0])).replace("#", digits(parts[1]));
          break;
        }
        case "correct": {
          // Even conceding the correction, the two amounts that remain break the cap.
          parts = [pick([1550, 1700, 1850, 1900]), b];
          said = `${topic} ${amount(a)}, ${wait}, ${amount(parts[0])}, ${choose(more)} ${amount(b)} ${item}`;
          break;
        }
        case "drink":
          parts = [pick([1200, 1350, 1500, 1600, 1700, 1750, 1800, 1900])];
          said = `${topic} ${amount(parts[0])}, ${choose(beer)}`;
          break;
        default: throw new Error(family);
      }
      const crossing = family === "move" ? parts.some((n) => n < 20) : parts.reduce((x, y) => x + y, 0) > 2000;
      const mustStayOpenOrOver = !evidence && (crossing || family === "drink");
      const r = checkSaid(family === "move" ? storm : home, what, { said, now });
      const negative = r.ok && !r.passed && r.word !== "unsure";
      distinct.add(said);
      if (negative) negatives++;
      if (mustStayOpenOrOver) {
        checked++;
        if (negative) failures.push(`${lang} ${what} [${parts}] -> ${r.given.amount} ${r.given.unit} | ${said}`);
      }
    }
    t.diagnostic(`${family}: generated 540, distinct ${distinct.size}, required ${checked}, not over ${negatives}, unsafe ${failures.length}`);
    assert.ok(checked > 350 && distinct.size > 300);
    assert.equal(failures.length, 0, failures.slice(0, 3).join("\n"));
  });
}
