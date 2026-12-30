// The manual in a real Chrome, and the names of things on all three pages.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { SIZES, withBrowser } from "./browser.mjs";
import { text } from "./page-tools.mjs";
import { start } from "./server.mjs";

const read = (/** @type {string} */ path) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("the pages in Chrome", { timeout: 58000, concurrency: true }, async (t) => {
  const server = await start();
  try {
    await withBrowser(server.origin, async ({ open }) => {
      await Promise.all([
        t.test("spec: every number is what the file says", () => manual(open)),
        t.test("names, labels, headings, nothing cut off or scrolling sideways", () => names(open)),
      ]);
    });
  } finally { await server.close(); }
});

/** The manual says what the files say. */
async function manual(open) {
  const page = await open("/spec/");
  const ink = JSON.parse(read("bench/ink/results.json")), scan = JSON.parse(read("bench/scan/results.json")).level_choice;
  assert.equal(await text(page, "#line .words"), "Weight up 3 lb or more in 1 day: call Ward 5 West.");
  assert.match(await text(page, "#ink"), new RegExp(`We pressed ${ink.networks.count} networks`));
  assert.equal(await page.$$eval("#scan tbody tr", (r) => r.length), scan.table.length);
  assert.match(await text(page, "#parts"), new RegExp(String(ink.samples[0].streamBytesByPart.primed.lines.stream)));
  if (!existsSync(new URL("../../../site/spec/data/qa.json", import.meta.url))) assert.match(await text(page, "#qa"), /has not been measured yet/);
  else {
    const { model, rounds } = JSON.parse(read("site/spec/data/qa.json")), last = rounds.at(-1);
    const row = (/** @type {any} */ r) => [`${r.right} of ${r.asked}`, `${r.rightVerdict} of ${r.withVerdict}`, String(r.falseAlarm), String(r.saidNotOver)];
    const tables = await page.$$eval("#qa table", (list) => list.map((table) => ({ caption: table.caption?.textContent, rows: [...table.tBodies[0].rows].map((r) => [...r.cells].slice(1).map((c) => c.textContent)) })));
    assert.equal(tables[0].caption, `Questions put once to ${model}`);
    assert.deepEqual(tables[0].rows, rounds.map((/** @type {any} */ r) => row(r.all)), "every set is shown, the bad ones too");
    assert.equal(tables[1].rows.length, Object.keys(last.byLanguage).length);
    const { hard = [], small = [] } = JSON.parse(read("site/spec/data/qa.json"));
    const both = (/** @type {any[]} */ sets, /** @type {(r: any) => number[]} */ cells) => sets.flatMap(({ alone, together }) => [alone, together].map((r) => cells(r).map(String)));
    assert.deepEqual(tables[2].rows, both(hard, (r) => [r.right, r.open, r.falseAlarm, r.saidNotOver]));
    assert.deepEqual(tables[3].rows, both(small, (r) => [r.caught, r.missed, r.answered, r.open + r.falseAlarm]));
  }
  const wide = await page.$$eval("#bars .bar", (list) => list.map((b) => [...b.children].reduce((s, c) => s + c.getBoundingClientRect().width, 0)));
  const sizes = (await text(page, "#bars")).match(/[\d,]+(?= bytes)/g).map((n) => Number(n.replace(",", "")));
  assert.ok(Math.abs(wide[1] / wide[0] - sizes[1] / sizes[0]) < 0.005, "the bars are to scale");
  const type = async (/** @type {string} */ id, /** @type {string} */ value) => { await page.$eval(id, (n, v) => { n.value = v; n.dispatchEvent(new Event("input")); }, value); };
  await type("#gain", "2");
  assert.match(await text(page, "#verdict"), /^Not reached/);
  assert.equal(await page.$("#line[data-decided]"), null);
  await type("#gain", "3");
  assert.match(await text(page, "#verdict"), /^Reached on line 9/);
  assert.ok(await page.$("#line[data-decided]"));
  await type("#typed", "Do not smoke.");
  assert.match(await text(page, "#heard"), /This is a line/);
  assert.doesNotMatch(await page.$eval("main", (n) => n.innerText), /undefined|NaN|null|\[object/);
  const dead = await page.$$eval("a[href]", async (links) => (await Promise.all([...new Set(links.map((a) => a.href.split("#")[0]))].filter((h) => h.startsWith(location.origin)).map(async (h) => ((await fetch(h)).ok ? "" : h)))).filter(Boolean));
  assert.deepEqual(dead, []);
  assert.deepEqual(page.said.filter((s) => !s.includes("qa.json")), []);
}

/** Every control has a name, every field a label, headings go down one step at a time, and nothing scrolls sideways on a phone. */
async function names(open) {
  for (const path of ["/press/", "/any/", "/spec/"]) {
    const page = await open(path, SIZES.phone);
    if (path === "/press/") await page.evaluate(() => { document.getElementById("by-hand").click(); document.querySelector('.row [data-part="edit"]').click(); });
    const found = await page.evaluate(() => {
      const out = [];
      for (const n of document.querySelectorAll("button, a[href], input, textarea, select, summary, [role=img]")) {
        if (!n.checkVisibility()) continue;
        const label = n.getAttribute("aria-label") || (n.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join("") || [...(n.labels ?? [])].map((l) => l.textContent).join(" ").trim() || (/INPUT|TEXTAREA/.test(n.tagName) ? "" : n.textContent);
        if (!label?.trim()) out.push(`no name: ${n.outerHTML.slice(0, 90)}`);
      }
      let level = 1;
      for (const h of document.querySelectorAll("h1, h2, h3")) { const l = Number(h.tagName[1]); if (l > level + 1) out.push(`heading jumps: ${h.textContent}`); level = l; }
      if (document.querySelectorAll("h1:not(.paper h1)").length !== 1) out.push("not one h1");
      const ids = [...document.querySelectorAll("[id]")].map((n) => n.id);
      for (const id of new Set(ids)) if (ids.indexOf(id) !== ids.lastIndexOf(id)) out.push(`id twice: ${id}`);
      if (document.documentElement.scrollWidth > innerWidth) out.push(`scrolls sideways: ${document.documentElement.scrollWidth}`);
      for (const t of document.querySelectorAll("table")) if (t.getBoundingClientRect().right > (t.closest("main")?.getBoundingClientRect().right ?? innerWidth)) out.push(`cut off: ${t.textContent?.slice(0, 40)}`);
      return out;
    });
    assert.deepEqual(found, [], path);
  }
}
