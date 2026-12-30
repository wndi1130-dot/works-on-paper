// The press in a real Chrome with a scripted model behind the challenge's runtime.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import test from "node:test";
import { withBrowser } from "./browser.mjs";
import { ready, rows, shown, square, text } from "./page-tools.mjs";
import { ASKS, scripted } from "./scripted.mjs";
import { provider, start } from "./server.mjs";

mkdirSync(new URL("./shots/", import.meta.url), { recursive: true });

test("the clerk drafts, a person ticks, the press asks first", { timeout: 58000 }, async () => {
  const { model, heard } = scripted();
  const server = await start();
  const models = await provider(model);
  try { await withBrowser(server.origin, ({ open }) => withClerk(open, models.origin, heard)); } finally { await Promise.all([server.close(), models.close()]); }
});

test("a clerk that stops half way leaves its lines on the table, says so, and can be asked again", { timeout: 58000 }, async () => {
  const { model, heard } = scripted();
  let left = 1; // calls until the provider goes away
  const server = await start();
  const models = await provider((body, response) => { if (left-- > 0) model(body, response); else response.writeHead(503).end("gone"); });
  try {
    await withBrowser(server.origin, async ({ open }) => {
      const page = await open("/press/");
      await page.evaluate(async (router) => { (await import("/runtime/byok.js")).upsertByokProfile({ key: "scripted", model: "scripted", router }); }, models.origin);
      await page.reload({ waitUntil: "load" });
      await page.waitForFunction(() => document.documentElement.dataset.ready === "own");
      await page.click("#turn");
      await page.waitForFunction(() => /could not finish/.test(document.getElementById("clerk-said").textContent), { timeout: 20000 });
      const lines = (await rows(page)).length;
      assert.ok(lines > 0, "what was put on the table before stays there");
      const who = await text(page, "#after-note .who");
      assert.match(who, /The clerk could not finish: .*The lines on the table stay|The clerk could not finish: .*Lines can still be added/);
      assert.doesNotMatch(who, /written by hand/, "nobody wrote these by hand");
      assert.deepEqual([await shown(page, "#turn"), await shown(page, "#again")], [false, true], "the first button has given way to a small one");
      left = Infinity;
      await page.click("#again");
      await page.waitForFunction(() => /The clerk put/.test(document.getElementById("clerk-said").textContent), { timeout: 20000 });
      assert.equal((await rows(page)).length, 5);
      assert.doesNotMatch(await text(page, "#after-note .who"), /could not finish/);
      assert.ok(heard.length > 3);
    });
  } finally { await Promise.all([server.close(), models.close()]); }
});

/** With a scripted model behind the runtime: the clerk drafts, a person decides. */
async function withClerk(open, origin, heard) {
  const page = await open("/press/");
  await page.evaluate(async (router) => { (await import("/runtime/byok.js")).upsertByokProfile({ key: "scripted", model: "scripted", router }); }, origin);
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "own");
  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  await page.click("#turn");
  await page.waitForFunction(() => document.getElementById("clerk-said").textContent, { timeout: 15000 });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "lines-title", "the button is gone, and the keyboard is at the lines");
  const list = await rows(page);
  assert.deepEqual(list.map((r) => [r.text, r.state]), [
    ["Furosemide 40 mg, for extra water: take 2 pills in the morning.", "open"], ["Lisinopril 10 mg, for blood pressure: take 1 pill in the morning.", "open"], ["Sodium: no more than 2,000 mg a day.", "open"],
    ["Weight up 3 lb or more in 1 day: call Ward 5 West.", "open"], ["Chest pain, trouble breathing or fainting: call 911.", "open"],
  ], "five lines, the refused ones mended, none ticked");
  const [refused] = heard.filter((h) => h.agent === "press_clerk" && h.results.length === 1);
  for (const why of [/comes to 40 mg at a time. The note says 80 mg/, /does not name Ward 2 North. This sheet is from Ward 5 West/, /no_line_yet.*metoprolol 50 mg PO BID/]) assert.match(refused.results[0], why);
  const gapsBetween = await page.$$eval("#paper .slots .slot", (list) => { const at = list.map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }); return at.slice(1).map((r, i) => r.left - at[i].right); });
  assert.ok(gapsBetween.length === 3 && gapsBetween.every((g) => g > 3), `Morning, Noon, Evening and Bedtime stand apart: ${gapsBetween}`);
  // The family's questions are put to the draft, and those without a line come first.
  await page.waitForFunction(() => /The 2 it answers/.test(document.getElementById("gaps").textContent), { timeout: 15000 });
  const asked = await page.evaluate(() => [...document.querySelectorAll("#gaps .asked")].map((ul) => [...ul.children].map((li) => li.textContent)));
  assert.deepEqual(asked, [[`“${ASKS[1]}”`, `“${ASKS[3]}”`], [`“${ASKS[0]}” Line 3`, `“${ASKS[2]}” Line 5`]]);
  const gaps = await text(page, "#gaps");
  assert.match(gaps, /No line says this yet. “metoprolol 50 mg PO BID”/);
  assert.match(gaps, /4 questions\. It has no line for these 2/);
  assert.doesNotMatch(await text(page, "main"), /3 pills|9 pills/, "nothing a model said in its own words is on the page");
  assert.match(await text(page, "#log"), /press_clerk[\s\S]*family_at_home/);
  assert.equal(await text(page, "#clerk-said"), "The clerk put 5 lines on the table.");
  assert.equal(await page.evaluate(() => JSON.stringify(Object.entries(localStorage))), before, "nothing was stored");
  await page.screenshot({ path: new URL("./shots/press-wide-10-clerk.png", import.meta.url).pathname.slice(1) });

  const tell = async (/** @type {string} */ words) => {
    const n = heard.length;
    await page.type("#tell-text", words);
    await page.keyboard.press("Enter");
    return n;
  };
  const quiet = () => page.waitForFunction(() => document.getElementById("clerk-said").textContent && !document.querySelector("dialog[open]"), { timeout: 15000 });
  await tell("Press it.");
  await quiet();
  assert.equal(await page.$("dialog[open]"), null, "with lines nobody ticked there is nothing to ask");
  assert.equal(await shown(page, "#after"), false);

  await page.evaluate(() => { for (let b; (b = document.querySelector(".tick input:not(:checked)")); ) b.click(); });
  assert.equal(await page.$("#gaps .again"), null, "a tick changes no line");
  for (const answer of ["no", "yes"]) {
    await tell("Press it.");
    await page.waitForSelector("dialog.question[open]");
    assert.match(await text(page, "dialog[open]"), /Paper cannot be recalled/);
    await page.evaluate((a) => { scrollTo(0, 0); [...document.querySelectorAll("dialog[open] .button")][a === "yes" ? 0 : 1].click(); }, answer);
    if (answer === "no") {
      await quiet();
      assert.equal(await shown(page, "#after"), false, "a no presses nothing");
      assert.equal(await page.$("#paper .code"), null);
    }
  }
  await ready(page);
  assert.ok((await square(page)).path);
  assert.equal(await page.evaluate(() => scrollY), 0, "the page does not move while the sheet is pressed");
  assert.deepEqual(heard.filter((h) => h.agent === "sheet_guide").map((h) => h.text).sort(), [...ASKS].sort(), "each question was put once, to the sheet's own agent");
  assert.deepEqual(page.said.filter((s) => !s.includes(`${origin}/agent-manifest.json`)), [], "the runtime asks a provider for a manifest, and it has none");
}
