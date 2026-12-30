// What a person has already settled, or told without a number: one sentence a line in settled.cases.txt, in six languages and on both sides of the limit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hearSheet } from "../../site/reader/local.js";
import { hear } from "../../site/sheet/hear.js";
import { settle, weighed, worked } from "../../site/sheet/numbers.js";
import { readSheet } from "../../site/sheet/sheet.js";
import { neverBoiled } from "../../site/sheet/elsewhere.js";

const sheet = (/** @type {string} */ name) => readSheet(JSON.parse(readFileSync(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")));
const sheets = /** @type {Record<string, any>} */ ({ t: sheet("take_home_sheet"), s: sheet("storm_sheet") });
const now = new Date("2027-01-10T19:00:00");

for (const block of readFileSync(new URL("settled.cases.txt", import.meta.url), "utf8").replace(/\r/g, "").split("\n\n").slice(1)) {
  const [head, ...lines] = block.trim().split("\n");
  test(head.slice(2), () => {
    const wrong = lines.flatMap((line) => {
      const [, on, want, said] = /** @type {RegExpExecArray} */ (/^(\w) (\S+) (.*)$/.exec(line)), { verdict } = hearSheet(said, sheets[on], { now }).answer;
      const got = !verdict || verdict.word === "unsure" ? "~" : verdict.over ? "over" : "not";
      return (want === "~" ? got !== "not" : got === (want === "?" ? "~" : want)) ? [] : [`${got} for: ${line}`];
    });
    assert.deepEqual(wrong, []);
  });
}

test("a total is trusted only when the arithmetic behind it comes out", () => {
  assert.equal(worked("two cups of 250 ml and 300 ml, total 800 ml"), "two cups of and , total 800 ml ".replace("two cups of ", " "));
  for (const same of ["500 ml, then 700 ml, then 1200 ml", "two cups of 250 ml and 300 ml, total 900 ml", "2 beers of 500 ml, total 1000 ml"]) assert.equal(worked(same), same);
});

test("words of alcohol are never taken away", () => {
  for (const said of ["don't count the beer again", "no cuentes la cerveza otra vez", "맥주를 또 세지 마세요", "不要再把啤酒算一次", "đừng cộng bia thêm lần nữa", "не считай пиво ещё раз"]) assert.equal(settle(said), said);
});

test("differences between listed weights are dropped only when they are right", () => {
  assert.equal(weighed("150, 151, 152, up 2 lb"), "150 lb, 151 lb, 152 lb, up ");
  for (const same of ["150, 151, 152, up 5 lb", "i'm 64, i was 175.4 lb and now 178.6 lb, up 3.2 lb", "tôi 72 tuổi, từ 70.5 kg lên 73.1 kg, tăng 2.6 kg", "我68歲,58.9公斤,現在61.1公斤,多2.2公斤,打555-0142", "room 150, 151 on monday, 60 today, up 1 lb"]) assert.equal(weighed(same), same);
});

test("water that was going to boil, or did boil in the end, is not water that never boiled", () => {
  for (const f of ["if it never came to a boil", "it never boiled, then it boiled for a minute", "wait until it boils", "수돗물을 3분 동안 끓였어요", "水有沒有滾", "冰箱一直沒開過", "nuoc soi roi", "вода закипела"]) assert.equal(neverBoiled(f), null, f);
  assert.ok(neverBoiled("it never really boiled"));
});

test("a Korean word that is both \"about\" and \"medicine\" is told apart by the number behind it, in every engine", () => {
  assert.equal(hear("저녁에는 약 2000mg 먹었어요. 나트륨이요.").amounts[0].whose?.includes("pills") ?? false, false);
  assert.ok(hear("혈압 약 먹었어요").topics.includes("pills"));
});
