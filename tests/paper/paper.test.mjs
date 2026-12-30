// What the eye cannot promise for six languages at once: nothing sticks out, nothing touches, every page has the same boxes.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { say } from "../../site/sheet/sheet.js";
import { CODE, FOLDS, MARK, MARKS, NAME_FOLD, PAGE, SLIP } from "../../site/paper/geometry.js";
import { layout } from "../../site/paper/layout.js";
import { openPress } from "../../tools/print.mjs";
import { checkWords, cross, measure } from "./measure.mjs";
import { inLang, LANGS, PERSON, samples } from "./samples.mjs";

let press, jobs;
before(async () => { jobs = await samples(); press = await openPress(); });
after(async () => { await press?.close(); });

const look = async (job) => { await press.lay(job); return press.page.evaluate(measure); };

for (const kind of ["takeHome", "storm"]) test(`${kind}: every language fits, and has the boxes of the English page`, async () => {
  let english;
  for (const lang of LANGS) {
    const job = inLang(jobs[kind], lang), seen = await look(job), name = `${kind} ${lang}`;
    english ??= seen;
    checkWords(seen, PAGE, name);
    assert.deepEqual(seen.boxes.map((b) => b.name), english.boxes.map((b) => b.name), name);
    seen.boxes.forEach((b, i) => { for (const k of ["x", "y", "w", "h"]) assert.ok(Math.abs(b[k] - english.boxes[i][k]) * 96 <= 0.5, `${name}: ${b.name} ${k}`); });
    assert.deepEqual(seen.lines.map((l) => l.text), job.data.lines.map((l) => say(l, lang)?.text ?? l.text), `${name}: the printed words are the sentence and nothing more`);
    for (const [i, line] of job.data.lines.entries()) if (line.type === "med") assert.deepEqual(seen.lines[i].pills, ["morning", "noon", "evening", "bedtime"].map((s) => line.doses[s] ?? 0), `${name}: pills of line ${line.n}`);
    const square = { x: CODE.x, y: CODE.y, w: CODE.size, h: CODE.size };
    for (const w of seen.words) assert.ok(!cross(w, square, 0), `${name}: "${w.text}" is in the quiet zone`);
    if (job.options.slip) for (const w of seen.words) if (w.text !== PERSON) assert.ok(PAGE.w - (w.x + w.w) + w.y >= NAME_FOLD - 0.02, `${name}: "${w.text}" would fold away with the name`);
  }
});

test("the fixed things: no fold through the square, the name inside its corner, the marks where the scanner looks", async () => {
  for (const fold of FOLDS) assert.ok(fold < CODE.y || fold > CODE.y + CODE.size);
  assert.ok(PAGE.w - SLIP.x + SLIP.y + SLIP.size < NAME_FOLD, "the whole name code lies in the corner that folds");
  const { boxes } = await look(jobs.takeHome);
  MARKS.forEach((m, i) => { const b = boxes.filter((x) => x.name === "mark")[i]; assert.ok(Math.abs(b.x - m.x) < 0.005 && Math.abs(b.y - m.y) < 0.005 && Math.abs(b.w - MARK) < 0.005, m.id); });
  const dark = await press.page.evaluate(() => { const path = document.querySelector(":scope .paper > .code path"), b = path.getBBox(), size = path.ownerSVGElement.viewBox.baseVal.width; return [b.x, b.y, size - b.x - b.width, size - b.y - b.height]; });
  assert.deepEqual(dark, [4, 4, 4, 4], "four empty modules on every side");
});

test("a number and its line stand on one baseline", async () => {
  await press.lay(jobs.takeHome);
  const off = await press.page.evaluate(() => [...document.querySelectorAll("li[data-n]")].map((line) => {
    const base = (el) => { const probe = document.createElement("span"); probe.style.cssText = "display:inline-block;width:0;height:0"; el.prepend(probe); const y = probe.getBoundingClientRect().bottom; probe.remove(); return y; };
    return Math.abs(base(line.querySelector(".n")) - base(line.querySelector(".name") ?? line.querySelector(".said")));
  }));
  assert.ok(Math.max(...off) <= 0.5, `off by ${off.map((o) => o.toFixed(2))} px`);
});

test("a screen reader hears title, lines by number, then the square", async () => {
  await press.lay(jobs.takeHome);
  const tree = await press.page.accessibility.snapshot({ interestingOnly: false });
  const heard = [];
  (function walk(node) { if (["StaticText", "image", "heading"].includes(node.role) && node.name) heard.push(`${node.role === "image" ? "image: " : ""}${node.name}`); (node.children ?? []).forEach(walk); })(tree);
  const all = heard.join(" ").replace(/\s+/g, " ");
  let from = -1;
  for (const part of ["Going home", "Medicines", ...jobs.takeHome.data.lines.map((l) => `${l.n} `), "Scan it and ask in your language."]) { const at = all.indexOf(part, from + 1); assert.ok(at > from, `"${part}" comes in its turn`); from = at; }
  assert.ok(!/Morning Noon/.test(all), "the drawing of the pills is not read out on top of the sentence");
});

test("the card fits for a short agent and for a talkative one", async () => {
  checkWords(await look(jobs.pizza), { w: 3.5, h: 5 }, "pizza");
  const long = { ...jobs.pizza, data: { title: "Marrow Point Harbor Tours and Seal Watching", description: "Answers questions about boat trips, seal watching, walks on the island and private charters, checks which places are free on a day and books them for you.", site: "https://harbortours.marrowpoint.example.com/", agents: ["Harbor tours assistant", "Weather watch", "Booking desk"], asks: ["Which of your boat trips are suitable for small children who get seasick easily?", "What happens when the weather is too bad to sail on the day we booked?", "Can we bring our own food and drinks on board, and is there a toilet?"], copies: [{ action: "x", as_of: "2027-01-08" }] } };
  checkWords(await look(long), { w: 3.5, h: 5 }, "long card");
});

test("a sheet with too many lines says so instead of shrinking away", () => {
  const line = { type: "note", group: "every-day", text: "Walk for ten minutes after each meal, and rest when you are tired." };
  assert.throws(() => layout({ lines: Array.from({ length: 40 }, (_, i) => ({ ...line, n: i + 1 })) }, (l) => [l.text, l.text]), { code: "too-long" });
});

