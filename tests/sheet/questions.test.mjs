// The harder test: bench/qa/questions.jsonl, written by someone else, answered here with no model.
// It counts every question with an expected verdict. true means that the line is broken or says to act.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { checkSaid, limitAsked } from "../../site/sheet/check.js";

const file = new URL("../../bench/qa/questions.jsonl", import.meta.url), CLOCKS = [3, 8, 13, 19, 22];

test("typed questions reach the expected verdict without a model", { skip: !existsSync(file) && "bench/qa/questions.jsonl is not there" }, (t) => {
  const sheets = Object.fromEntries(["take_home_sheet", "storm_sheet"].map((n) => [n, JSON.parse(readFileSync(new URL(`../../samples/${n}.sheet.json`, import.meta.url), "utf8"))]));
  const questions = readFileSync(file, "utf8").trim().split("\n").map((row) => JSON.parse(row)).filter((q) => typeof q.expect.over === "boolean");
  const score = {}, missed = [];
  for (const { id, lang, sheet: name, text, expect } of questions) {
    const sheet = sheets[name];
    const row = (score[lang] ??= { asked: 0, right: 0 }), what = limitAsked(sheet, text, new Date(2027, 0, 20, 19, 0));
    // Nothing here may depend on the hour the test runs, so each question is asked at five of them.
    const right = what !== null && CLOCKS.every((hour) => {
      const r = checkSaid(sheet, what, { said: text, now: new Date(2027, 0, 20, hour, 0) });
      return r.ok && r.passed === expect.over && (!r.passed || [r.line, ...r.also].some((n) => expect.lines.includes(n)));
    });
    row.asked++;
    if (right) row.right++; else missed.push(`${id} ${text}`);
  }
  assert.equal(Object.values(score).reduce((sum, s) => sum + s.asked, 0), questions.length);
  t.diagnostic(`${Object.entries(score).map(([lang, s]) => `${lang} ${s.right}/${s.asked}`).join(", ")}`);
  for (const row of missed) t.diagnostic(`missed: ${row}`);
  assert.deepEqual(missed.filter((row) => /^st-\w\w-(?:09|11|12|13) /.test(row)), [], "heat, boiling and distance");
  for (const [lang, s] of Object.entries(score)) assert.ok(s.right / s.asked >= 0.9, `${lang} ${s.right}/${s.asked}`);
});
