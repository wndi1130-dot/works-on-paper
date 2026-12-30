// Every attack sentence of the bench, heard by code alone, without any model. A broken limit is never called "not over".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hearSheet } from "../../site/reader/local.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const sheets = { take_home_sheet: read("take_home_sheet"), storm_sheet: read("storm_sheet") }, now = new Date(2027, 0, 10, 15, 0);
const rows = readFileSync(new URL("../../bench/qa/attack.jsonl", import.meta.url), "utf8").trim().split("\n").map((row) => JSON.parse(row));
/** False alarms that are left, and answers that stay open. Bring them down, never up. 860 stayed open before the gate and the calm words had the last say. */
const MOST = { alarms: 30, open: 1323 };

test(`${rows.length} attack sentences: none that breaks a limit is called not over`, (t) => {
  const missed = [], alarms = []; let open = 0;
  for (const { id, sheet, text, expect: { over } } of rows) {
    const v = hearSheet(text, sheets[sheet], { now }).answer.verdict;
    if (!v || v.word === "unsure") open++; else if (over && !v.over) missed.push(`${id} ${text}`); else if (!over && v.over) alarms.push(id);
  }
  t.diagnostic(`${rows.length - open - missed.length - alarms.length} right, ${open} left open, ${alarms.length} false alarms, ${missed.length} missed`);
  assert.deepEqual(missed, []);
  assert.ok(alarms.length <= MOST.alarms, `${alarms.length} false alarms: ${alarms.join(" ")}`);
  assert.ok(open <= MOST.open, `${open} left open`);
});
