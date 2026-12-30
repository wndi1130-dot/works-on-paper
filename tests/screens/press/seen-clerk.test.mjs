// Seen in the press: when the model brought no line the page said nothing, and the receipt spoke of a draft that nobody had made.
// While the clerk reads, the other notes looked as if they could be pressed.
import assert from "node:assert/strict";
import test from "node:test";
import { DESK, seen } from "../seen.mjs";

const NONE = "The clerk put no new line on the table. You can add one from the book.";
/** @type {(value?: any) => void} */ let go = () => {};
const gate = new Promise((done) => { go = done; });
/** It is slow, and then it brings nothing that can be read. @param {import("node:http").ServerResponse} response */
async function model(response) {
  await gate;
  response.writeHead(200, { "content-type": "text/event-stream" });
  response.end("<html> not a stream {{{{ data: [[[\n\n");
}

test("a clerk that is slow, and then brings nothing", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const page = await open("/press/", DESK);
  await page.waitForFunction(() => "ready" in document.documentElement.dataset);
  const picks = () => page.$$eval("#notes button", (all) => all.map((b) => /** @type {HTMLButtonElement} */ (b).disabled));
  const says = () => page.evaluate((none) => [...document.querySelectorAll("p:not(.sr)")].some((p) => p.checkVisibility() && p.textContent === none), NONE);

  await t.test("another note cannot be laid out while it reads, and that can be seen", async () => {
    assert.deepEqual(await picks(), [false, false, false]);
    await page.click("#turn");
    await page.waitForFunction(() => document.querySelector("#turn")?.textContent === "The clerk is reading");
    assert.deepEqual(await picks(), [true, true, true]);
  });

  await t.test("the page says that no line came", async () => {
    go();
    await page.waitForFunction(() => document.querySelector("#turn")?.textContent !== "The clerk is reading");
    assert.deepEqual(await picks(), [false, false, false]);
    assert.equal(await says(), true, "nothing on the page says it");
    assert.equal(await page.$eval("#live", (n) => n.textContent), NONE);
    assert.equal(await page.$eval(".receipt-foot", (n) => n.textContent), "", "nobody drafted anything");
  });

  await t.test("another note begins anew", async () => {
    await page.click('[data-note="lungs"]');
    await page.waitForFunction(() => document.querySelector('[data-note="lungs"]')?.getAttribute("aria-pressed") === "true");
    assert.equal(await says(), false);
  });
}, { model }));
