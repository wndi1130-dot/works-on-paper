// Questions as people send them, most of them with numbers that are about something else. said.cases.txt holds one a row:
//   set language sheet want | question || what a model claimed, when it is that claim that is checked
// Sets: A numbers that belong to nothing, B lengths of time, C amounts said twice, in other units or as a total, D to L odd ones, R misses of an earlier round,
// S two typed times, totals and repeats, other people's numbers, dates in words, what had already begun.
// Sheet: h the take-home sheet, s the storm sheet. Want: over, under, or open when nobody can be sure; then the truth, if there is one, stands in brackets.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkLimit, checkSaid, limitAsked } from "../../site/sheet/check.js";
import { hear } from "../../site/sheet/hear.js";

process.env.TZ = "America/New_York";
const NOW = new Date(2027, 0, 20, 19, 0);
const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const SHEETS = { h: read("take_home_sheet"), s: read("storm_sheet") };
const rows = readFileSync(new URL("said.cases.txt", import.meta.url), "utf8").split(/\r?\n/).filter((row) => row.trim() && !row.startsWith("#")).map((row) => {
  const m = /^(\w) (\w\w) ([hs]) (over|under|open)(?:\((over|under)\))? \| (.+?)(?: \|\| (\{.*\}))?$/.exec(row);
  assert.ok(m, `not a case: ${row}`);
  return { set: m[1], lang: m[2], sheet: SHEETS[m[3]], want: m[4], truth: m[5] ?? m[4], text: m[6], claim: m[7] ? JSON.parse(m[7]) : null };
});
/** What a person is told: over, under, or neither. */
const told = (r) => (!r.ok || r.word === "unsure" ? "open" : r.passed ? "over" : "under");

for (const lang of ["en", "ko", "es", "zh", "vi", "ru"]) {
  test(`${lang}: over, not over, or not sure`, () => {
    const wrong = [];
    for (const { sheet, want, text, claim } of rows.filter((row) => row.lang === lang)) {
      const what = claim ? claim.what : limitAsked(sheet, text, NOW);
      const got = what ? told(claim ? checkLimit(sheet, claim, { said: text, now: NOW }) : checkSaid(sheet, what, { said: text, now: NOW })) : "open";
      if (got !== want) wrong.push(`${got} instead of ${want}, asked ${what}: ${text}`);
    }
    assert.deepEqual(wrong, [], wrong.join("\n"));
  });
}

test("every set has at least ten questions in every language", () => {
  for (const set of "ABCDS") for (const lang of ["en", "ko", "es", "zh", "vi", "ru"]) assert.ok(rows.filter((row) => row.set === set && row.lang === lang).length >= 10, `${set} ${lang}`);
});

test("a model that passes on only a part, or too much, never turns the answer round", () => {
  const wrong = [];
  for (const { sheet, truth, text } of rows.filter((row) => !row.claim && row.truth !== "open")) {
    const what = limitAsked(sheet, text, NOW), heard = hear(text);
    if (!what) continue;
    const said = [...heard.amounts.map((a) => ({ amount: a.value, unit: a.unit ?? undefined })), ...heard.spans.map((s) => ({ amount: s.n, unit: `${s.unit}s` }))].slice(0, 5), day = heard.times.find((t) => t.day !== null)?.text;
    for (let some = 1; some < 1 << said.length; some++) for (const over of new Set([undefined, day])) {
      const amounts = said.filter((_, i) => some & (1 << i)), got = told(checkLimit(sheet, { what, amounts, ...(over && { over }) }, { said: text, now: NOW }));
      if (got !== "open" && got !== truth) wrong.push(`${got} instead of ${truth}, ${what} ${JSON.stringify(amounts)} ${over ?? ""}: ${text}`);
    }
  }
  assert.deepEqual(wrong, [], wrong.join("\n"));
});
