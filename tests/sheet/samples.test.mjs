// The two samples are the contract: text to fields, fields to text, and the network around them, letter for letter.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readSheet, LineError, say, sayHead, parseHead, parseLine } from "../../site/sheet/sheet.js";
import { buildNetwork } from "../../site/sheet/network.js";

const read = (name) => readFileSync(new URL(`../../samples/${name}`, import.meta.url), "utf8");
const samples = ["take_home_sheet", "storm_sheet"].map((name) => ({ name, file: read(`${name}.network.json`), network: JSON.parse(read(`${name}.network.json`)), sheet: JSON.parse(read(`${name}.sheet.json`)) }));

for (const { name, file, network, sheet } of samples) {
  test(`${name}: parsing gives exactly the hand-written form`, () => assert.deepStrictEqual(readSheet(network), sheet));

  test(`${name}: the way back gives the same text`, () => {
    const { head, lines } = network.commondefs.replacement_strings;
    const said = sayHead(sheet, "en");
    assert.equal(`${said.title}. ${said.meta}`, head);
    assert.equal(sheet.lines.map((line) => `${line.n}. ${say(line, "en").text}`).join("\n"), lines);
    assert.ok(sheet.lines.every((line) => say(line, "en").source === "printed"));
  });

  test(`${name}: buildNetwork reproduces the file, byte for byte`, () => {
    const ward = sheet.partner && new URL(sheet.partner).origin;
    for (const lines of [sheet.lines, network.commondefs.replacement_strings.lines.split("\n")]) {
      const built = buildNetwork({ kind: sheet.kind, head: sheet, lines, ward, model: network.llm_config.model_name });
      assert.equal(built.name, name);
      assert.equal(JSON.stringify(built.network, null, 2) + "\n", file);
    }
  });
}

test("a network without the sheet mark is a plain agent", () => {
  assert.equal(readSheet(JSON.parse(read("little_oven_pizza.network.json"))), null);
  assert.equal(readSheet({}), null);
  assert.equal(readSheet(null), null);
});

test("a sheet that does not parse names the line", () => {
  const broken = (change) => { const copy = structuredClone(samples[0].network); change(copy.commondefs.replacement_strings, copy); return copy; };
  const fails = (network, n) => assert.throws(() => readSheet(network), (error) => error instanceof LineError && error.n === n && error.why.length > 10);
  fails(broken((s) => { s.lines = s.lines.replace("take 2 pills", "take two pills"); }), 1);
  fails(broken((s) => { s.lines = s.lines.replace("9. Weight up 3 lb", "9. Weight up 3 stone"); }), 9);
  fails(broken((s) => { s.lines = s.lines.replace("8. Drinks", "9. Drinks"); }), 8);
  fails(broken((s) => { s.lines += "\n"; }), 14);
  fails(broken((s) => { s.head = s.head.replace("January 8", "January 38"); }), 0);
  fails(broken((s, copy) => { copy.metadata.sheet = "storm/1"; }), 0);
  fails(broken((s, copy) => { copy.metadata.sheet = "take-home/2"; }), null);
  fails(broken((s) => { delete s.lines; }), null);
});

test("a sheet without a partner has no ward desk anywhere", () => {
  const { network } = buildNetwork({ kind: "take-home", head: samples[0].sheet, lines: samples[0].sheet.lines, ward: null });
  assert.doesNotMatch(JSON.stringify(network), /ward_desk|sly_data/);
  assert.equal(readSheet(network).partner, null);
});

test("the head refuses dates and titles that are not real", () => {
  const good = samples[0].network.commondefs.replacement_strings.head;
  assert.ok(parseHead(good));
  for (const bad of [good.replace("January 8", "February 30"), good.replace("Going home", "Going out"), good.replace("April 8, 2027", "April 8, 2026"), good + " ", good.replace("January 8", "January 08"), "", null, undefined]) assert.equal(parseHead(bad), null);
});

test("a line is read only in its printed form", () => {
  for (const bad of ["Sodium: no more than 2,00 mg a day.", "Sodium: no more than 2.000 mg a day.", "Sodium: no more than 02000 mg a day.", "Sodium: no more than 2000 mg a day", "sodium: no more than 2000 mg a day.", "Sodium: no more than 20000 mg a day.", "Drinks: no more than 1 liters a day.", "Heart clinic: Monday, January 15, 2027, 10:30 am, Room 210.", "Chest pain or chest pain: call 911.", "Weight up 3.55 lb or more in 1 day: call Ward 5 West.", "Take 1 pill.", "", " "]) assert.equal(parseLine(bad), null, bad);
  assert.equal(parseLine("Note: Bring the blue bag.").type, "note");
  assert.equal(say(parseLine("Note: Bring the blue bag."), "ko"), null);
  assert.equal(parseLine("Weigh yourself every morning.").n, null);
});
