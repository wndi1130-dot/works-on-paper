// Seen on the door of a phone: with letters twice as large the glass lay over the sentence, the notes ran out of their paper and
// "Ask your own" over the button. The last two also at 320 pixels with letters of the usual size.
import assert from "node:assert/strict";
import test from "node:test";
import { NARROW, PHONE, rest, runsOut, seen, sideways, twice } from "../seen.mjs";

/** @typedef {import("puppeteer-core").Page} Page */
const lens = (/** @type {Page} */ page) => page.waitForFunction(() => document.querySelector("#phone")?.getAttribute("data-shows") === "lens" && document.querySelector(".strip-line .answer-line"));

/** The notes and the question box: every word in its place, and nothing on the button. @param {Page} page */
async function dock(page) {
  assert.deepEqual(await runsOut(page, "#notes button.note, #ask .send"), []);
  const { words, field, button } = await page.evaluate(() => {
    const range = document.createRange(), at = (/** @type {string} */ s) => { const r = /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    range.selectNodeContents(/** @type {Element} */ (document.querySelector("#ask label")));
    const all = [...range.getClientRects()];
    return { words: [Math.min(...all.map((r) => r.left)), Math.min(...all.map((r) => r.top)), Math.max(...all.map((r) => r.right)), Math.max(...all.map((r) => r.bottom))].map(Math.round), field: at("#question"), button: at("#ask .send") };
  });
  assert.ok(words[0] >= field[0] && words[1] >= field[1] - 1 && words[2] <= field[2] && words[3] <= field[3] + 1, `“Ask your own” is at ${words}, its field at ${field}, the button at ${button}`);
}

test("letters twice as large, and the narrowest phone", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const page = await open("/", PHONE);
  await lens(page);
  await twice(page);
  await rest(300);

  await t.test("the sentence, what to do, the glass and the notes, one under the other", async () => {
    assert.equal(await sideways(page), 0);
    const at = await page.evaluate(() => [".what", ".how", "#phone", "#notes"].map((s) => { const r = /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; }));
    const [what, how, glass, notes] = at;
    assert.ok(what[1] <= how[0] + 1, `the sentence ends at ${what[1]}, what to do begins at ${how[0]}`);
    assert.ok(how[1] <= glass[0] + 1, `what to do ends at ${how[1]}, the glass begins at ${glass[0]}`);
    assert.ok(notes[1] - notes[0] <= 844 * 0.42, `the notes take ${notes[1] - notes[0]} of 844`);
  });
  await t.test("every word is in its paper", async () => {
    await dock(page);
    assert.deepEqual(await runsOut(page, ".strip-line"), []);
  });
  await t.test("an answer rises to the notes and not behind them", async () => {
    await page.$eval("#notes button.note", (n) => /** @type {HTMLElement} */ (n).click());
    await page.waitForFunction(() => document.querySelector("#panel .answer") && !document.querySelector("#panel .waiting"));
    await rest(300);
    const [panel, notes] = await page.evaluate(() => ["#panel", "#notes"].map((s) => { const r = /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect(); return [r.top, r.bottom]; }));
    assert.ok(Math.abs(panel[1] - notes[0]) <= 1.5, `the answer ends at ${panel[1]}, the notes begin at ${notes[0]}`);
    assert.equal(await sideways(page), 0);
  });
  await t.test("320 pixels, letters of the usual size", async () => {
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await page.setViewport(NARROW);
    await rest(400);
    await dock(page);
    assert.equal(await sideways(page), 0);
  });
}));
