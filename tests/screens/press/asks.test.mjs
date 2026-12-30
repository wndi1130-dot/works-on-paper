// The questions on the card of a plain agent: a person chooses them, in a real Chrome.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { broken } from "./broken.mjs";
import { withBrowser } from "./browser.mjs";
import { start } from "./server.mjs";

const pizza = readFileSync(new URL("../../../samples/little_oven_pizza.network.json", import.meta.url), "utf8");

test("a person chooses the questions on the card", { timeout: 58000 }, async () => {
  const server = await start();
  try { await withBrowser(server.origin, ({ open }) => chooses(open)); } finally { await server.close(); }
});

/** The questions on the card, chosen with the keyboard alone. */
async function chooses(open) {
  const page = await open("/any/");
  await page.waitForFunction(() => document.querySelector("#card .paper") && !document.getElementById("card").hasAttribute("aria-busy"), { timeout: 20000 });
  const now = () => page.evaluate(() => ({
    card: [.../** @type {any} */ (document.querySelectorAll("#card .asks li"))].map((n) => n.textContent.trim()),
    rows: [.../** @type {any} */ (document.querySelectorAll(".questions li"))].map((n) => ({ text: n.querySelector(".text").firstChild.textContent, why: n.querySelector(".text .small")?.textContent.trim() ?? "", on: n.querySelector("input").checked, shut: n.querySelector("input").disabled })),
    said: document.querySelector(".questions [role=status]").textContent,
  }));
  const squareOf = () => page.$eval("#card .code path", (n) => n.getAttribute("d"));
  const press = async (/** @type {RegExp} */ words) => {
    const i = (await now()).rows.findIndex(({ text }) => words.test(text));
    await page.evaluate((n) => document.querySelectorAll(".questions input")[n].focus(), i);
    await page.keyboard.press("Space");
    assert.equal(await page.evaluate((n) => document.activeElement === document.querySelectorAll(".questions input")[n], i), true, "the focus stays on the box");
  };
  const first = await now(), square = await squareOf();
  assert.ok(square.length > 5000, `${square.length} letters of path`);
  assert.deepEqual(first.rows.map(({ text }) => text), JSON.parse(pizza).metadata.sample_queries, "every question, in the order of the network");
  assert.equal(first.card.length, first.rows.filter(({ on }) => on).length);
  for (const words of [/stay nearby/, /boat trip/]) {
    const row = first.rows.find(({ text }) => words.test(text));
    assert.equal(row.on, false);
    assert.match(row.why, /seems to need (?:Tidewhistle Guesthouse|Marrow Point Harbor Tours)\./);
    assert.ok(!first.card.some((line) => words.test(line)), String(words));
  }
  for (const { text } of first.rows.filter(({ on }) => on)) await press(new RegExp(text.replace(/[^\w ]/g, ".")));
  assert.deepEqual((await now()).card, [], "a card with no questions");
  assert.deepEqual(await page.evaluate(broken), []);
  await press(/boat trip/);
  assert.deepEqual((await now()).card.length, 1);
  assert.match((await now()).card[0], /boat trip/, "a person may print it all the same");
  for (let i = 0; i < 6; i += 1) {
    const next = (await now()).rows.find(({ on, shut }) => !on && !shut);
    if (!next) break;
    await press(new RegExp(next.text.replace(/[^\w ]/g, ".")));
  }
  const full = await now();
  assert.ok(full.card.length <= 3 && full.rows.some(({ shut }) => shut), `${full.card.length} on the card`);
  assert.match(full.said, /no room for more/);
  assert.deepEqual(await page.evaluate(broken), []);
  assert.equal(await squareOf(), square, "the square is the same square");
  await press(/boat trip/);
  assert.equal((await now()).said, "");
  assert.deepEqual(page.said, []);
}
