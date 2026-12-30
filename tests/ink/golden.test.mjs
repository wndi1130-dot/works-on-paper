// The samples must always press to the same bytes, and the primer must be what its sources make.
import assert from "node:assert/strict";
import { test } from "node:test";
import { coldPrimer, primer } from "../../tools/primer/build.mjs";
import { unpack } from "../../site/ink/ink.js";
import { PRIMER } from "../../site/ink/primer.js";
import { makeGolden } from "./golden.mjs";
import { read, SAMPLES } from "./helpers.mjs";

const golden = JSON.parse(read("tests/ink/golden.json"));
const again = "node tools/primer/build.mjs refreshes both";

test("the samples press to the golden bytes", async () => assert.deepEqual(await makeGolden(), golden, again));

test("the golden bytes open as the samples", async () => {
  for (const [i, { name, text, copies }] of SAMPLES.entries()) {
    const opened = await unpack(Uint8Array.from(Buffer.from(golden.samples[i].bytes, "hex")));
    assert.ok(opened.kind === "network");
    assert.deepEqual([opened.name, opened.networkText, opened.copies], [name, JSON.stringify(JSON.parse(text)), copies]);
  }
});

test("the sizes promised", () => {
  const most = { take_home_sheet: 700, storm_sheet: 620, little_oven_pizza: 1300 - 94 }; // the last one is not sealed here
  for (const { name, sizes, version } of golden.samples) {
    assert.ok(sizes.ink <= most[/** @type {keyof typeof most} */ (name)], `${name}: ${sizes.ink}`);
    assert.ok(version <= 22, `${name}: version ${version}`);
  }
});

test("the primer is built from its sources and is small enough", () => {
  assert.equal(PRIMER, primer(), again);
  assert.ok(Buffer.byteLength(PRIMER) <= 40 * 1024);
});

test("nothing a ward or an office wrote is in the primer", () => {
  const lines = [];
  for (const { text } of SAMPLES) {
    const words = JSON.parse(text).commondefs.replacement_strings;
    if (words.lines) lines.push(...words.lines.split("\n"), ...words.head.split(". "));
  }
  assert.ok(lines.length >= 25 + 8);
  const lower = PRIMER.toLowerCase();
  for (const line of lines) {
    const bare = line.replace(/^\d+\. /, "").replace(/\.$/, "").toLowerCase();
    // "Going home" and the like are short enough to be ordinary words; every line proper is longer.
    if (bare.length > 12) assert.ok(!lower.includes(bare), `in the primer: ${bare}`);
    // Neither are its numbers with what they count, its dates or its phone numbers.
    for (const fact of bare.match(/(?:\d[\d,:-]*)(?: (?:mg|lb|am|pm|liters?|hours?|days?|feet|f|minutes?))\b|\d{3}-\d{4}|(?:january|april|december) \d+|room \d+|[\w-]*\d-\d[\w-]*/g) ?? [])
      assert.ok(!lower.includes(fact), `in the primer: ${fact}`);
  }
  for (const name of ["Marrow Point General", "Marrow Point Emergency Office", "Marrow Point High School", "Ward 5 West", "Harbor Road", "Harbor Electric", "City Help Line", "Heart clinic"]) assert.ok(!lower.includes(name.toLowerCase()), `in the primer: ${name}`);
});

test("the cold primer has none of our own words", () => {
  for (const word of ["dose_clock", "limit_watch", "outage_watch", "How to answer", "take-home/1", "storm/1"]) {
    assert.ok(PRIMER.includes(word));
    assert.ok(!coldPrimer().includes(word), word);
  }
});
