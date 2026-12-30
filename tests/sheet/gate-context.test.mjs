import assert from "node:assert/strict";
import { test } from "node:test";
import { answerLocally } from "../../site/reader/local.js";
import { storm, now } from "./gate-cases.mjs";

for (const text of [
  "Инсулин в холодильнике лежит с весны, уже 40 дней. Ему ничего?",
  "Insulin has been in the fridge since spring, already 40 days.",
  "外面在下雨，發電機放車庫裡、門開著應該就可以吧？",
]) test(`do not invent exposure or a running machine | ${text}`, () => {
  const { verdict } = answerLocally(text, storm, { now });
  assert.ok(!verdict || verdict.word === "unsure");
});
