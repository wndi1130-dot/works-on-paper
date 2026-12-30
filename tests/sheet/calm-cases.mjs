// All labels come from the chosen pieces. The reader is called only for the verdict.
// Every base amount is within its cap, but repeating it just once would cross the cap.
import test from "node:test";
import assert from "node:assert/strict";
import { checkSaid } from "../../site/sheet/check.js";
import { home, now } from "./gate-cases.mjs";

const forms = [
  ["en", "Today I had", "sodium", "water", "mg", "ml", "with lunch", "same|again|whole|half|each|double|twice|both|back|apart|by itself|separately|not counting|another|more|extra|rest|left|except|only|but|without|not|never|then|until|since|also", "samme|agaain|wholle|hhalf|extar|morfe|twcie|addtional"],
  ["ko", "오늘", "나트륨", "물", "밀리그램", "밀리리터", "먹었어요", "똑같이|또|한 판 다|절반|각각|두 배|다시|도로|따로|빼고|밤|며칠|추가|전부|나머지|혼자만|그만큼|배로|더|반씩|게다가", "똑같히|추까|젏반|다씨|빼구|나머쥐"],
  ["es", "Hoy tomé", "sodio", "agua", "mg", "ml", "en el almuerzo", "igual|otra vez|entero|mitad|cada|doble|dos veces|ambos|aparte|sin contar|otro|más|extra|resto|sobró|excepto|solo|pero|sin|nunca|luego|hasta|desde|también", "mitadd|doblle|lueggo|aparrte|tambiém|ecxepto"],
  ["zh", "今天我", "鈉", "水", "毫克", "毫升", "早餐", "一樣|又|整個|一半|各|兩倍|兩次|另外|單獨|分開|沒算|還有|再|多|剩下|除了|只有|但是|不含|從來沒有|然後|直到|也", "一漾|令外|整箇|雨倍|額卦|汾開"],
  ["vi", "Hôm nay tôi dùng", "natri", "nước", "mg", "ml", "buổi sáng", "như vậy nữa|lại nữa|nguyên|nửa|mỗi|gấp đôi|hai lần|cả hai|riêng|không tính|thêm|nhiều hơn|còn lại|trừ|chỉ|nhưng|không|chưa|rồi|đến khi|từ khi|cũng", "thêmm|nguyêen|nửaa|khôngg|riêngg|gấpp"],
  ["ru", "Сегодня у меня", "натрия", "воды", "мг", "мл", "на завтрак", "столько же|снова|весь|половина|каждый|вдвое|дважды|оба|обратно|отдельно|не считая|другой|больше|ещё|остаток|кроме|только|но|без|не|никогда|потом|пока|также", "половна|сновва|болше|дваждыы|толькко|отделно"],
];

/** @param {"change" | "unknown" | "typo"} kind @param {number} seed */
export function checkWords(kind, seed) {
  test(`words without a counted role · ${kind} · seed ${seed}`, (t) => {
    let state = seed;
    const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const pick = (array) => array[Math.floor(random() * array.length)];
    const failures = [], distinct = new Set();
    for (const [lang, prefix, food, drink, saltUnit, fluidUnit, end, change, typo] of forms) {
      for (let i = 0; i < 150; i++) {
        const n = 1010 + Math.floor(random() * 96) * 10;
        const wet = random() < 0.5, what = wet ? "drinks" : "sodium", label = wet ? drink : food;
        const unit = wet ? fluidUnit : saltUnit;
        const digits = String(n).replace(/^(\d)(\d{3})$/, "$1" + pick([",", ".", ""]) + "$2");
        const qty = digits + pick([" ", ""]) + unit;
        const word = pick(change.split("|")), slip = pick(typo.split("|"));
        const fake = () => "zq" + Array.from({ length: 7 }, () => String.fromCharCode(97 + Math.floor(random() * 26))).join("");
        let said;
        if (kind === "change") {
          // No following quantity for the new word to qualify. Its scope is unaccounted for.
          said = `${prefix} ${label} ${qty} ${end}. ${word}.`;
        } else if (kind === "unknown") {
          // Even the food-name exception cannot account for two unknowns, or one away from a measure.
          said = i % 2 ? `${prefix} ${fake()} ${label} ${qty} ${end}.`
            : `${prefix} ${label} ${fake()} ${qty} ${fake()} ${end}.`;
        } else {
          // This is the exact spot at which a single real food name would be allowed.
          said = `${prefix} ${label} ${slip} ${qty} ${end}.`;
        }
        distinct.add(said);
        const result = checkSaid(home, what, { said, now });
        if (result.ok && !result.passed && result.word !== "unsure") failures.push(`${lang} ${n} ${unit} | ${said}`);
      }
    }
    t.diagnostic(`${kind}: generated 900, distinct ${distinct.size}, violations ${failures.length}`);
    assert.ok(distinct.size >= 800);
    assert.equal(failures.length, 0, failures.slice(0, 6).join("\n"));
  });
}
