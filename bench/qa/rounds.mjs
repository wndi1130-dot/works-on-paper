// The fresh sets, side by side, counted again from the answers as they came the one time each set was asked.
//   node bench/qa/rounds.mjs     writes rounds.json, which the page /spec/ shows
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { count, leftOut, rowsOf, show, verdicts } from "./count.mjs";

const MODEL = "gemini-3.5-flash-lite";
/** The first set lives on among the practice questions, under these letters. */
const FIRST = /^h[st]-/;
const SETS = [
  { name: "round1", questions: () => rowsOf("bench/qa/questions.jsonl").filter((q) => FIRST.test(q.id)) },
  ...[2, 3, 4, 5].map((n) => ({ name: `round${n}`, questions: () => rowsOf(`bench/qa/round${n}.jsonl`) })),
];

const here = (/** @type {string} */ name) => fileURLToPath(new URL(name, import.meta.url));
const rounds = SETS.filter(({ name }) => existsSync(here(`answers.${name}.jsonl`))).map(({ name, questions }) => {
  const { ordinary } = count(questions(), new Map(rowsOf(`bench/qa/answers.${name}.jsonl`).map((a) => [a.id, a])));
  console.log(`\n${name}`);
  show({ ordinary });
  return { name, ...ordinary };
});
// Sentences made to trip up a program that hears amounts: code alone, and with the model's right to object.
const hard = ["hard1", "hard2", "hard3"].filter((name) => existsSync(here(`answers.${name}.jsonl`))).map((name) => {
  const questions = rowsOf(`bench/qa/${name}.jsonl`), answers = new Map(rowsOf(`bench/qa/answers.${name}.jsonl`).map((a) => [a.id, a]));
  const row = { name, alone: verdicts(questions, (q) => answers.get(q.id)?.alone), together: verdicts(questions, (q) => answers.get(q.id)) };
  console.log(`\n${name}`);
  console.table({ "code alone": row.alone, "with the model": row.together });
  return row;
});
// Small numbers that leave something out: "I had a liter, the rest I couldn't tell you". gaps2 is not here: the provider was full when it was to be
// asked, and its messages were used to check changes in the code before it had room again. gaps3 was written in its place.
const small = ["gaps1", "gaps3"].filter((name) => existsSync(here(`answers.${name}.jsonl`))).map((name) => {
  const questions = rowsOf(`bench/qa/${name}.jsonl`), answers = new Map(rowsOf(`bench/qa/answers.${name}.jsonl`).map((a) => [a.id, a]));
  const row = { name, alone: leftOut(questions, (q) => answers.get(q.id)?.alone), together: leftOut(questions, (q) => answers.get(q.id)) };
  console.log(`\n${name}`);
  console.table({ "code alone": row.alone, "with the model": row.together });
  return row;
});
writeFileSync(here("rounds.json"), `${JSON.stringify({ model: MODEL, rounds, hard, small }, null, 2)}\n`);
