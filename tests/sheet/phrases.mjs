// Writes docs/PHRASES.md from the modules, so the document cannot say something the code does not.
//   node tests/sheet/phrases.mjs          writes the file
//   phrases.test.mjs                      fails when the file is out of date
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import board from "../../site/sheet/board-phrases.js";
import { EXTRAS, FOODS, FROM, HEADS, HOURS, PLACES, PURPOSES, SENTENCES, SIGNS, THENS, TOPICS, VISITS } from "../../site/sheet/book.js";
import { parseHead, parseLine, PATTERNS, say, sayDoses, sayHead } from "../../site/sheet/lines.js";
import { LANGS, UI } from "../../site/sheet/words.js";

export const FILE = fileURLToPath(new URL("../../docs/PHRASES.md", import.meta.url));
const ids = LANGS.map((l) => l.id), others = ids.filter((id) => id !== "en");
const cell = (text) => String(text).replace(/\|/g, "\\|");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `|${" --- |".repeat(head.length)}`, ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`)].join("\n");
const names = ["English", "Korean", "Spanish", "Chinese (Traditional)", "Vietnamese", "Russian"];
const words = (rows) => table(names, Object.values(rows).map((row) => ids.map((id) => row[id])));

export function phrases() {
  const SLOT = { m: "morning", n: "noon", e: "evening", b: "bedtime" };
  const doses = Object.keys(board.en).map((code) => Object.fromEntries([...code.matchAll(/(\d)(\w)/g)].map(([, n, s]) => [SLOT[s], +n])));
  const mixed = [{ evening: 1 }, { morning: 2, evening: 1 }, { morning: 5 }, { morning: 1, noon: 1, evening: 1, bedtime: 1 }];
  const said = PATTERNS.filter((p) => p.type !== "note").map((p) => { const line = parseLine(p.example); return [`\`${p.id}\``, ...ids.map((id) => say(line, id).text)]; });
  const head = parseHead("Going home. Sheet 5W-0108-07 from Marrow Point General, Ward 5 West. Printed January 8, 2027. Good until April 8, 2027.");
  const count = Object.keys(SENTENCES).length;
  return `# The phrase book

This file is made by \`node tests/sheet/phrases.mjs\` from the modules in \`site/sheet/\`. Do not edit it by hand.

A sheet can print ${count} kinds of sentence and nothing else, apart from notes, which are shown as printed. Each has one form in each of the six languages. Numbers, names, places and phone numbers stay as they are printed. Where it helps a family, the same amount follows in brackets in another unit, worked out by code.

**Whose words these are.**

- **The Board's.** The pill directions in the first table are the official translations of the California State Board of Pharmacy (16 CCR 1707.5), read on ${board.read_on} at <${board.url}>. The words are unchanged. The Board breaks them over the lines of a label; on one line they need a space or a comma between the pieces, and one Spanish capital in the middle of a sentence is small. The Board says: "${board.board_note}"
- **Ours.** Everything else: the purposes, the limits, the warnings, the storm lines, the words on the screen, and pill directions for counts and times the Board does not print. **No professional translator has reviewed them yet.** They were drafted by a language model and checked by code for numbers, names and left-over English, not for tone or meaning. They are not for real patients until a qualified person has read them (45 CFR 92.201(c)(3)).

**How numbers are written.** After the list of error-prone dose designations of the Institute for Safe Medication Practices: a comma from 1,000 up, a zero before a decimal point, never a zero after it, a space before the unit, "units" and "mcg" written out, and no shortened medicine names.

## Pill directions: the Board's words

${table(names, doses.map((d) => ids.map((id) => (id === "en" ? upper(sayDoses(d, id).text) : sayDoses(d, id).text))))}

## Pill directions the Board does not print: ours, built from the same pieces

Any count from 1 to 8 at any of the four times of day. Examples:

${table(names, mixed.map((d) => ids.map((id) => (id === "en" ? upper(sayDoses(d, id).text) : sayDoses(d, id).text))))}

## Every sentence, with an example: ours

In the first row the pill direction is the Board's and the rest is ours.

${table(["Pattern", ...names], said)}

## The top of the sheet: ours

${table(names, [ids.map((id) => HEADS["take-home"][id]), ids.map((id) => HEADS.storm[id]), ids.map((id) => sayHead(head, id).meta)])}

## What a medicine is for: ours

${words(PURPOSES)}

## Warning signs: ours

${words(SIGNS)}

## What to do: ours

{to} is the person or place to call, with the small word the language needs.

${words(THENS)}

## Food, and where it is: ours

${words({ ...FOODS, ...FROM })}

## Places: ours

${words({ ...PLACES, ...EXTRAS })}

## Calls and their hours: ours

${words({ ...TOPICS, ...HOURS })}

## Visits we can name: ours

A visit with another name is shown as printed.

${words(VISITS)}

## Words on the screen: ours

${table(["Key", ...names], Object.entries(UI).map(([key, row]) => [`\`${key}\``, ...ids.map((id) => row[id])]))}

${others.length} translations of ${count} sentences and ${Object.keys(UI).length} screen words.
`;
}

/** @param {string} s */
function upper(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(FILE, phrases());
  console.log(`wrote ${FILE}`);
}
