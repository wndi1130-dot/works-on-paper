import { test } from "node:test";
import assert from "node:assert/strict";
import { sample } from "./page.mjs";
import { readPointer, standsAt } from "../../site/reader/pointer.js";
import { plain } from "../../site/sheet/hear.js";

const sheet = sample("take_home_sheet.sheet");
const read = (text, ...said) => readPointer(text, said.length ? said : ["may he take both tonight, and is Ibuprofen  gel ok?"], sheet);
const nothing = { lines: [], none: false, about: null };

test("what live models wrote is read", () => {
  assert.deepEqual(read("[2] [4]"), { lines: [2, 4], none: false, about: null });
  assert.deepEqual(read("[5] [none: ibuprofen gel] [13]"), { lines: [5, 13], none: true, about: "Ibuprofen  gel" });
  assert.deepEqual(read("[none: take both tonight] [13]"), { lines: [13], none: true, about: "take both tonight" });
  assert.deepEqual(read("[none: take both tonight] 13"), { lines: [13], none: true, about: "take both tonight" });
  assert.deepEqual(read("[none: выпью сейчас сразу две таблетки] [13]", "я забыл утром, выпью сейчас сразу две таблетки?"), { lines: [13], none: true, about: "выпью сейчас сразу две таблетки" });
  assert.deepEqual(read("[none]"), { lines: [], none: true, about: null });
});

test("line numbers: the forms, the order, each once, only printed ones", () => {
  for (const text of ["[9, 13]", "[9][13]", "[line 9] and [13].", "【9】 [13]", "［9］［13］", "[9번 줄] [13]", "[第9行] [13]", "[dòng 9 và 13]", "[строка 9] [13] [9]", "[№ 9] [No. 13]", "Take 4 of them [9] 7 [13] 2", "[99] [9] [0] [13] [140]"]) assert.deepEqual(read(text).lines, [9, 13], text);
  assert.deepEqual(read("[13] [2]").lines, [13, 2]);
  for (const text of ["9", "line 9", "(9)", "[9", "9]", "[9.5]", "[1000]", "[-9]", "[take 2]", "[2 pills]", "[2026-12-23]", "", null, undefined, 9, {}]) assert.deepEqual(read(text), nothing, String(text));
});

test("a bare number counts only right after [none], at the very end", () => {
  assert.deepEqual(read("[none: x] 13.").lines, [13]);
  assert.deepEqual(read("[none] line 13").lines, [13]);
  for (const text of ["[none: x] take 4", "[none: x] 4 pills", "[2] 13", "13 [none: x]"]) assert.deepEqual(read(text).lines, text.startsWith("[2]") ? [2] : [], text);
  assert.deepEqual(read("[none: 4 pills, line 2] [13]").lines, [13]); // numbers in a quotation are not lines
});

test("a quotation is the person's own text, cut where words end", () => {
  const about = (quoted, ...said) => read(`[none: ${quoted}] [13]`, ...said).about;
  assert.equal(about("“IBUPROFEN GEL”?"), "Ibuprofen  gel");
  assert.equal(about("ｉｂｕｐｒｏｆｅｎ gel"), "Ibuprofen  gel");
  assert.equal(about("ibuprofen\u200B gel"), "Ibuprofen  gel");
  assert.equal(about("cafe\u0301 solo", "¿puede tomar CAFÉ SOLO hoy?"), "CAFÉ SOLO");
  assert.equal(about("타이레놀", "타이레놀을 먹어도 되나요?"), "타이레놀");
  assert.equal(about("타이레놀".normalize("NFD"), "타이레놀을 먹어도 되나요?"), "타이레놀");
  assert.equal(about("타이레놀", "타이레놀을 먹어도 되나요?".normalize("NFD")), "타이레놀".normalize("NFD")); // typed on a computer that takes syllables apart
  assert.equal(about("冷水澡", "他可以洗冷水澡嗎"), "冷水澡");
  assert.equal(about("a cold shower", "can he have a cold shower?", "and tomorrow?"), "a cold shower"); // the question before
  assert.equal(about("shower", "a shower before", "a SHOWER now"), "SHOWER"); // this one first
  assert.equal(read("[none: nobody typed this] [none: both tonight] [13]").about, "both tonight");
});

test("anything else in a quotation is not shown", () => {
  const about = (quoted, ...said) => read(`[none: ${quoted}] [13]`, ...said).about;
  assert.equal(about("take four tonight"), null);
  assert.equal(about("it is safe"), null);
  assert.equal(about("a"), null);
  assert.equal(about("..."), null);
  assert.equal(about("may he take both tonight, and is ibuprofen gel ok"), null); // the whole question
  assert.equal(about("x".repeat(61), `${"x".repeat(61)} y`), null);
  assert.equal(about("x".repeat(60), `${"x".repeat(60)} y`), "x".repeat(60));
  // Half a word or half a number would say something the person did not.
  assert.equal(about("ill", "is this pill ok"), null);
  assert.equal(about("0 mg", "he took 80 mg today"), null);
  assert.equal(about("5 kg", "up 1.5 kg today"), null);
  assert.equal(about("1", "up 1.5 kg today"), null);
  assert.equal(about("二粒", "他吃了十二粒"), null);
  assert.equal(about("pill now", "one spill now, a pill now"), "pill now"); // the second place is a whole word
});

test("huge and hostile text is read quickly", () => {
  const began = performance.now();
  for (const piece of ["[", "[ ", "[none:", "[none: a", "[1, ", "[1 and 2 ", "[none] 1 , ", " ", "\u0301", "ﷺ", "]", "[none: take both] "]) read(piece.repeat(Math.ceil(100_000 / piece.length)), `${"take both ".repeat(100)}`);
  assert.ok(performance.now() - began < 1500, `${performance.now() - began} ms`);
});

test("the marker goes over the very number that was counted, however it was typed", () => {
  /** @param {string} text @param {string} words as code takes them @param {number} nth */
  const marked = (text, words, nth) => { const { raw } = plain(text); let at = -1; for (let i = 0; i <= nth; i++) at = raw.indexOf(words, at + 1); assert.ok(at >= 0, `${raw}: ${words}`); const place = standsAt({ raw, at, end: at + words.length }, text); return place && [place[0], text.slice(...place)]; };
  for (const [text, words, nth, want] of /** @type {[string, string, number, [number, string]][]} */ ([
    ["900 mg? No, 1,200 mg at noon and 1200 mg at six", "1200 mg", 0, [12, "1,200 mg"]], ["900 mg? No, 1,200 mg at noon and 1200 mg at six", "1200 mg", 1, [33, "1200 mg"]],
    ["½ liter at noon, 0.5 liter at six", "0.5 liter", 0, [0, "½ liter"]], ["½ liter at noon, 0.5 liter at six", "0.5 liter", 1, [17, "0.5 liter"]],
    ["down 1,5 lb and drank 1,5 l", "1.5 l", 1, [22, "1,5 l"]], ["1 ½ liter before, ½ liter now", "0.5 liter", 0, [18, "½ liter"]], ["1 ½ liter before, ½ liter now", "1.5 liter", 0, [0, "1 ½ liter"]],
    ["минус 1,5 лб, выпил 1,5 л", "1.5 л", 1, [20, "1,5 л"]], ["물 1,200ml예요", "1200ml", 0, [2, "1,200ml"]],
  ])) assert.deepEqual(marked(text, words, nth), want, `${text}: ${words}`);
});
