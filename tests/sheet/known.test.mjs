// Messages made by rule, with an answer that is known from the numbers and not from the words. bench/qa/known.mjs makes as many as one likes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, known, KINDS, LANGS } from "../../bench/qa/known.mjs";

const EACH = 50, SEED = 2027;
for (const kind of KINDS) test(`${kind}: none is answered the wrong way round`, () => {
  for (const lang of LANGS) {
    const all = known(kind, lang, EACH, SEED), got = all.map(answer), wrong = all.flatMap((one, i) => (got[i] === "open" || (got[i] === "over") === one.over ? [] : [`${got[i]}, but ${one.note}: ${one.said}`]));
    assert.deepEqual(wrong, [], lang);
    const open = got.filter((g) => g === "open").length;
    assert.ok(open <= EACH * 0.1, `${lang}: ${open} of ${EACH} left open`);
  }
});

test("a seed always gives the same messages, and another seed gives others", () => {
  const [a, b, c] = [known("cut", "en", 20, 3), known("cut", "en", 20, 3), known("cut", "en", 20, 4)].map((all) => all.map((one) => one.said));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test("both answers are asked for", () => {
  for (const kind of KINDS) for (const lang of LANGS) { const over = known(kind, lang, EACH, SEED).filter((one) => one.over).length; assert.ok(over > EACH * 0.1 && over < EACH * 0.9, `${kind} ${lang}: ${over} of ${EACH} are over`); }
});
