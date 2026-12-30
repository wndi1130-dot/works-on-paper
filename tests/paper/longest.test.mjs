// Every sentence of the book at its longest, in six languages: nothing is cut off, laid over another or left out.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PAGE } from "../../site/paper/geometry.js";
import { layout } from "../../site/paper/layout.js";
import { PURPOSES } from "../../site/sheet/book.js";
import { parseLine, PATTERNS, say } from "../../site/sheet/lines.js";
import { openPress } from "../../tools/print.mjs";
import { checkWords, measure } from "./measure.mjs";
import { inLang, LANGS, samples } from "./samples.mjs";

const NAMES = ["Sulfamethoxazole-trimethoprim 800 mg", "Amoxicillin-clavulanate 875 mg", "Isosorbide mononitrate 120 mg", "Hydrochlorothiazide 12.5 mg", "Levothyroxine 112 mcg"];
const OFTEN = "2 pills in the morning, 2 pills at noon, 2 pills in the evening and 2 pills at bedtime", NEED = "2 pills only when you need it, at least 12 hours apart, no more than 8 pills a day", DAILY = "1 pill in the morning";
const WHO = "Marrow Point Heart Failure Clinic";
const medicines = Object.values(PURPOSES).map(({ en }, i) => `${NAMES[i % NAMES.length]}, for ${en}: take ${[OFTEN, NEED, DAILY][i % 3]}.`);
/** The examples of the book, with the longest names where a name stands. */
const others = PATTERNS.filter(({ type }) => type !== "med").map(({ example }) => example.replaceAll("Ward 5 West", WHO).replace("Room 210", "Room 210, second floor, west elevators").replace("Heart clinic", "Heart failure and transplant clinic").replace("40 Harbor Road", "4000 North Harbor Road, entrance B").replace("ibuprofen (Advil, Motrin) or naproxen (Aleve)", "ibuprofen (Advil, Motrin), naproxen (Aleve), celecoxib (Celebrex) or diclofenac (Voltaren)")
  .replace("Chest pain, trouble breathing or fainting", "Chest pain, trouble breathing, new confusion, trouble speaking or one side of the face drooping"));

/** From the top of the page to its foot. */
const ORDER = ["medicines", "every-day", "call-if", "food-medicine", "stay-safe", "emergency", "notes", "where-to-go", "who-to-call", "next", "questions"];

let press, job;
before(async () => { job = (await samples()).storm; press = await openPress(); });
after(async () => { await press?.close(); });

const wordings = (line) => LANGS.map((lang) => say(line, lang)?.text ?? line.text);
/** As many of the lines as one page takes, in the order of the page. @param {any[]} lines */
function pageOf(lines) {
  for (let many = Math.min(lines.length, 12); many > 0; many--) {
    const page = lines.slice(0, many).map((line, i) => ({ ...line, n: i + 1 }));
    try { layout({ lines: page }, wordings); return page; } catch (error) { if (error.code !== "too-long") throw error; }
  }
  throw new Error(`No page takes: ${lines[0].text}`);
}

for (const [what, sentences] of /** @type {[string, string[]][]} */ ([["what a medicine is for, with the longest names", medicines], ["every other sentence", others]])) test(what, { timeout: 240000 }, async () => {
  let left = sentences.map((text) => { const line = parseLine(text); assert.ok(line, `not a sentence of the book: ${text}`); return line; }).sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
  while (left.length) {
    const lines = pageOf(left);
    left = left.slice(lines.length);
    for (const lang of LANGS) {
      await press.lay(inLang({ ...job, data: { ...job.data, lines } }, lang));
      const seen = await press.page.evaluate(measure);
      checkWords(seen, PAGE, `${lang}, from ${lines[0].text.slice(0, 40)}`);
      assert.deepEqual(seen.lines.map((l) => l.text), lines.map((l) => say(l, lang)?.text ?? l.text));
    }
  }
});
