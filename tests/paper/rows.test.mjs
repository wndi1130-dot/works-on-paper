// layout.js counts the rows of a sentence without a browser. Chrome breaks the same sentences here.
// One row too few and words leave their box on a printed sheet, so that must never happen. One too many only costs a little space.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { GRID, rows, SLOT } from "../../site/paper/layout.js";
import { medicineParts, partsOf } from "../../site/paper/parts.js";
import { HOURS, PURPOSES, TOPICS } from "../../site/sheet/book.js";
import { parseLine, PATTERNS, say } from "../../site/sheet/lines.js";
import { readSheet } from "../../site/sheet/sheet.js";
import { openPress } from "../../tools/print.mjs";
import { LANGS } from "./samples.mjs";

const PHONES = ["555-0142", "1-800-555-0142", "311"];
const DESKS = ["Marrow Point Heart Clinic desk", "Heart clinic (second floor)", "Ward 5 West", "Marrow Point Heart Failure and Transplant Clinic", "Harbor Light"];
const calls = Object.values(TOPICS).flatMap(({ en }, i) => ["", ...Object.values(HOURS).map((h) => `, ${h.en}`)].map((hours, k) => `${en}${hours}: ${DESKS[(i + k) % DESKS.length]}, ${PHONES[(i + 2 * k) % PHONES.length]}.`));
const NAMES = ["Sulfamethoxazole-trimethoprim 800 mg", "Isosorbide mononitrate 120 mg", "Furosemide 40 mg"];
const medicines = Object.values(PURPOSES).map(({ en }, i) => `${NAMES[i % NAMES.length]}, for ${en}: take ${["2 pills in the morning, 2 pills at noon, 2 pills in the evening and 2 pills at bedtime", "2 pills only when you need it, at least 12 hours apart, no more than 8 pills a day", "1 pill in the morning"][i % 3]}.`);

/** The widths a sentence has on a sheet, in inches. */
const WIDTHS = { page: GRID.right - GRID.text, left: GRID.split - GRID.text, right: GRID.right - GRID.secondText, aside: GRID.aside - GRID.text };
const SIZES = [15, 14.5, 14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5, 10.25];

let press;
before(async () => { press = await openPress(); });
after(async () => { await press?.close(); });

/** How many rows Chrome gives each sentence. Runs in the page. */
async function inChrome(cases) {
  const { maker, saidOf } = await import(/** @type {string} */ ("/paper/paper.js"));
  const make = maker(document), papers = {};
  for (const lang of new Set(cases.map((c) => c.lang))) {
    const paper = (papers[lang] = make("article", "paper"));
    paper.lang = lang;
    Object.assign(paper.style, { height: "auto", overflow: "visible" });
  }
  document.body.replaceChildren(...Object.values(papers));
  const made = cases.map(({ line, text, lang, width, pt }) => {
    const holder = make("div", line.type === "med" ? "med" : ""), said = saidOf(make, line, text);
    Object.assign(holder.style, { width: `${width}in`, fontSize: `${pt / 72}in` });
    said.style.width = "auto";
    holder.append(said);
    papers[lang].append(holder);
    return said;
  });
  await document.fonts.ready;
  const high = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  return made.map((said) => (said.querySelector(".name") ? [".name", ".take"].map((part) => (said.querySelector(part) ? high(said.querySelector(part)) : 0)) : [high(said)]));
}

const langTag = { zh: "zh-Hant" };

/** @param {any[]} lines */
async function compare(lines) {
  const cases = [];
  for (const line of lines) for (const lang of LANGS) {
    const text = say(line, lang)?.text ?? line.text;
    const widths = line.type === "med" ? [SLOT.x - 0.1 - GRID.text] : Object.values(WIDTHS);
    for (const width of widths) for (const pt of SIZES) cases.push({ line, text, lang: langTag[lang] ?? lang, width, pt });
  }
  const real = await press.page.evaluate(inChrome, cases);
  const few = [], many = [];
  cases.forEach(({ line, text, lang, width, pt }, i) => {
    const parts = line.type === "med" ? Object.values(medicineParts(line, text)).filter(Array.isArray) : [partsOf(line, text)];
    parts.forEach((part, k) => {
      const counted = part.length ? rows(part, width, pt) : 0;
      if (counted < real[i][k]) few.push(`${lang} ${width.toFixed(2)} in ${pt} pt: ${counted} rows, Chrome ${real[i][k]}: ${part.map((p) => p.text).join("|")}`);
      if (counted > real[i][k]) many.push(`${lang} ${width.toFixed(2)} in ${pt} pt: ${counted} rows, Chrome ${real[i][k]}: ${part.map((p) => p.text).join("|")}`);
    });
  });
  return { few, many, all: cases.length };
}

const parsed = (/** @type {string[]} */ sentences) => sentences.map((text) => { const line = parseLine(text); assert.ok(line, `not a sentence of the book: ${text}`); return line; });
const sheets = async () => (await Promise.all(["take_home_sheet", "storm_sheet"].map(async (name) => readSheet(JSON.parse(await readFile(new URL(`../../samples/${name}.network.json`, import.meta.url), "utf8")))))).flatMap((sheet) => sheet.lines);

for (const [what, given] of /** @type {[string, () => any]} */ ([
  ["every sentence of the book", () => parsed(PATTERNS.filter(({ type }) => type !== "med").map(({ example }) => example))],
  ["every medicine", () => parsed(medicines)],
  ["who to call: the full stop goes where the number goes", () => parsed(calls)],
  ["the sheets we print", sheets],
])) test(what, { timeout: 240000 }, async () => {
  const { few, many, all } = await compare(await given());
  if (process.env.SHOW) console.log(`${what}: ${all} counted, ${few.length} too few, ${many.length} too many\n${[...few.slice(0, 12), "--", ...many.slice(0, 6)].join("\n")}`);
  assert.deepEqual(few.slice(0, 5), [], `${few.length} of ${all} have too few rows`);
  assert.ok(many.length <= all * 0.06, `${many.length} of ${all} have too many rows, such as ${many[0]}`);
});
