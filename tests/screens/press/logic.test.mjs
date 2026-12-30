// The parts of the press, the card page and the manual that need no browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { asksOf, firstTicks, fits, printed } from "../../../site/any/asks.js";
import { cut, known, nearest } from "../../../site/any/report.js";
import { ReadError, readAddress, readNetwork, readPasted, splitAddress, troubles } from "../../../site/any/read.js";
import { cardOf } from "../../../site/paper/card.js";
import { registerActions } from "../../../site/press/actions.js";
import { pressFirst, stepOf } from "../../../site/press/clerk.js";
import { add, BOOK, canMove, edit, headTrouble, look, move, newDraft, notYet, propose, ready, remove, setHead, setSheet, tick } from "../../../site/press/draft.js";
import { findGaps } from "../../../site/press/gaps.js";
import { pieces } from "../../../site/press/note-view.js";
import { NOTES } from "../../../site/press/notes.js";
import { desk, Table } from "../../../site/press/table.js";
import { doubtWords } from "../../../site/press/row-view.js";
import { findWords } from "../../../site/press/words.js";
import { parseLine } from "../../../site/sheet/lines.js";
import { build, theirs } from "./build.mjs";
import { old } from "./data.mjs";

const read = (/** @type {string} */ path) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");
const [heart, lungs] = NOTES;
const full = (/** @type {typeof heart} */ note) => propose(newDraft(note.head, note.text), note.byHand, "hand").draft;
const ticked = (/** @type {any} */ draft) => draft.rows.reduce((/** @type {any} */ d, /** @type {any} */ r) => tick(d, r.key, true), draft);

// ---- the draft ----

test("the lines written by hand parse and stand on words of their note", () => {
  for (const note of NOTES) {
    assert.equal(headTrouble(note.head), null);
    for (const { text, from } of note.byHand) {
      const line = parseLine(text);
      assert.ok(line, text);
      assert.equal(line.text, text, "the page shows the line as it is printed");
      assert.ok(findWords(note.text, from), `${from} is not in the note`);
    }
  }
});

test("nothing is ticked for a person, and an unticked or changed line keeps the sheet from being ready", () => {
  let draft = full(heart);
  assert.ok(draft.rows.every((r) => !r.ticked));
  assert.deepEqual([ready(draft).ok, ready(draft).why], [false, "unticked"]);
  draft = ticked(draft);
  assert.equal(ready(draft).ok, true);
  const seven = draft.rows[6];
  draft = edit(draft, seven.key, "Sodium: no more than 1500 mg a day.");
  assert.equal(draft.rows[6].text, "Sodium: no more than 1,500 mg a day.", "spelled the way the book spells it");
  assert.equal(draft.rows[6].ticked, false);
  assert.equal(ready(draft).ok, false);
});

test("a line that does not parse cannot be ticked and is not on the sheet", () => {
  const { draft, key } = add(newDraft(heart.head, heart.text), { text: "Salt: keep it low." });
  assert.equal(tick(draft, key, true), draft);
  assert.equal(ready(draft).why, "broken");
  assert.equal(setSheet(draft).network, null);
});

test("an unfinished medicine is shown the sentence for a medicine, other free words are not", () => {
  assert.match(look("Amoxicillin-clavulanate 875 mg twice a day").near?.example ?? "", /^Furosemide 40 mg, for extra water: take/);
  assert.equal(look("Come back Friday").near?.example, "");
});

test("lines print in the order of their groups and move only inside one", () => {
  let draft = newDraft(heart.head, heart.text);
  for (const text of ["Chest pain or fainting: call 911.", "Do not smoke.", "Weigh yourself every morning."]) draft = add(draft, { text }).draft;
  assert.deepEqual(draft.rows.map((r) => r.text), ["Do not smoke.", "Weigh yourself every morning.", "Chest pain or fainting: call 911."]);
  const [smoke, weigh, chest] = draft.rows.map((r) => r.key);
  assert.equal(canMove(draft, weigh, 1), false);
  assert.equal(move(draft, chest, -1), draft);
  assert.deepEqual(move(draft, smoke, 1).rows.map((r) => r.key), [weigh, smoke, chest]);
  assert.equal(remove(draft, weigh).rows.length, 2);
});

test("a head that would not print is named before anybody presses", () => {
  const draft = ticked(full(heart));
  assert.match(String(headTrouble(setHead(draft, { until: "2026-01-01" }).head)), /out of date/);
  assert.equal(ready(setHead(draft, { from: "" })).why, "head");
});

// ---- what the clerk may do ----

test("the clerk adds lines the sheet can print, and touches nothing a person has touched", () => {
  const bad = { text: "Salt: keep it under 2 g.", from: "2 g Na" };
  let { draft, result } = propose(newDraft(heart.head, heart.text), [heart.byHand[0], bad]);
  assert.ok(result.ok);
  assert.equal(result.not_a_line.length, 1);
  assert.ok(result.not_a_line[0].why);
  const good = { text: "Sodium: no more than 2 g a day.", from: "2 g Na" };
  ({ draft } = propose(draft, [good]));
  assert.deepEqual(draft.rows.map((r) => r.text), [heart.byHand[0].text, "Sodium: no more than 2 g a day."], "the broken line was never there");
  draft = tick(draft, draft.rows[0].key, true);
  const again = propose(draft, [{ ...heart.byHand[0] }, { text: "Note: Give the blue pills to your neighbor.", from: "" }]);
  assert.ok(again.draft.rows[0].ticked, "a tick stays");
  assert.equal(again.draft.rows.length, 2, "no free words from the clerk");
});

test("more lines than a page holds are refused as a whole", () => {
  const many = Array.from({ length: 25 }, (_, i) => ({ text: `Walk for ${i + 5} minutes, 3 times a day.`, from: "" }));
  const before = newDraft(heart.head, heart.text);
  const { draft, result } = propose(before, many, "hand");
  assert.equal(result.ok, false);
  assert.equal(draft, before);
});

test("put_lines writes to the draft and nothing else; press_sheet is irreversible and refuses what is not ready", async () => {
  /** @type {Map<string, any>} */
  const actions = new Map();
  registerActions({ register: (/** @type {any} */ a) => actions.set(a.name, a) });
  assert.deepEqual([...actions].map(([name, a]) => [name, a.effect]), [["put_lines", "write"], ["press_sheet", "irreversible"]]);
  desk.table = null;
  assert.equal(actions.get("put_lines").execute({ lines: [heart.byHand[0]] }).ok, false, "on any other page it does nothing");

  const table = (desk.table = new Table());
  desk.agreed = 0;
  table.change(newDraft(heart.head, heart.text));
  const { note, head } = table.draft;
  const result = actions.get("put_lines").execute({ lines: heart.byHand });
  assert.equal(result.put.length, heart.byHand.length);
  assert.deepEqual([table.draft.note, table.draft.head, table.pressed, table.pressing, desk.agreed], [note, head, null, false, 0]);
  assert.ok(table.draft.rows.every((r) => !r.ticked));

  const refused = await actions.get("press_sheet").execute({});
  assert.deepEqual([refused.ok, table.pressed], [false, null]);
  assert.match(refused.reason, /tick/);
  table.change(ticked(table.draft));
  const stale = await actions.get("press_sheet").execute({});
  assert.deepEqual([stale.ok, table.pressed], [false, null], "a yes to another version of the draft does not count");
  desk.table = null;
});

test("the press stands first for its own page and the rest of the manifest stays as it is", () => {
  const manifest = { brand: "B", networks: [{ name: "a" }, { name: "paper_press" }, { name: "c" }] };
  assert.deepEqual(pressFirst(manifest), { brand: "B", networks: [{ name: "paper_press" }, { name: "a" }, { name: "c" }] });
  assert.deepEqual(manifest.networks.map((n) => n.name), ["a", "paper_press", "c"]);
  assert.throws(() => pressFirst({ networks: [{ name: "a" }] }));
});

// ---- the note and its gaps ----

test("a person may keep a line that the note does not bear out, and is told why", () => {
  const say = (/** @type {string} */ note, /** @type {string} */ text, from = note) => { const draft = newDraft(heart.head, note), { rows } = add(draft, { text, from }).draft; return doubtWords(parseLine(text), rows[0], draft); };
  const line = "Furosemide 40 mg, for extra water: take 1 pill in the morning.";
  assert.equal(say("furosemide 40 mg tab, 80 mg PO qAM", line), "Check this line. This comes to 40 mg at a time. The note says 80 mg.");
  assert.equal(say("furosemide 40 mg tab PO qAM", line), null);
  assert.equal(say("furosemide 40 mg tab PO daily", line), "The note says once a day. It does not say at what time.");
  assert.equal(say(lungs.text, "Metformin 500 mg, for blood sugar: take 1 pill in the morning and 1 pill at bedtime.", "metformin 500 (1000?) mg PO BID"), "Check this line. The note has a question mark there, so whoever wrote it was not sure.");
  assert.equal(say(heart.text, "Furosemide 40 mg, for extra water: take 1 pill in the morning.", ""), null, "a line that stands on no words is the person's own");
  assert.equal(findWords("up 15 lb", "5 lb"), null);
});

test("the note marks used words and the words of the line in hand", () => {
  assert.deepEqual(pieces("ab cd ef", ["ab", "ef"], "cd"), [{ text: "ab", mark: "used" }, { text: " ", mark: null }, { text: "cd", mark: "now" }, { text: " ", mark: null }, { text: "ef", mark: "used" }]);
});

test("code finds what a family would miss in the note with holes, and nothing in the whole one", () => {
  const gapsOf = (/** @type {any} */ note) => { const d = full(note); return findGaps(setSheet(d).sheet, d, notYet(d)); };
  assert.deepEqual(gapsOf(heart), []);
  const found = gapsOf(lungs);
  assert.deepEqual(found.map((g) => g.from), ["metformin 500 (1000?) mg PO BID", "F/U  CXR in 4-6 wk, PCP to arrange", "", ""]);
  assert.match(found[2].say, /no line has that number/);
  assert.match(found[3].say, /no return visit/);
});

test("a question mark is answered by a line on those very words, or by a person's own line about that medicine", () => {
  const note = "amoxicillin 500 mg PO TID, w/ food\nmetformin 500 (1000?) mg PO BID, w/ food", food = { text: "Take your pills with food.", from: "w/ food" }, asks = (/** @type {any} */ draft) => findGaps(null, draft, notYet(draft)).filter((g) => /question mark/.test(g.say)).length;
  const { draft } = propose(newDraft(heart.head, note), [food]);
  assert.deepEqual([draft.rows.length, asks(draft)], [1, 1], "food says nothing about the dose");
  const text = "Metformin 500 mg, for blood sugar: take 1 pill in the morning and 1 pill at bedtime.";
  assert.equal(asks(add(draft, { text, from: "" }).draft), 0);
  assert.equal(asks(add(draft, { text: "Take your pills with food.", from: "metformin 500 (1000?) mg PO BID" }).draft), 0);
});

// ---- the network ----

test("the clerk's book is the book of the site, sentence for sentence, with blanks for what a note fills in", () => {
  const { book } = JSON.parse(read("site/paper_press.network.json")).commondefs.replacement_strings;
  const rows = book.split("\n").filter((/** @type {string} */ r) => r.startsWith("- ")).map((/** @type {string} */ r) => r.slice(2));
  const fits = rows.map((/** @type {string} */ row) => new RegExp(`^${row.split(/<[^>]+>/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\bpills?\b/g, "pills?").replace(/\btake <?/g, "take ")).join(".+")}$`));
  const examples = BOOK.filter((p) => p.type !== "note").map((p) => p.example);
  for (const [i, row] of rows.entries()) assert.equal(examples.filter((text) => fits[i].test(text)).length, 1, row);
  for (const text of examples) assert.equal(fits.filter((/** @type {RegExp} */ re) => re.test(text)).length, 1, text);
  // Blanks and not examples: a small model wrote the example's ward and phone number into other notes.
  assert.doesNotMatch(book, /Ward \d|555-|Furosemide|\bRoom \d/);
});

test("the receipt counts from the question, in words", () => {
  const agents = new Map(), at = 1_798_030_019_300;
  assert.deepEqual(stepOf({ kind: "agent", phase: "start", id: 1, agent: "press_clerk", isTopFrontMan: true, wall: at + 200 }, agents, at), { at: 200, depth: 0, who: "press_clerk", did: "heard" });
  assert.deepEqual(stepOf({ kind: "tool", phase: "end", parent: 1, tool: "website_put_lines", toolKind: "website", wall: at + 1500 }, agents, at), { at: 1500, depth: 0, who: "press_clerk", did: "ran", what: "put lines on the table" });
  assert.deepEqual(stepOf({ kind: "tool", phase: "start", parent: 1, tool: "family_at_home", toolKind: "agent", wall: at + 1600 }, agents, at), { at: 1600, depth: 0, who: "press_clerk", did: "asked", what: "asked family_at_home" });
});

test("the published network is what the challenge's builder makes of its source, and passes its check", { skip: theirs ? false : "AGENTIC_WEB is not set" }, () => {
  const { code, said, text } = build();
  assert.equal(code, 0, said);
  assert.equal(read("site/paper_press.network.json").replace(/\r\n/g, "\n"), text);
});

// ---- any agent ----

test("an address is a site and the exact name of one network", () => {
  assert.deepEqual(splitAddress("https://their.site/their_network"), { base: "https://their.site", name: "their_network" });
  assert.deepEqual(splitAddress(" their.site/shop/net "), { base: "https://their.site/shop", name: "net" });
  assert.deepEqual(splitAddress("localhost:8080/"), { base: "http://localhost:8080", name: "" });
  assert.deepEqual(splitAddress("https://their.site/a/agent-manifest.json"), { base: "https://their.site/a", name: "" });
  assert.deepEqual(splitAddress("https://their.site/x.network.json?y#z"), { base: "https://their.site", name: "x" });
  for (const bad of ["", "javascript:alert(1)", "ftp://x.y/z", "https://me:pw@x.y/z", "https://x.y/%E0%A4%A", `https://x.y/${"/".repeat(300_000)}b/c`]) assert.throws(() => splitAddress(bad), ReadError, bad.slice(0, 60));
});

/** @param {Record<string, string | number>} files */
const web = (files) => {
  /** @type {any[]} */
  const asked = [];
  const get = /** @type {typeof fetch} */ (async (address, init) => {
    asked.push([String(address), init]);
    const found = files[String(address)];
    if (found === undefined) throw new TypeError("Failed to fetch");
    return typeof found === "number" ? new Response("", { status: found }) : new Response(found);
  });
  return { get, asked };
};
const NET = JSON.stringify({ tools: [{ name: "guide", instructions: "Help." }] });

test("a network is read by its exact name, without cookies", async () => {
  const { get, asked } = web({ "https://t.x/agent-manifest.json": JSON.stringify({ networks: [{ name: "one", hocon: "./n/one.json" }, { name: "two", hocon: "/n/two.json" }] }), "https://t.x/n/two.json": NET });
  assert.deepEqual(await readAddress("t.x/two", { get }), { name: "two", text: NET, site: "https://t.x/two" });
  assert.ok(asked.every(([, init]) => init.credentials === "omit" && init.referrerPolicy === "no-referrer"));
  await assert.rejects(readAddress("t.x/Two", { get }), (/** @type {ReadError} */ e) => e.code === "choose" && e.names.join() === "one,two");
  await assert.rejects(readAddress("t.x/", { get }), { code: "choose" });
  // A name that looks like a file or a folder of the site is taken as it is when somebody picks it from the list.
  const odd = web({ "https://t.x/a/agent-manifest.json": JSON.stringify({ networks: ["index.html", "x.network.json", "..", "z"].map((name) => ({ name, hocon: "/n.json" })) }), "https://t.x/a/n.json": NET });
  for (const name of ["index.html", "x.network.json"]) assert.deepEqual([(await readNetwork({ base: "https://t.x/a", name }, odd)).name, troubles({ name, text: NET, site: "" })], [name, []]);
  assert.equal(troubles({ name: "..", text: NET, site: "" }).length, 1);
  assert.ok(odd.asked.every(([address]) => address.startsWith("https://t.x/a/")));
});

test("what goes wrong with a site is said kindly, each in its own way", async () => {
  await assert.rejects(readAddress("t.x/a", web({})), (/** @type {ReadError} */ e) => e.code === "unreachable" && e.see === "https://t.x/agent-manifest.json");
  await assert.rejects(readAddress("t.x/a", web({ "https://t.x/agent-manifest.json": 404 })), { code: "no-manifest" });
  await assert.rejects(readAddress("t.x/a", web({ "https://t.x/agent-manifest.json": "<!doctype html>" })), { code: "no-manifest" });
  await assert.rejects(readAddress("t.x/a", web({ "https://t.x/agent-manifest.json": JSON.stringify({ networks: [{ name: "a", hocon: "a.json" }] }), "https://t.x/a.json": "hello" })), { code: "not-network" });
  // A manifest may name a file on another site, as the runtime allows. When that one cannot be read, it is that one that is named.
  await assert.rejects(readAddress("t.x/a", web({ "https://t.x/agent-manifest.json": JSON.stringify({ networks: [{ name: "a", hocon: "https://files.y/a.json" }] }), "https://files.y/a.json": 404 })), (/** @type {ReadError} */ e) => /^files\.y answered 404 for \/a\.json/.test(e.message) && e.see === "https://files.y/a.json");
});

test("pasted text is a network, or the page says what it is instead", () => {
  assert.deepEqual(readPasted(NET), { name: "guide", text: NET, site: "" });
  assert.equal(readPasted(NET, " caf\u00e9 bot ").name, "cafe_bot");
  assert.equal(JSON.parse(readPasted('{ tools = [ { name = "guide", instructions = "Help." } ] }').text).tools[0].name, "guide");
  assert.throws(() => readPasted('{"networks":[{"name":"a","hocon":"./a.json"}]}'), { code: "manifest" });
  for (const [bad, code] of [["", "empty"], ["hello", "not-network"], ["[1]", "not-network"]]) assert.throws(() => readPasted(bad), { code });
  assert.equal(readPasted(NET, `a${"_".repeat(500_000)}b`).name, "a", "and nobody has to wait for a name that is far too long");
  assert.deepEqual(troubles(readPasted(NET)), []);
  assert.ok(troubles(readPasted('{"tools":[{"name":"a","instructions":"x","tools":["b"]}]}')).length, "the runtime's own validator is asked");
});

test("text for the card is cut between sentences or words", () => {
  assert.equal(cut("Short.", 20), "Short.");
  assert.equal(cut("One sentence here. Another one that is long.", 30), "One sentence here.");
  assert.equal(cut("word ".repeat(20).trim(), 22), "word word word word\u2026");
  assert.equal(cut("\uAC00\uB098 \uB2E4\uB77C \uB9C8\uBC14 \uC0AC\uC544", 12), "\uAC00\uB098 \uB2E4\uB77C\u2026", "wide letters take twice the room");
  assert.equal(cut("\u{1F355}".repeat(30), 10), `${"\u{1F355}".repeat(9)}\u2026`, "a sign of two halves is not cut in the middle");
  const began = performance.now();
  assert.equal(cut(`Hello. ${"a".repeat(2_000_000)}`, 150), `Hello. ${"a".repeat(142)}\u2026`);
  assert.ok(performance.now() - began < 300, "a text that goes on for ever is not read to its end");
});

test("a card is made of whatever a network says about itself, and nothing in it can take long", () => {
  const of = (/** @type {any} */ metadata) => { const { asks, description } = cardOf("x", { metadata, tools: [] }); return [asks, description]; };
  assert.deepEqual(of({ sample_queries: "What are your hours?", description: { en: "Pizza" } }), [[], ""]);
  assert.deepEqual(of({ sample_queries: ["", "  ", 5, "\u9EDE\u9910", "\u67E5\u8A62", "\u53D6\u6D88", "\u4F60\u5011\u5E7E\u9EDE\u95DC\u9580\uFF1F"], description: 7 }), [["\u4F60\u5011\u5E7E\u9EDE\u95DC\u9580\uFF1F", "\u9EDE\u9910", "\u67E5\u8A62"], ""]);
  const refs = Array.from({ length: 20 }, (_, i) => `https://p.example/partner${i}`), net = (/** @type {string} */ instructions, more = {}) => ({ tools: [{ name: "g", instructions, tools: refs }], ...more });
  for (const network of [net("{a}".repeat(10_000), { commondefs: { replacement_strings: { a: "x. ".repeat(10_000) } } }), net(`${"(".repeat(60_000)} ask partner1`), net("ask partner1", { link_labels: { [refs[1]]: " ".repeat(64_000) } })]) {
    const began = performance.now();
    assert.equal(asksOf(network, ["Is it open?"]).length, 1);
    assert.ok(performance.now() - began < 1500, "it took too long");
  }
});

test("the questions on a card: three at most, as many as have room, and none that needs another site to begin with", () => {
  const plain = { tools: [{ name: "guide", instructions: "Help." }] };
  const start = (/** @type {string[]} */ asks, network = /** @type {any} */ (plain), home = /** @type {string[]} */ ([])) => { const list = asksOf(network, asks, home); return printed(list, firstTicks(list)); };
  assert.deepEqual(start(["Order one.", "Is it open?", "Buy.", "Why?"]), ["Order one.", "Is it open?", "Why?"], "questions first, printed in the order of the network");
  const long = `Check ${"x".repeat(44)} and tell me more`;
  assert.deepEqual(start([long, long, long]), [long, long], "a third question that has no room stays off the card");
  assert.equal(fits(["Why?", "Who?", "When?", "Where?"]), false);
  assert.equal(fits([`${long} ${long} ${long}`]), true, "one always has room");

  const partner = "https://stay.example/guesthouse";
  const inn = (/** @type {string} */ instructions) => ({ link_labels: { [partner]: "Tidewhistle Guesthouse (rooms)" }, tools: [{ name: "guide", instructions, tools: [partner] }] });
  const asks = ["Is there a room for tonight?", "When do you open?", "What does guesthouse say about dogs?"];
  for (const said of ["For rooms or beds, ask guesthouse what is free.", "Ask guesthouse for rooms and beds."]) {
    assert.deepEqual(asksOf(inn(said), asks).map(({ needs }) => needs), ["Tidewhistle Guesthouse", "", "Tidewhistle Guesthouse"], said);
    assert.deepEqual(start(asks, inn(said)), ["When do you open?"]);
  }
  assert.deepEqual(asksOf({ ...inn("For rooms, ask guesthouse."), metadata: { description: "Rooms above the bakery." } }, asks).map(({ needs }) => needs), ["", "", "Tidewhistle Guesthouse"], "its own subject is its own to answer");
  assert.deepEqual(asksOf(plain, ["Add two pizzas to my cart", "What is on the pizza?"], ["add_to_cart"]).map(({ needs }) => needs), ["its home site", ""], "an action that does not travel");

  const pizza = JSON.parse(read("samples/little_oven_pizza.network.json"));
  const list = asksOf(pizza, pizza.metadata.sample_queries);
  const of = (/** @type {RegExp} */ words) => list.findIndex(({ text }) => words.test(text));
  assert.match(list[of(/stay nearby/)].needs, /Guesthouse/);
  assert.match(list[of(/boat trip/)].needs, /Harbor/);
  assert.deepEqual([firstTicks(list)[of(/stay nearby/)], firstTicks(list)[of(/boat trip/)]], [false, false]);
  assert.ok(firstTicks(list).includes(true));
});

test("how close a phone must be comes from the scan test, and is unknown without it", () => {
  const scan = JSON.parse(read("bench/scan/results.json"));
  const [small, large] = [nearest(scan, 85), nearest(scan, 177)];
  assert.ok(small && large && small > large && large > 1 && small < 24, `${small} ${large}`);
  assert.equal(nearest(null, 85), null);
  assert.equal(nearest({ level_choice: { ...scan.level_choice, table: [] } }, 85), null);
});

test("words the reader already carries are counted", () => {
  const primer = "the quick brown fox jumps over the lazy dog and runs away from it";
  assert.equal(known(primer, primer), primer.length);
  assert.equal(known("nothing of this stands in the other text at all, not one run", primer), 0);
  assert.equal(known(`new words first, then ${primer.slice(0, 40)}`, primer), 40);
});

test("the button for other sites is one small file with nothing to load", () => {
  const code = read("site/any/print-agent.js");
  assert.ok(Buffer.byteLength(code) < 3072, `${Buffer.byteLength(code)} bytes`);
  assert.ok(!/\bimport\b|\bfetch\b|localStorage|innerHTML/.test(code));
});

test("the copies the pages read are the samples and the measurements as they are now", () => {
  assert.deepEqual(old(), [], "run node tests/screens/press/data.mjs");
});
