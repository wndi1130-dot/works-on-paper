// The press in a real Chrome, from the note to the reader, by keyboard alone and with no model.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import test from "node:test";
import { SIZES, withBrowser } from "./browser.mjs";
import { pages, ready, rows, shown, square, strayInk, tabTo, text } from "./page-tools.mjs";
import { start } from "./server.mjs";

mkdirSync(new URL("./shots/", import.meta.url), { recursive: true });

test("from the note to the reader with no model, by keyboard alone", { timeout: 58000 }, async () => {
  const server = await start();
  try { await withBrowser(server.origin, ({ open }) => byKeyboard(open)); } finally { await server.close(); }
});

/** With no model at all, from the note to the reader, and the mouse is never touched. */
async function byKeyboard(open) {
  const page = await open("/press/", SIZES.middle);
  assert.equal(await shown(page, "#turn"), false, "no button for a clerk that is not there");
  await tabTo(page, "#by-hand");
  await page.keyboard.press("Enter");
  assert.deepEqual((await rows(page)).map((r) => r.state), Array(13).fill("open"), "nothing is ticked for a person");
  for (let i = 0; i < 13; i += 1) {
    await tabTo(page, '[data-part="tick"]:not(:checked)');
    await page.keyboard.press("Space");
  }
  assert.ok((await rows(page)).every((r) => r.state === "ticked"));
  await tabTo(page, "#press");
  await page.keyboard.press("Enter");
  assert.match(await text(page, "dialog[open]"), /Paper cannot be recalled/);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog[open]"));
  assert.equal(await shown(page, "#after"), false, "Escape presses nothing");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "press", "and the focus is back");
  await page.keyboard.press("Enter");
  await tabTo(page, "dialog[open] .button");
  await page.keyboard.press("Enter");
  await ready(page);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "ready-title");
  const first = await square(page);
  assert.match(String(first.number), /^[a-z2-7]{4}( [a-z2-7]{4}){3}$/);
  assert.match(await text(page, "#after"), /practice key. No hospital has listed it/);

  // On paper: the sheet, and one page of it.
  await page.emulateMediaType("print");
  assert.deepEqual(await strayInk(page), []);
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pages(pdf), 1);
  writeFileSync(new URL("./shots/press-print.pdf", import.meta.url), pdf);
  await page.emulateMediaType("screen");

  // The saved picture holds the same square.
  const picture = await page.evaluate(async () => {
    const { pictureOf } = await import("/press/picture.js");
    const { readCodes } = await import("/scan/scan.js");
    const { canvas, blob } = await pictureOf(document.querySelector("#paper .paper"));
    const [seen] = await readCodes(canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height), { max: 1 });
    const url = canvas.toDataURL("image/png");
    return { width: canvas.width, height: canvas.height, size: blob.size, seen: seen?.text ?? "", png: url.slice(url.indexOf(",") + 1) };
  });
  assert.deepEqual([picture.width, picture.height], [2550, 3300]);
  assert.equal(picture.seen.split("#").pop(), String(first.link).split("#").pop());
  writeFileSync(new URL("./shots/press-picture.png", import.meta.url), Buffer.from(picture.png, "base64"));

  // One character of one line, and it is another sheet.
  await tabTo(page, '.row:nth-child(7) [data-part="tick"]', { back: true });
  await tabTo(page, '.row:nth-child(7) [data-part="edit"]');
  await page.keyboard.press("Enter");
  assert.deepEqual(await page.evaluate(() => {
    const row = /** @type {HTMLElement} */ (document.activeElement?.closest(".row"));
    return [document.activeElement, row.querySelector(".mend .button")].map((n) => { const r = /** @type {Element} */ (n).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === n; });
  }), [true, true], "the field and its button are both in sight, with nothing over them");
  await page.keyboard.press("End");
  await page.evaluate(() => { const f = document.activeElement; const at = f.value.indexOf("2,000"); f.setSelectionRange(at, at + 1); });
  await page.keyboard.type("1");
  // The table is drawn again while a line is being mended, here for a tick on another one. What was typed stays, and so does the caret.
  const typed = () => page.evaluate(() => { const field = /** @type {HTMLTextAreaElement} */ (document.activeElement); return [field.value, field.selectionStart, field.selectionEnd]; }), before = await typed();
  assert.match(String(before[0]), /1,000 mg/);
  for (let i = 0; i < 2; i++) await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('.row:nth-child(3) [data-part="tick"]')).click());
  assert.deepEqual(await typed(), before);
  await page.keyboard.press("Enter");
  assert.equal(await shown(page, "#after"), false, "the square comes off");
  assert.equal(await page.$("#paper .code"), null);
  const seven = (await rows(page))[6];
  assert.deepEqual(seven, { text: "Sodium: no more than 1,000 mg a day.", state: "open" });
  await page.keyboard.press("Space"); // the focus went back to the tick of this line
  assert.equal((await rows(page))[6].state, "ticked");
  await tabTo(page, "#press");
  await page.keyboard.press("Enter");
  await tabTo(page, "dialog[open] .button");
  await page.keyboard.press("Enter");
  await ready(page);
  const second = await square(page);
  assert.notEqual(second.number, first.number);
  assert.notEqual(second.path, first.path);

  await tabTo(page, "#after a");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.pathname === "/r/" && document.body.innerText.includes("Furosemide 40 mg"), { timeout: 15000 });
  assert.match(await page.evaluate(() => document.body.innerText), /1,000 mg/);
  assert.deepEqual(page.said, []);
}
