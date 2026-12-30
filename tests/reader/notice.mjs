// Replay the same words beside two real water verdicts. This isolates the reader's
// safety decision from any changes to the parser's arithmetic or choice of topic.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerLocally, whoToCall } from "../../site/reader/local.js";
import { unsaid } from "../../site/reader/silent.js";
import { readSheet } from "../../site/sheet/sheet.js";
import { answerCalls, answerLines } from "../../site/ui/answer.js";

const sheet = (name) => readSheet(JSON.parse(readFileSync(new URL("../../samples/" + name + ".network.json", import.meta.url), "utf8")));
export const home = sheet("take_home_sheet"), storm = sheet("storm_sheet"), now = new Date(2027, 0, 9, 19, 5);
export const ask = (text, paper = home) => answerLocally(text, paper, { now });
const languages = ["en", "ko", "es", "zh", "vi", "ru"];
const water = ["Water today # ml.", "물 #ml 마셨어요.", "Hoy bebí # ml de agua.", "今天喝了#毫升水。", "Hôm nay uống # ml nước.", "Сегодня выпил # мл воды."];
const cases = new Map();

export function inBoth(kind, phrases, what = "silent") {
  assert.equal(phrases.length, languages.length);
  for (const [i, phrase] of phrases.entries()) for (const ml of [1300, 2700]) {
    test(kind + " · " + languages[i] + " · " + ml, () => {
      const amount = water[i].replace("#", String(ml)), text = phrase + " " + amount;
      if (!cases.has(amount)) cases.set(amount, ask(amount));
      const measured = cases.get(amount);
      assert.equal(measured.verdict?.word, ml > 2000 ? "over" : "under", amount);
      const a = unsaid(measured, text, home, whoToCall, now);
      if (ml > 2000 || what === "plain") assert.deepEqual(a.verdict, measured.verdict, text);
      else assert.ok(!a.verdict || a.verdict.word === "unsure", text);
      if (what === "danger") {
        assert.ok(answerLines(a, home).includes(11), text);
        assert.ok(answerCalls(a, home).some(c => c.tel === "911"), text);
      } else if (what === "plain") assert.equal(a.about, null, text);
      else {
        assert.ok(a.about && phrase.includes(a.about), text + " / " + a.about);
        if (ml < 2000) assert.ok(a.lines.includes(13), text);
      }
    });
  }
}
