// Only site/ is published, so the pages read copies of the samples and of the measurements. This makes the copies, byte for byte.
//   node tests/screens/press/data.mjs [--check]
// Run it after any benchmark or any change to a sample. logic.test.mjs fails when a copy is old.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = (/** @type {string} */ path) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

/** @returns {[string, string][]} original, copy */
export const PAIRS = () => [
  ["samples/little_oven_pizza.network.json", "site/any/examples/little_oven_pizza.network.json"],
  ["samples/little_oven_pizza.copies.json", "site/any/examples/little_oven_pizza.copies.json"],
  ["samples/take_home_sheet.network.json", "site/any/examples/take_home_sheet.network.json"],
  ["samples/storm_sheet.network.json", "site/any/examples/storm_sheet.network.json"],
  ["bench/ink/results.json", "site/spec/data/ink.json"],
  ["bench/scan/results.json", "site/spec/data/scan.json"],
  ["bench/qa/rounds.json", "site/spec/data/qa.json"], // only what was asked once: a score on practice questions says little
];

const read = (/** @type {string} */ path) => (existsSync(root(path)) ? readFileSync(root(path)) : null);

/** The copies that are not what the original is now. @returns {string[]} */
export function old() {
  return PAIRS().filter(([from, to]) => { const [a, b] = [read(from), read(to)]; return a === null ? b !== null : b === null || !a.equals(b); }).map(([, to]) => to);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stale = old();
  if (process.argv.includes("--check")) {
    if (stale.length) { console.log(`Old: ${stale.join(", ")}`); process.exitCode = 1; }
  } else for (const [from, to] of PAIRS()) {
    const original = read(from);
    if (!stale.includes(to)) continue;
    mkdirSync(dirname(root(to)), { recursive: true });
    if (original) writeFileSync(root(to), original);
    else rmSync(root(to)); // a measurement that is gone is not shown either
    console.log(`${original ? "copied" : "removed"} ${to}`);
  }
}
