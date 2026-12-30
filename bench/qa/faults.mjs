// Breaks the first count on purpose and looks whether the second one notices.
//   node bench/qa/faults.mjs [-v]     -v prints every fault that got through
//
// Takes every sentence of the practice and attack sets in which a limit is broken and the reader says so. Then the first
// count is made to lose one of the numbers, or to put it aside as yesterday's. Where the first count now comes to "not over",
// the screen may only say that it is not sure. A copy of the site is broken, never the site. No model takes part.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = (/** @type {string} */ name) => fileURLToPath(new URL(`../../${name}`, import.meta.url)), copy = root("bench/.cache/broken");
mkdirSync(copy, { recursive: true });
for (const part of ["config.js", "ink", "paper", "reader", "runtime", "scan", "sheet", "ui"]) cpSync(root(`site/${part}`), `${copy}/${part}`, { recursive: true });
const ear = `${copy}/sheet/hear.js`, whole = readFileSync(ear, "utf8"), start = "export function hear(text) {";
if (whole.split(start).length !== 2) throw new Error("hear() is not where it was.");
writeFileSync(ear, `${whole.replace(start, "function heardWell(text) {")}\nexport function hear(text) { const heard = heardWell(text); return globalThis.breakIt ? globalThis.breakIt(heard, text) : heard; }\n`);

const [{ hear }, { hearSheet }] = await Promise.all([import("../.cache/broken/sheet/hear.js"), import("../.cache/broken/reader/local.js")]);
const sheets = Object.fromEntries(["take_home_sheet", "storm_sheet"].map((name) => [name, JSON.parse(readFileSync(root(`samples/${name}.sheet.json`), "utf8"))])), now = new Date(2027, 0, 10, 15, 0);
const says = (/** @type {any} */ q) => { const v = hearSheet(q.text, sheets[q.sheet], { now }).answer.verdict; return !v || v.word === "unsure" ? "open" : v.over ? "over" : "not over"; };

const result = { sentences: 0, faults: 0, stillOver: 0, leftOpen: 0, gotThrough: 0 };
for (const set of ["questions", "round2", "attack"]) for (const q of readFileSync(root(`bench/qa/${set}.jsonl`), "utf8").trim().split("\n").map((row) => JSON.parse(row))) {
  globalThis.breakIt = null;
  if (q.expect.over !== true || says(q) !== "over") continue;
  result.sentences++;
  const heard = hear(q.text);
  for (const list of ["amounts", "spans"]) for (const [i, item] of heard[list].entries()) if (!item.aside && !item.day) for (const way of ["lost", "aside"]) {
    globalThis.breakIt = (/** @type {any} */ h, /** @type {string} */ text) => {
      if (text !== q.text || !h[list][i]) return h;
      const some = way === "lost" ? h[list].toSpliced(i, 1) : h[list].with(i, { ...h[list][i], aside: "then", clear: true });
      return { ...h, [list]: some, pair: h.pair && [h.pair.was, h.pair.is].includes(item.value) ? null : h.pair };
    };
    const now = says(q);
    result.faults++;
    if (now === "over") result.stillOver++; else if (now === "open") result.leftOpen++; else { result.gotThrough++; if (process.argv.includes("-v")) console.log(`${q.id}  "${item.text}" ${way}  ${q.text}`); }
  }
}
globalThis.breakIt = null;
writeFileSync(root("bench/qa/faults.json"), `${JSON.stringify(result, null, 2)}\n`);
console.log(result, `\nOf ${result.leftOpen + result.gotThrough} faults that would have turned the answer round, ${result.leftOpen} left it open.`);
