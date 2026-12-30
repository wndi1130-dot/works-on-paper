// Seen on the door: a mouse press on a line of the phone did nothing, the keyboard's place on the name corner could not be seen,
// and an answer without a verdict was read out together with its buttons.
import assert from "node:assert/strict";
import test from "node:test";
import { DESK, rest, seen } from "../seen.mjs";

test("a line under the mouse, the corner under the keyboard, an answer in the ear", { timeout: 120000 }, (t) => seen(async ({ open }) => {
  const page = await open("/", DESK);
  await page.waitForFunction(() => document.querySelector("#phone")?.getAttribute("data-shows") === "lens" && document.querySelector('.lens-row[data-n="2"]'));
  await rest(300);
  const middle = () => page.$eval('.lens-row[data-n="2"] .said', (n) => { const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const closed = () => page.$eval("#panel", (n) => /** @type {HTMLElement} */ (n).hidden);

  await t.test("the mouse opens the line", async () => {
    const { x, y } = await middle();
    await page.mouse.click(x, y);
    await rest(300);
    assert.equal(await closed(), false, "nothing rose");
    assert.equal(await page.$eval("#panel .answer-line", (n) => n.getAttribute("data-line")), "2");
    await page.keyboard.press("Escape");
  });

  await t.test("a drag that begins on a line still moves the phone, and opens nothing", async () => {
    const { x, y } = await middle(), left = () => page.$eval("#phone", (n) => Math.round(n.getBoundingClientRect().left)), before = await left();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 4 });
    await page.mouse.up();
    await rest(200);
    assert.equal(await left(), before - 60);
    assert.equal(await closed(), true);
  });

  await t.test("the corner has a ring", async () => {
    await page.focus("#open-settings");
    await page.keyboard.press("Tab");
    const box = await page.$eval(".corner", (n) => { if (n !== document.activeElement) throw new Error("the corner is not the next stop"); const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: 6 }; });
    const picture = await page.screenshot({ clip: box, encoding: "base64" });
    // The pen's blue along the upper edge, where the phone does not lie.
    const blue = await page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))])), canvas = new OffscreenCanvas(bitmap.width, bitmap.height), g = /** @type {any} */ (canvas.getContext("2d"));
      g.drawImage(bitmap, 0, 0);
      const { data: dots } = g.getImageData(0, 0, bitmap.width, bitmap.height);
      let n = 0;
      for (let i = 0; i < dots.length; i += 4) if (Math.abs(dots[i] - 31) + Math.abs(dots[i + 1] - 70) + Math.abs(dots[i + 2] - 200) < 40) n++;
      return n / bitmap.width;
    }, picture);
    assert.ok(blue >= 2, `${blue.toFixed(2)} rows of blue at the upper edge`);
  });

  await t.test("the answer is said without its buttons", async () => {
    await page.evaluate(() => { document.querySelector("#live")?.replaceChildren(); /** @type {HTMLElement} */ (document.querySelector("#notes .note:nth-child(2)")).click(); });
    await page.waitForFunction(() => document.querySelector("#panel .answer") && !document.querySelector("#panel .waiting") && document.querySelector("#live")?.textContent);
    const { said, lines, buttons } = await page.evaluate(() => ({
      said: document.querySelector("#live")?.textContent ?? "", lines: [...document.querySelectorAll("#panel .answer-line .text")].map((n) => n.textContent ?? ""),
      buttons: [...document.querySelectorAll("#panel .answer a, #panel .answer > button")].map((n) => n.textContent ?? ""),
    }));
    // A number and its unit are kept together on the screen with signs that nobody hears.
    const plain = (/** @type {string} */ text) => text.replaceAll("\u00a0", " ").replaceAll("\u2060", "");
    assert.ok(lines.length && buttons.length, "this answer has a line and a button");
    for (const line of lines) assert.ok(plain(said).includes(plain(line)), said);
    for (const name of buttons) assert.ok(!plain(said).includes(plain(name)), `“${name}” is read out: ${said}`);
  });

  await t.test("the number of a line stands in one row, 13 too", async () => {
    await page.click("#tongues button:first-child");
    await page.focus("#question");
    await page.keyboard.type("Who do I call with a question at night?");
    await page.click("#ask .send");
    await page.waitForFunction(() => document.querySelector('#panel .answer-line[data-line="13"]') && !document.querySelector("#panel .waiting"));
    const air = await page.$eval('#panel .answer-line[data-line="13"]', (row) => { const right = (/** @type {Element | null} */ of) => { const words = document.createRange(); words.selectNodeContents(/** @type {Element} */ (of)); return words.getBoundingClientRect(); }; return right(row.querySelector(".text")).left - right(row.querySelector(".n [aria-hidden]")).right; });
    assert.ok(air >= 4, `"13" stands ${air} px from its line`);
    const rows = await page.$eval('#panel .answer-line[data-line="13"] .n [aria-hidden]', (n) => { const words = document.createRange(); words.selectNodeContents(n); return new Set([...words.getClientRects()].map((r) => Math.round(r.top))).size; });
    assert.equal(rows, 1, `the number stands in ${rows} rows`);
  });
}));
