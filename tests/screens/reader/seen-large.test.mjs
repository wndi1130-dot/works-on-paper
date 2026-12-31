// Seen in the reader of a phone: with letters twice as large the page could be pushed sideways, words of the notes and of the pills
// were torn apart, and an open line left nothing of the page. And a long name in one word pushed the page to three times its width.
import assert from "node:assert/strict";
import test from "node:test";
import { HOME } from "../../../site/config.js";
import { pressSlip } from "../../../site/ink/ink.js";
import { NARROW, PHONE, rest, runsOut, seen, sideways, torn, twice } from "../seen.mjs";
import { pressAll } from "./press.mjs";

/** In which languages the time leaves the page, or the words in the question box are longer than the box. @param {import("puppeteer-core").Page} page @param {number[]} languages their places in the row at the top; the last one stays */
async function hints(page, languages) {
  /** @type {string[]} */
  const out = [];
  for (const i of languages) {
    await page.$$eval("#languages button", (all, n) => /** @type {HTMLElement} */ (all[n]).click(), i);
    await rest(250);
    out.push(...await page.evaluate(() => {
      const box = /** @type {HTMLTextAreaElement} */ (document.querySelector("#question")), time = /** @type {Element} */ (document.querySelector(".now-when time")), look = getComputedStyle(box), pen = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d"));
      pen.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
      const need = pen.measureText(box.placeholder).width, room = box.clientWidth - parseFloat(look.paddingLeft) - parseFloat(look.paddingRight), end = time.getBoundingClientRect().right;
      return [need > room + 1 ? `“${box.placeholder}” needs ${Math.round(need)} px and has ${Math.round(room)}` : "", end > document.documentElement.clientWidth ? `“${time.textContent}” ends at ${Math.round(end)}` : ""].filter(Boolean);
    }));
  }
  return out;
}

test("390 pixels: a name of 80 letters, and letters twice as large", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const { going } = await pressAll(), slip = await pressSlip("W".repeat(80), going.digest ?? "", { home: HOME });
  const page = await open(`/r/#${going.text}`, PHONE, { dark: true });
  await page.waitForFunction(() => document.body.dataset.view === "sheet" && document.querySelector(".standing"));

  await t.test("a long name breaks in its paragraph", async () => {
    await page.evaluate(async (texts) => {
      const [{ open: read }, { SheetView }] = await Promise.all(["/r/opening.js", "/r/sheet-view.js"].map((file) => import(file)));
      const none = () => {}, view = new SheetView({ opened: await read(texts), ink: texts[0], photo: null, lang: "en", warning: "", onLine: none, onKeep: none, onForget: none, isKept: none, onAnother: none });
      await view.printed;
      /** @type {any} */ (globalThis).was = [.../** @type {Element} */ (document.querySelector("#view")).children];
      document.querySelector("#view")?.replaceChildren(view.node);
    }, [going.text, slip.text]);
    assert.match(await page.$eval(".standing", (n) => n.textContent ?? ""), /W{80}/);
    assert.equal(await sideways(page), 0);
    assert.deepEqual(await runsOut(page, ".standing p"), []);
  });
  await page.evaluate(() => { document.querySelector("#view")?.replaceChildren(.../** @type {any} */ (globalThis).was); });
  await twice(page);
  await rest(300);
  const reach = () => page.$eval("#reach", (n) => Math.round(Math.min(...[...n.children].filter((c) => c.checkVisibility()).map((c) => c.getBoundingClientRect().top))));

  await t.test("nothing sideways", async () => {
    assert.equal(await sideways(page), 0);
    assert.deepEqual(await runsOut(page, "#languages button, #notes button, .now-pills button, .ask button"), []);
  });
  await t.test("no word in two rows", async () => {
    assert.equal(await torn(page, "#notes button"), null);
    assert.equal(await torn(page, ".now-pills button"), null);
  });
  await t.test("the time and “Your question” in Korean, Spanish, Russian and English", async () => {
    assert.deepEqual(await hints(page, [1, 2, 5, 0]), []);
  });
  await t.test("the page can be seen above the notes, and above an open line", async () => {
    const dock = await reach();
    assert.ok(dock >= 844 * 0.55, `the dock begins at ${dock} of 844`);
    await page.$eval(".line-row[data-line='7']", (n) => /** @type {HTMLElement} */ (n).click());
    await rest(500);
    const top = await reach();
    assert.ok(top >= 844 * 0.15, `with a line open the page is covered from ${top} of 844`);
    assert.equal(await torn(page, ".rise .answer-line"), null);
    await page.keyboard.press("Escape");
  });
  await t.test("an answer with a call in it has the width of the page", async () => {
    await page.evaluate(() => { /** @type {any} */ (document.querySelector("#question")).value = "Capital of Peru?"; /** @type {any} */ (document.querySelector("#ask")).requestSubmit(); });
    await page.waitForSelector("#rise .answer-calls .button");
    assert.equal(await page.$eval("#rise", (n) => Math.max(...[...n.querySelectorAll(".answer *")].filter((c) => c.checkVisibility()).map((c) => Math.round(c.getBoundingClientRect().right))) <= 390 - 32), true, "the answer runs into the margin");
    assert.deepEqual(await runsOut(page, "#rise .answer-calls .button"), []);
    await page.keyboard.press("Escape");
  });
  await t.test("320 pixels, letters of the usual size, in Spanish and Russian", async () => {
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
    await page.setViewport(NARROW);
    assert.deepEqual(await hints(page, [2, 5]), []);
    assert.equal(await torn(page, "#notes button"), null);
    assert.equal(await sideways(page), 0);
  });
}));

// Which three notes there are depends on the hour. The widest came only at night, so the test above failed only after ten in the evening.
test("320 pixels: the three notes stay in their row at every hour, in six languages, on both sheets", { timeout: 120000 }, () => seen(async ({ open }) => {
  const { going, storm } = await pressAll();
  const wide = await Promise.all([going, storm].map(async ({ text }) => {
    const page = await open(`/r/#${text}`, NARROW);
    await page.waitForFunction(() => document.body.dataset.view === "sheet" && document.querySelector("#notes button"));
    return page.evaluate(async () => {
      const Real = Date, /** @type {string[]} */ out = [], seen = new Set(), row = /** @type {Element} */ (document.querySelector("#notes")), root = document.documentElement;
      for (const hour of [8, 13, 18, 23]) {
        globalThis.Date = /** @type {any} */ (class extends Real { /** @param {any[]} a */ constructor(...a) { super(.../** @type {[]} */ (a)); if (!a.length) this.setHours(hour, 0, 0, 0); } });
        for (const button of document.querySelectorAll("#languages button")) {
          /** @type {HTMLElement} */ (button).click();
          await new Promise((done) => setTimeout(done, 50));
          seen.add(row.textContent);
          if (row.scrollWidth > row.clientWidth || root.scrollWidth > root.clientWidth) out.push(`${root.lang}, ${hour} h: ${row.scrollWidth - row.clientWidth} px`);
        }
      }
      globalThis.Date = Real;
      return { out, kinds: seen.size };
    });
  }));
  assert.deepEqual(wide.map((w) => w.out), [[], []]);
  assert.ok(wide[0].kinds > 6, "the hour changes the notes of the hospital's sheet"); // else the hour was not heard
}));
