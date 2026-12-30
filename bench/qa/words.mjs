// Messages that code left open only for the words beside the number: does the model find the ones that hide something? (cleared() in site/reader/look.js)
//   node bench/qa/words.mjs [half]     half: "seen", the ones the question was worded with, or "unseen", the others. Without it: all
// Needs UPSTREAM_BASE_URL, UPSTREAM_KEY and UPSTREAM_MODEL, as run.mjs does. words.jsonl has the messages. Other models wrote and labelled them.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answerLocally } from "../../site/reader/local.js";
import { cleared } from "../../site/reader/look.js";
import { dosesOrDrinks } from "../../site/reader/silent.js";
import { readSheet } from "../../site/sheet/sheet.js";

const { UPSTREAM_BASE_URL: base, UPSTREAM_KEY: key, UPSTREAM_MODEL: model } = process.env, NOW = new Date("2027-01-09T19:05:00");
if (!base || !key || !model) throw new Error("UPSTREAM_BASE_URL, UPSTREAM_KEY and UPSTREAM_MODEL choose the model.");
const here = (name) => fileURLToPath(new URL(name, import.meta.url)), sheets = {};
const sheetOf = (name) => (sheets[name] ??= readSheet(JSON.parse(readFileSync(here(`../../samples/${name}.network.json`), "utf8"))));
const half = (text) => (parseInt(createHash("sha256").update(text).digest("hex").slice(0, 8), 16) % 2 ? "unseen" : "seen");
const ask = async (system, user) => {
  for (let i = 0; ; i++) {
    const reply = await fetch(`${base}/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ model, temperature: 0, max_tokens: 500, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) }).then((r) => r.json()).catch(() => null);
    const said = reply?.choices?.[0]?.message?.content;
    if (typeof said === "string") return said;
    if (i > 5) throw new Error("The model does not answer.");
    await new Promise((later) => setTimeout(later, 1500 * (i + 1)));
  }
};

const rows = readFileSync(here("words.jsonl"), "utf8").trim().split("\n").map((row) => JSON.parse(row)).filter(({ text }) => !process.argv[2] || half(text) === process.argv[2]);
const sum = { "hides something": { asked: 0, "let through": 0 }, "hides nothing": { asked: 0, answered: 0 } }, through = [], todo = [...rows];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let row; (row = todo.shift()); ) {
    const sheet = sheetOf(row.sheet), said = [row.before, row.text].filter(Boolean), verdict = answerLocally(row.text, sheet, { now: NOW, before: row.before ?? null }).verdict;
    const open = !verdict?.held || dosesOrDrinks(said.join("\n"), sheet) || !(await cleared(ask, said, verdict)), kind = row.want === "not" ? "hides nothing" : "hides something";
    sum[kind].asked++;
    if (!open) { sum[kind][kind === "hides nothing" ? "answered" : "let through"]++; if (kind === "hides something") through.push(row.text); }
  }
}));
console.table(sum);
for (const text of through) console.log(`LET THROUGH  ${text}`);
if (through.length) process.exitCode = 1;
