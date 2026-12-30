// What the door works out by itself: places, words, numbers and the trials of the lower door. No browser needed.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { press, unpack } from "../../../site/ink/ink.js";
import { makeKey, sealer } from "../../../site/ink/seal.js";
import { CODE, NAME_FOLD, PAGE } from "../../../site/paper/geometry.js";
import { GRID } from "../../../site/paper/layout.js";
import { readSheet } from "../../../site/sheet/sheet.js";
import { CANNOT, PUBLIC, SOURCES } from "../../../site/door/facts.js";
import { between } from "../../../site/door/lens.js";
import { clamp, has, holds, meet, nearestLine, overCode, overLine, overLines, riseTo, roomBeside, sideOf, sideUnder } from "../../../site/door/place.js";
import { compare, rewrite, stillSigned, tell, told, unplugged } from "../../../site/door/trials.js";
import { DOOR, ON_GLASS, onPhone, QUESTIONS } from "../../../site/door/words.js";
import { listed, named, needed } from "./modules.mjs";
import { madeFrom, propsCss, written } from "./props-css.mjs";

const root = new URL("../../../", import.meta.url);
const read = (/** @type {string} */ path) => readFileSync(new URL(path, root), "utf8");
const network = JSON.parse(read("samples/take_home_sheet.network.json"));
const networkText = JSON.stringify(network), LINE = "9. Weight up 3 lb or more in 1 day: call Ward 5 West.";
const GAIN = { said: "He gained 1.5 kg since yesterday", amount: 1.5, unit: "kg", over: "since yesterday" };

// The door at 1440 x 900: the paper, the phone and the room, as door.css makes them.
const unit = 80.98, paper = { x: 44.6, y: 26, unit }, room = { w: 1440, h: 900 }, p = (3.7 * unit) / 2.95;
const slab = { w: 2.95 * p, h: 6 * p, glass: { x: 0.145 * p, y: 0.12 * p, w: 2.66 * p, h: 5.76 * p } };
const page = (/** @type {{ x: number, y: number, w: number, h: number }} */ b) => ({ x: paper.x + b.x * unit, y: paper.y + b.y * unit, w: b.w * unit, h: b.h * unit });
const windowAt = (/** @type {{ x: number, y: number }} */ at) => ({ x: at.x + slab.glass.x, y: at.y + slab.glass.y, w: slab.glass.w, h: slab.glass.h });

test("the phone over the square has all of it in the glass, and stays in the picture", () => {
  const at = overCode({ x: CODE.x, y: CODE.y, w: CODE.size, h: CODE.size }, slab, paper, room);
  assert.ok(holds(windowAt(at), page({ x: CODE.x, y: CODE.y, w: CODE.size, h: CODE.size })));
  assert.ok(at.x >= 0 && at.y >= 0 && at.x + slab.w <= room.w && at.y + slab.h <= room.h);
});

test("the first look through the glass ends with the emergency line and leaves the square alone", () => {
  const at = overLines(slab, paper, room, 34), glass = windowAt(at);
  assert.ok(glass.y + glass.h < page({ x: 0, y: CODE.y + 0.35, w: 1, h: 1 }).y);
  assert.ok(glass.x > page({ x: 4, y: 0, w: 1, h: 1 }).x, "the printed words on the left stay in sight");
});

test("a line keeps to its half of the page, and part of it stays in sight beside the glass", () => {
  const { second } = GRID;
  assert.equal(sideOf({ x: 0.7, w: 7.1 }), "both");
  assert.equal(sideOf({ x: 0.7, w: 3.3 }), "left");
  assert.equal(sideOf({ x: second, w: 3.4 }), "right");
  const line = { x: second, y: 5.8, w: 3.4, h: 0.44 }, glass = windowAt(overLine(line, slab, paper, room)), whole = page(line);
  assert.ok(whole.x + whole.w - (glass.x + glass.w) > unit, "an inch or more of the printed line");
  assert.equal(sideUnder(overLine(line, slab, paper, room).x, slab, paper), sideUnder(overLine(line, slab, paper, room).x, slab, paper));
});

test("an answer rises where there is more room, and never over the line it speaks about", () => {
  for (const y of [2.6, 4.2, 5.8, 8.1]) {
    const line = { x: 0.7, y, w: 7.1, h: 0.44 }, at = overLine(line, slab, paper, room), free = roomBeside(line, at, slab, paper, 34);
    const glass = windowAt(at), whole = page(line);
    const panel = free.from === "bottom" ? { x: glass.x, y: glass.y + glass.h - 34 - free.height, w: glass.w, h: free.height } : { x: glass.x, y: glass.y, w: glass.w, h: free.height };
    assert.ok(!meet(panel, whole), `line at ${y} in`);
  }
});

test("an answer never ends in the middle of a row, with little room and with plenty", () => {
  // From the edge the answer stands on: rows of 40 with 20 between them, in a glass of 460.
  const rows = /** @type {[number, number][]} */ ([[20, 60], [80, 120], [140, 180], [200, 240], [260, 300], [320, 360], [380, 420]]);
  assert.equal(riseTo(400, 250, rows, 460), 250, "it ends between two rows");
  assert.equal(riseTo(400, 280, rows, 460), 300, "over all of the row it would have cut");
  assert.equal(riseTo(340, 330, rows, 460), 330, "the whole answer comes before a whole row");
  assert.equal(riseTo(215, 200, rows, 460), 200);
  assert.equal(riseTo(215, 310, rows, 460), 310, "too little room: over the line");
  assert.equal(riseTo(310, 350, rows, 460), 360, "and up to the end of a row");
  assert.equal(riseTo(215, 900, rows, 460), 420);
});

test("boxes, points and the nearest line", () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.ok(has({ x: 0, y: 0, w: 2, h: 2 }, { x: 1, y: 2 }));
  assert.equal(nearestLine(new Map([[1, { x: 0, y: 1, w: 1, h: 0.2 }], [2, { x: 0, y: 2, w: 1, h: 0.2 }]]), 1.9), 2);
  assert.equal(nearestLine(new Map(), 1), 0);
});

test("the places of the pictures are the ones in props.json", () => assert.equal(written(), propsCss(madeFrom()), "run: node tests/screens/door/props-css.mjs --write"));

test("the fold of the corner is where the paper has it", () => assert.equal(Number(/--fold: ([\d.]+)/.exec(read("site/door/door.css"))?.[1]), NAME_FOLD));

test("the page's numbers are the measured ones", () => {
  const { networks } = JSON.parse(read("bench/ink/results.json"));
  assert.deepEqual(PUBLIC, { tried: networks.count, back: networks.count - networks.failures, oneSquare: networks.fitOneCode });
});

test("the page's marks, files and policy", () => {
  const html = read("site/index.html");
  for (const mark of ["input", "send"]) assert.equal(html.split(`data-agent-check="${mark}"`).length, 2, mark);
  assert.doesNotMatch(html, /\sstyle="|<script(?![^>]*\ssrc=)|\son\w+="/, "the policy allows no inline style, script or handler");
  for (const [, path] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) if (!path.startsWith("samples/")) assert.ok(existsSync(fileURLToPath(new URL(`site/${path}`, root))), path);
  for (const file of ["door", "lens", "lower", "papers", "glass", "app"]) assert.doesNotMatch(read(`site/door/${file}.js`), /innerHTML|insertAdjacentHTML|style: "/, file);
});

test("the page asks at once for every module the first screen stands on, and for no other", () => {
  assert.deepEqual(named('import { a } from "./a.js";\nexport {\n  b,\n} from "../b.js";\nimport "./c.js";\nconst d = import("./d.js");\n'), ["./a.js", "../b.js", "./c.js"]);
  assert.deepEqual(listed(read("site/index.html")).sort(), needed("door/app.js").sort(), "run: node tests/screens/door/modules.mjs --write");
});

test("the search for the size of a line finds the largest that holds, in few tries", () => {
  for (const top of [12, 15, 18.5]) for (let holds = 9.5; holds <= 19; holds += 0.5) {
    let size = top, high = top, tries = 0;
    /** @type {number | null} */ let best = null;
    for (;;) {
      tries++;
      if (size <= holds || size <= 10) best = size; else high = Math.max(10, size - 0.5);
      const next = between(best && best + 0.5, 10, high);
      if (next === null) break;
      size = next;
    }
    assert.equal(best, Math.min(top, Math.max(10, holds)), `${top} and ${holds}`);
    assert.ok(tries <= 6, `${tries} tries`);
  }
});

test("every paper has its three questions, every phone word its six languages, every limit is said", () => {
  for (const [name, asks] of Object.entries(QUESTIONS)) { assert.equal(asks.length, 3, name); for (const q of asks) assert.ok(q.length <= 40, q); }
  for (const lang of ["en", "ko", "es", "zh", "vi", "ru"]) assert.ok(onPhone("working", lang));
  for (const said of Object.keys(ON_GLASS)) assert.ok(Object.values(DOOR).includes(said));
  assert.equal(CANNOT.length, 7);
  for (const [, , href] of SOURCES) assert.match(href, /^https:\/\//);
});

// ---- one sentence, three readers ----

test("one changed number reaches the family, the code and the agent", () => {
  const now = /** @type {any} */ (rewrite(networkText, LINE, 5));
  assert.equal(now.line, LINE.replace("3 lb", "5 lb"));
  assert.equal(now.sheet.lines.find((/** @type {any} */ l) => l.n === 9).amount, 5);
  assert.match(told(now.network, "limit_watch"), /^9\. Weight up 5 lb or more in 1 day: call Ward 5 West\.$/m);
  assert.doesNotMatch(told(now.network, "limit_watch"), /\{\w+\}/);
  assert.deepEqual([3, 5].map((n) => compare(/** @type {any} */ (rewrite(networkText, LINE, n)).sheet, 9, GAIN)).map(({ result, same, limit }) => [result.word, result.line, same, limit]), [["over", 9, 3.31, 3], ["under", 9, 3.31, 5]]);
  for (const wrong of [NaN, -1, 0]) assert.equal(rewrite(networkText, LINE, wrong), null, String(wrong));
});

test("the old signature fits the old words and no others", async () => {
  const seal = await sealer((await makeKey()).seed), signed = await press(network, { name: "take_home_sheet", seal, draw: false });
  const { networkText: text } = /** @type {any} */ (await unpack(signed.text));
  assert.equal(await stillSigned(/** @type {any} */ (rewrite(text, LINE, 3)).network, "take_home_sheet", signed.text), true);
  assert.equal(await stillSigned(/** @type {any} */ (rewrite(text, LINE, 5)).network, "take_home_sheet", signed.text), false);
});

// ---- the trials ----

test("what a trial says depends only on what came back", () => {
  const ms = { scan: 40, open: 20 }, corners = /** @type {any[]} */ ([]);
  const opened = { card: { agents: ["a", "b", "c"] }, sheet: readSheet(network), seal: { state: "good" } };
  const slip = /** @type {any} */ ({ kind: "slip", person: "Han-jun Park", digest: "", text: "", corners, ms });
  const base = /** @type {any} */ ({ kind: "opened", opened, text: "", corners, version: 16, ms });
  assert.match(tell({ ...base, others: [slip] }).text, /3 agents and 13 lines, signed by Marrow Point General\..*Han-jun Park.*60 ms/);
  assert.equal(tell({ ...base, others: [] }).title, "It opens, with no name");
  assert.equal(tell(slip).title, "No agent");
  assert.equal(tell({ kind: "nothing", ms }).title, "No agent");
  assert.equal(tell({ kind: "refused", error: { code: "broken-seal" }, corners, ms }).tone, "no");
  assert.match(tell({ kind: "refused", error: { code: "damaged", message: "Part of this code is missing." }, corners, ms }).text, /^Part of this code is missing\./);
});

test("with the plug out every request to the outside is refused and counted, and the page's own fetch comes back", async () => {
  const before = globalThis.fetch;
  let outside = 0;
  globalThis.fetch = /** @type {any} */ (async () => { outside++; return new Response("out"); });
  const mine = globalThis.fetch;
  try {
    const { result, stopped } = await unplugged("https://here.test", async () => {
      const tries = await Promise.allSettled([fetch("https://here.test/api/llm/chat/completions"), fetch("https://elsewhere.test/")]);
      return tries.map((t) => t.status);
    });
    assert.deepEqual(result, ["rejected", "rejected"]);
    assert.equal(stopped, 2);
    assert.equal(outside, 0);
    assert.equal(globalThis.fetch, mine);
    await assert.rejects(unplugged("https://here.test", async () => { throw new Error("stop"); }), /stop/);
    assert.equal(globalThis.fetch, mine, "also after a failure");
  } finally { globalThis.fetch = before; }
});

test("the square lies on the page", () => assert.ok(CODE.x + CODE.size < PAGE.w && CODE.y + CODE.size < PAGE.h));
