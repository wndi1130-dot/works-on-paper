// Two more finders wrote 480 sentences that nobody had seen, and none of them got a wrong "not over". Then they looked for
// weak places on purpose, and found these. probed.cases.txt has them, with their neighbours in the other languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { home, storm } from "./gate-cases.mjs";

const blocks = readFileSync(new URL("probed.cases.txt", import.meta.url), "utf8").replace(/\r/g, "").trim().split("\n\n").slice(1).map((b) => b.split("\n"));
for (const [name, ...lines] of blocks) test(name, () => {
  const wrong = lines.flatMap((line) => {
    const [, on, want, all, clock = "19:05"] = /** @type {RegExpExecArray} */ (/^([ts]) (not|over|open) (.+?)(?: @(\d\d:\d\d))?$/.exec(line)), turns = all.split(" || "), said = turns.pop() ?? "";
    const v = answerLocally(said, on === "t" ? home : storm, { now: new Date(`2027-01-09T${clock}:00`), before: turns[0] ?? null }).verdict, got = !v || v.word === "unsure" ? "open" : v.over ? "over" : "not";
    // What is over may be left open too. Only "not over" would be wrong there.
    return got === want || (want === "over" && got === "open") ? [] : [`${got} instead of ${want}: ${line.slice(2)}`];
  });
  assert.deepEqual(wrong, []);
});
