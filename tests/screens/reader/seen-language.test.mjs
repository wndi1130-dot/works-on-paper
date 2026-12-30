// Seen in the reader: after a change of language two things stayed in the old one: the question that waits for its sheet,
// and what stands under an answer of a plain agent.
import assert from "node:assert/strict";
import test from "node:test";
import { t as word } from "../../../site/ui/words.js";
import { PHONE, seen } from "../seen.mjs";
import { pressAll } from "./press.mjs";

test("everything the page says follows the language", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const { pizza } = await pressAll(), page = await open("/r/", PHONE);
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  const speak = (/** @type {number} */ n) => page.$eval(`#languages button:nth-child(${n})`, (b) => /** @type {HTMLElement} */ (b).click());
  const rise = () => page.$eval("#rise", (n) => ({ hidden: /** @type {HTMLElement} */ (n).hidden, name: n.getAttribute("aria-label"), asked: n.querySelector(".asked")?.textContent, says: n.querySelector(".answer-sum")?.textContent, button: n.querySelector(".button")?.textContent }));

  await t.test("a question that waits for its sheet", async () => {
    await page.evaluate((q) => { /** @type {any} */ (document.querySelector("#question")).value = q; /** @type {any} */ (document.querySelector("#ask")).requestSubmit(); }, "Capital of Peru?");
    await page.waitForSelector("#rise .answer-sum");
    await speak(2);
    assert.deepEqual(await rise(), { hidden: false, name: word("youAsked", "ko"), asked: "Capital of Peru?", says: word("heldQuestion", "ko"), button: word("openCamera", "ko") });
  });

  await t.test("somebody who has closed it does not get it back", async () => {
    await page.keyboard.press("Escape");
    await speak(1);
    assert.equal((await rise()).hidden, true);
  });

  await t.test("the talk with a plain agent", async () => {
    await page.evaluate((text) => { location.hash = text; }, `#${pizza.text}`);
    await page.waitForFunction(() => document.body.dataset.view === "agent" && document.querySelector(".thread-answer .text-button")); // the question that waited is put
    const under = () => page.$eval(".thread-answer", (n) => [n.querySelector("p")?.textContent, n.querySelector(".text-button")?.textContent]);
    assert.deepEqual(await under(), [word("needsModel", "en"), word("whatHappened", "en")]);
    await speak(2);
    assert.deepEqual(await under(), [word("needsModel", "ko"), word("whatHappened", "ko")]);
    assert.equal(await page.$eval(".thread-question", (n) => n.textContent), "Capital of Peru?", "what the person typed stays as it is");
  });
}));
