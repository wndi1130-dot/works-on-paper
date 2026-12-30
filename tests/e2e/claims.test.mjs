// Every number in README.md that says how large, how many or how often is held against what was measured or can be counted here.
// When something was measured again, the README has to be written again.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { brotliCompressSync, constants } from "node:zlib";
import * as places from "../../site/config.js";
import { press } from "../../site/ink/ink.js";
import { makeKey, sealer } from "../../site/ink/seal.js";
import { readSheet } from "../../site/sheet/sheet.js";

const read = (/** @type {string} */ path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const json = (/** @type {string} */ path) => JSON.parse(read(path));
const README = read("README.md"), WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
const written = (/** @type {number} */ n) => n.toLocaleString("en-US");
/** @param {string[]} sentences */
const says = (...sentences) => { for (const sentence of sentences) assert.ok(README.includes(sentence), `README.md should say: ${sentence}`); };

test("the sheet: what is in its square, and how small it is", async () => {
  const network = json("samples/take_home_sheet.network.json"), { lines } = readSheet(network);
  assert.ok(JSON.stringify(network).includes(places.WARD), "pressed for the published addresses");
  const { sizes } = await press(network, { name: "take_home_sheet", seal: await sealer((await makeKey()).seed), home: places.HOME, draw: false });
  const rows = `take_home_sheet\n${JSON.stringify(network)}`, brotli = brotliCompressSync(rows, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT } }).length;
  assert.equal(sizes.rows, Buffer.byteLength(rows));
  says(`holds ${WORDS[lines.length]} plain sentences`, `${sizes.ink} bytes for ${WORDS[network.tools.filter((/** @type {any} */ a) => a.instructions).length]} agents with their instructions, the ${WORDS[lines.length]} sentences`,
    `turns ${written(sizes.rows)} bytes into ${sizes.stream}.`, `key and signature add ${sizes.seal} bytes and the frame adds ${sizes.ink - sizes.stream - sizes.seal}.`, `needs ${written(brotli)} before the signature`);
});

test("the public networks and the pictures", () => {
  const { networks } = json("bench/ink/results.json"), [slanted] = json("bench/scan/results.json").reading;
  assert.equal(networks.failures, 0);
  says(`all ${networks.count} public networks`, `${networks.fitOneCode} of them fit in one square`, `${networks.count} of ${networks.count}`);
  assert.equal(slanted.name, "version 20, tilt 45, blur 1 px, noise 8");
  says(`${slanted.read} of ${slanted.of}. One pass of an ordinary reader: ${slanted.plain}`);
});

test("what the tests try is as much as the README says", () => {
  const times = Number(/const TIMES = (\d+)/.exec(read("tests/ink/damage.test.mjs"))?.[1]), samples = (read("tests/ink/helpers.mjs").match(/^\s*\{ name: "/gm) ?? []).length;
  says(`0 of ${written(times * samples)}`);
  says(`runs the reader against ${/test\("(\d+) hostile models/.exec(read("tests/reader/screen.test.mjs"))?.[1]} hostile models`);
});

test("every file and folder the README names is there, and so is every picture", () => {
  const paths = [...README.matchAll(/`((?:site|ward|tests|bench|tools|api|docs)\/[\w./-]*)`/g), ...README.matchAll(/\]\((?!https?:)([^)#]+)\)/g)].map((m) => m[1]);
  assert.ok(paths.length > 15);
  assert.deepEqual(paths.filter((path) => !existsSync(new URL(`../../${path}`, import.meta.url))), []);
});
