// Builds the primer: the text the coder has read before it sees a sheet.
//   node tools/primer/build.mjs            writes site/ink/primer.js, then the golden values in tests/ink/
// Where every word comes from is in NOTICE.md. What is most like a sheet goes last, because the
// coder trusts what it read most recently.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BRANDS, DAYS, MEDICINES, MONTHS, PLACES } from "./words.mjs";

const LIMIT = 40 * 1024;
const here = (/** @type {string} */ path) => new URL(path, import.meta.url);
const read = (/** @type {string} */ path) => readFileSync(here(path), "utf8");

/** The challenge's template, from its HOCON into the JSON its build tool would make of it. */
function template() {
  let inText = false;
  const kept = read("sources/network.hocon").split("\n").filter((line) => {
    const comment = !inText && line.trim().startsWith("#");
    if (line.split('"""').length === 2) inText = !inText;
    return !comment;
  });
  const json = kept.join("\n").replace(/"""([\s\S]*?)"""/g, (_, text) => JSON.stringify(text));
  return JSON.parse(json);
}

/** A sample with everything a ward or an office writes taken out: only the standing words stay. */
function standing(/** @type {string} */ name) {
  const network = JSON.parse(read(`../../samples/${name}.network.json`));
  network.commondefs.replacement_strings.head = "";
  network.commondefs.replacement_strings.lines = "";
  return network;
}

const example = (/** @type {string} */ name) => JSON.parse(read(`sources/${name}.network.json`));

/** The same value with every string changed. @param {any} value @param {(text: string) => string} change @returns {any} */
function strings(value, change) {
  if (typeof value === "string") return change(value);
  if (Array.isArray(value)) return value.map((item) => strings(item, change));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, strings(item, change)]));
  return value;
}

/** The networks one after another. A long line they share is kept only where it comes last. @param {[name: string, network: object][]} networks */
function onceEach(networks) {
  const seen = new Set();
  return networks.toReversed().map(([name, network]) => {
    const here = new Set();
    const kept = strings(network, (text) => text.split("\n").filter((line) => {
      if (line.length >= 60) here.add(line);
      return !seen.has(line);
    }).join("\n"));
    for (const line of here) seen.add(line);
    return row(name, kept);
  }).toReversed().join("");
}

const row = (/** @type {string} */ name, /** @type {object} */ network) => `${name}\n${JSON.stringify(network)}\n`;

const challenge = () => onceEach([
  ["network", template()],
  ...["marrow_point_harbor_tours", "tidewhistle_guesthouse", "little_oven_pizza"].map((name) => /** @type {[string, object]} */ ([name, example(name)])),
]);
const words = () => [MEDICINES, BRANDS, PLACES, DAYS, MONTHS].map((list) => list.join(" ")).join("\n") + "\n";
const sheets = () => ["storm_sheet", "take_home_sheet"].map((name) => row(name, standing(name))).join("");

/** The primer. The order was chosen among some twenty by the average over public networks and the samples. */
export const primer = () => challenge() + words() + sheets();
/** The same without any of our own words, to measure how much they save: see bench/ink. */
export const coldPrimer = () => challenge() + words();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = primer();
  const bytes = Buffer.byteLength(text);
  if (bytes > LIMIT) throw new Error(`The primer is ${bytes} bytes, the limit is ${LIMIT}.`);
  const sha = createHash("sha256").update(text).digest("hex");
  writeFileSync(here("../../site/ink/primer.js"), `// Made by tools/primer/build.mjs, do not edit. ${bytes} bytes, SHA-256 ${sha}.
// Changing one character changes every code: sheets printed before would no longer open.
// Sources and licences: tools/primer/NOTICE.md.
export const PRIMER = ${JSON.stringify(text)};
`);
  console.log(`primer: ${bytes} bytes, SHA-256 ${sha}`);
  const golden = here("../../tests/ink/golden.mjs");
  if (existsSync(golden)) {
    const made = spawnSync(process.execPath, [fileURLToPath(golden), "--write"], { stdio: "inherit" });
    process.exitCode = made.status ?? 1;
  }
}
