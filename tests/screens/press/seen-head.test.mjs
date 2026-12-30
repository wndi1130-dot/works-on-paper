// Seen in the press: a change made while the sheet was being pressed was not on the paper, and the page did not say so.
// A long hospital's name in one word ran across the page.
import assert from "node:assert/strict";
import test from "node:test";
import { DESK, runsOut, seen, sideways } from "../seen.mjs";

test("the head of the sheet: a long name, and a change at the wrong moment", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const page = await open("/press/", DESK);
  await page.waitForFunction(() => document.documentElement.dataset.ready === "none");
  const hospital = (/** @type {string} */ name) => page.evaluate((value) => { const field = /** @type {HTMLInputElement} */ (document.querySelector('#head input[name="from"]')); field.value = value; field.dispatchEvent(new Event("change", { bubbles: true })); }, name);
  /** Which of the ways to change the sheet are shut: the head, the note, the book. */
  const shut = () => page.evaluate(() => [/** @type {any} */ (document.querySelector('#head input[name="from"]')).readOnly, /** @type {any} */ (document.querySelector("#note")).readOnly, /** @type {any} */ (document.querySelector("#add")).disabled]);

  await t.test("a name of 80 letters stays in its column", async () => {
    await hospital("W".repeat(80));
    assert.match(await page.$eval("#head-said", (n) => n.textContent ?? ""), /W{80}/);
    assert.deepEqual(await runsOut(page, "#head summary"), []);
    assert.equal(await sideways(page), 0);
  });
  await hospital("Marrow Point General");

  await t.test("nothing changes while the press is down", async () => {
    await page.click("#by-hand");
    await page.waitForSelector("#rows .row");
    await page.evaluate(() => { for (let i = 0; i < 40; i += 1) /** @type {HTMLElement | null} */ (document.querySelector('#rows [data-part="tick"]:not(:checked):not([disabled])'))?.click(); });
    await page.click("#press");
    await page.waitForSelector("dialog[open]");
    // In the very moment the button says "Pressing", a hand is still in the head.
    await page.evaluate(() => {
      const one = (/** @type {string} */ s) => /** @type {any} */ (document.querySelector(s));
      const watch = new MutationObserver(() => {
        if (one("#press").textContent !== "Pressing") return;
        watch.disconnect();
        const field = one('#head input[name="from"]');
        /** @type {any} */ (globalThis).shut = [field.readOnly, one("#note").readOnly, one("#add").disabled];
        field.value = "Somewhere Else";
        field.dispatchEvent(new Event("change", { bubbles: true }));
        // And a word to the clerk, sent at the same time: it is not taken, and it is not lost.
        one("#tell-text").value = "Add a line about salt";
        one("#tell").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        /** @type {any} */ (globalThis).kept = one("#tell-text").value;
      });
      watch.observe(document.body, { subtree: true, childList: true, characterData: true });
      /** @type {HTMLElement} */ ([...document.querySelectorAll("dialog[open] button")].find((b) => b.textContent === "Press it")).click();
    });
    await page.waitForSelector("#after:not([hidden])");
    const now = await page.evaluate(() => ({ head: document.querySelector("#head-said")?.textContent ?? "", field: /** @type {any} */ (document.querySelector('#head input[name="from"]')).value, paper: document.querySelector("#paper")?.textContent ?? "", shut: /** @type {any} */ (globalThis).shut, kept: /** @type {any} */ (globalThis).kept }));
    assert.match(now.paper, /Marrow Point General/);
    assert.match(now.head, /Marrow Point General/, "the page says another hospital than the paper");
    assert.equal(now.field, "Marrow Point General");
    assert.deepEqual(now.shut, [true, true, true], "the fields were open while it was pressed");
    assert.equal(now.kept, "Add a line about salt", "what was typed for the clerk is still in its box");
    assert.deepEqual(await shut(), [false, false, false], "and are open again");
  });

  await t.test("afterwards a change is taken, and the square comes off", async () => {
    await hospital("Somewhere Else");
    await page.waitForSelector("#after", { hidden: true });
    assert.match(await page.$eval("#head-said", (n) => n.textContent ?? ""), /Somewhere Else/);
  });
}));
