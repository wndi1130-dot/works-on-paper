// Sentences of two finders who tried to get a wrong "not over" past the calm words, with neighbours in six languages, and
// the plain ones beside them that must keep their answer. finders.cases.txt has them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { home, storm } from "./gate-cases.mjs";

const now = new Date("2027-01-09T19:05:00"), blocks = readFileSync(new URL("finders.cases.txt", import.meta.url), "utf8").replace(/\r/g, "").trim().split("\n\n").slice(1).map((b) => b.split("\n"));
for (const [name, ...lines] of blocks) test(name, () => {
  const wrong = lines.flatMap((line) => {
    const [, on, want, said] = /** @type {RegExpExecArray} */ (/^([ts]) (not|over|open) (.+)$/.exec(line)), v = answerLocally(said, on === "t" ? home : storm, { now }).verdict;
    const got = !v || v.word === "unsure" ? "open" : v.over ? "over" : "not";
    return got === want ? [] : [`${got} instead of ${want}: ${said}`];
  });
  assert.deepEqual(wrong, []);
});
