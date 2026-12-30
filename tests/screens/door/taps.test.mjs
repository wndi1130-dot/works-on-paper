// What a hand and a finger do on the door: a tap is not a drag, a drag frees the phone, the strip reaches both columns,
// everything that stays can be closed, and the settings stay open while somebody writes in them.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch, shut } from "../reader/chrome.mjs";
import { answered, late, missing, press, shows, site, visit, wait } from "./browser.mjs";

/** @type {Awaited<ReturnType<typeof site>>} */ let here;
/** @type {import("puppeteer-core").Browser} */ let browser;
const DESK = { width: 1440, height: 900 }, STILL = { ...DESK, calm: true }, HAND = { width: 390, height: 844 };
const options = { skip: missing, timeout: 50000 };

before(async () => { if (missing) return; here = await site(); browser = await launch(here.args); });
after(async () => { await shut(browser); await here?.close(); });

const text = (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => /** @type {HTMLElement} */ (n).innerText.replace(/[\u2060]/g, "").replace(/\u00a0/g, " "));
const middle = (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => { const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
/** The sheet's line in Korean, as the reader says it. @param {import("puppeteer-core").Page} page @param {number} n */
const said = (page, n) => page.evaluate(async (i) => {
  const [{ say }, { readSheet }] = await Promise.all([import(/** @type {any} */ ("/sheet/lines.js")), import(/** @type {any} */ ("/sheet/sheet.js"))]);
  return say(readSheet(await (await fetch("/take_home_sheet.network.json")).json()).lines.find((/** @type {any} */ l) => l.n === i), "ko").text;
}, n);

test("a tap on the phone or on a language does not stop what the phone is doing", options, async () => {
  const { page, problems, close } = await visit(browser, DESK);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "camera panel", 25000); // what was read stands there for two seconds, then the phone goes on by itself
  const es = await middle(page, "#tongues button:nth-child(3)");
  await page.mouse.click(es.x, es.y);
  await shows(page, "lens", 6000);
  assert.equal(await page.$eval("#lens-host .lens", (n) => n.getAttribute("lang")), "es");
  await wait(700);
  // On its way to the square the phone is tapped, and reads all the same.
  await page.focus("#grip"); await page.keyboard.press("s");
  await wait(120);
  const phone = await middle(page, "#phone");
  await page.mouse.click(phone.x, phone.y);
  await shows(page, "camera panel", 6000);
  await shows(page, "lens", 6000);
  assert.deepEqual(problems, []);
  await close();
});

test("a phone that was sent to a column is free again when a hand drags it", options, async () => {
  const { page, close } = await visit(browser, STILL);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await page.focus("#grip");
  for (let i = 0; i < 13; i++) await page.keyboard.press("k");
  for (let i = 0; i < 6; i++) await page.keyboard.press("j");
  const side = () => page.$eval("#lens-host .lens", (n) => /** @type {HTMLElement} */ (n).dataset.side);
  assert.equal(await side(), "left", "line 7 is in the left column");
  const at = await middle(page, "#phone");
  for (const [by, wanted] of /** @type {[number, string][]} */ ([[170, "right"], [-300, "left"]])) {
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(at.x + by, at.y, { steps: 5 });
    await wait(80);
    assert.equal(await side(), wanted);
    await page.mouse.up();
    at.x += by;
  }
  await close();
});

test("whatever stays in the phone can be closed", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  const shut = async (/** @type {RegExp} */ what) => {
    assert.match(await text(page, "#panel"), what);
    await page.click("#panel .panel-close");
    assert.equal(await page.$eval("#panel", (n) => /** @type {HTMLElement} */ (n).hidden), true);
  };
  await press(page, ".corner"); await page.waitForSelector("#panel h2"); await shut(/이 안내문에는 이름이 없습니다/);
  await press(page, ".corner"); await page.waitForSelector("#panel h2"); await shut(/Han-jun Park/);
  // Held over the square by hand, the phone stays there with what it read.
  const square = await page.$eval("[data-place=front] .print", (n) => { const b = n.getBoundingClientRect(); return { x: b.x + b.width * 0.781, y: b.y + b.height * 0.802 }; });
  const at = await middle(page, "#phone");
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move(square.x, square.y - 20, { steps: 5 }); await page.mouse.up();
  await page.waitForSelector("#panel .facts"); await shut(/Marrow Point General/);
  await shows(page, "lens");
  // A note over the square.
  const note = await middle(page, ".note:nth-child(3)");
  await page.mouse.move(note.x, note.y); await page.mouse.down(); await page.mouse.move(square.x, square.y, { steps: 5 }); await page.mouse.up();
  await page.waitForFunction(() => /Covered/.test(document.querySelector("#how")?.textContent || "")); await shut(/사진에서 QR 코드를 찾지 못했습니다/);
  assert.deepEqual(problems, []);
  await close();
});

test("on a real phone a question that comes while the strip reads gets the whole width, and a way out", options, async () => {
  const { page, problems, close } = await visit(browser, HAND);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  const go = here.hold();
  try {
    await page.focus("#grip"); await page.keyboard.press("s");
    await press(page, ".note:nth-child(2)");
    await page.waitForSelector("#panel .waiting");
    assert.deepEqual(await page.$eval("#panel", (n) => [n.parentElement?.id, Boolean(n.querySelector(".panel-close"))]), ["rise", true]);
  } finally { go(); }
  await answered(page);
  assert.deepEqual(problems, []);
  await close();
});

test("the strip shows the line that is meant, in both columns, and says that line", options, async () => {
  const { page, problems, close } = await visit(browser, HAND);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await wait(700);
  const shown = () => page.$eval("#lens-host .n [aria-hidden]", (n) => Number(n.textContent));
  await page.focus("#grip");
  for (let i = 0; i < 13; i++) await page.keyboard.press("k");
  await wait(700);
  await page.keyboard.press("j");
  assert.equal(await text(page, "#live"), `2. ${await said(page, 2)}`);
  // Pressed quickly, J still goes line by line, and the strip ends on the last one.
  for (let n = 3; n <= 10; n++) { await page.keyboard.press("j"); assert.match(await text(page, "#live"), new RegExp(`^${n}\\. `)); }
  await wait(800);
  assert.equal(await shown(), 10);
  // Lines 6 to 8 stand beside 9 and 10. A thumb stays on its side of the screen, so whichever side that is, moving down comes to all of them.
  const strip = await middle(page, "#phone"), unit = (HAND.width - 12) / 8.5;
  for (const x of [90, 300]) {
    const now = await middle(page, "#phone"), top = now.y - ((await page.evaluate(() => { const b = /** @type {HTMLElement} */ (document.querySelector("#phone")).getBoundingClientRect(), p = /** @type {HTMLElement} */ (document.querySelector("[data-place=front]")).getBoundingClientRect(); return (b.y + b.height / 2 - p.y); }))) + 5.75 * unit;
    await page.touchscreen.touchStart(x, now.y);
    const seen = /** @type {Set<number>} */ (new Set());
    await page.touchscreen.touchMove(x, now.y - 12);
    for (let i = 0; i <= 14; i++) { await page.touchscreen.touchMove(x, top + (i / 14) * 0.86 * unit); await wait(40); seen.add(await shown()); }
    await page.touchscreen.touchEnd();
    assert.deepEqual([...seen].sort((a, b) => a - b), [6, 7, 8, 9, 10], `the finger is at ${x}`);
  }
  // The line can be reached and pressed with the keys, and what opens can be closed with them.
  assert.ok(strip.y > 0);
  await page.focus("#grip"); await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest(".strip-line .answer-line"))), true, "Tab reaches the line");
  const before = await shown();
  await page.keyboard.press("k"); await wait(700);
  assert.notEqual(await shown(), before);
  assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest(".strip-line .answer-line"))), true, "the focus goes along to the next line");
  await page.keyboard.press("Enter");
  await page.waitForSelector("#panel .answer-line");
  await page.keyboard.press("Escape");
  assert.equal(await page.$eval("#panel", (n) => /** @type {HTMLElement} */ (n).hidden), true);
  assert.deepEqual(problems, []);
  await close();
});

test("a sheet that is past its date says which date", options, async () => {
  const { page, close } = await visit(browser, STILL);
  await page.evaluateOnNewDocument(() => { const ahead = new Date(2027, 4, 1).getTime() - Date.now(), Real = Date; window.Date = /** @type {any} */ (class extends Real { constructor(/** @type {any[]} */ ...given) { if (given.length) super(.../** @type {[any]} */ (given)); else super(Real.now() + ahead); } static now() { return Real.now() + ahead; } }); });
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "camera panel", 25000);
  assert.match(await text(page, "#panel"), /이 안내문은 2027년 4월 8일까지 유효했습니다/);
  await close();
});

test("a good sheet wins over a square that is refused, and so does a name", options, async () => {
  const { page, close } = await visit(browser, STILL);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  const kinds = await page.evaluate(async () => {
    const [{ readPicture }, { makeCode }] = await Promise.all([import(/** @type {any} */ ("/door/look.js")), import(/** @type {any} */ ("/ink/code.js"))]);
    const print = /** @type {HTMLImageElement} */ (document.querySelector("[data-paper=take_home_sheet] .print")), out = [];
    const { size, modules } = makeCode("https://example.org/", "MENU", 10);
    // The part of the page with the sheet's square, and the one with the name, each beside a square of somebody else. The larger one is read first.
    for (const [x, y, side, other] of [[1040, 1475, 580, 900], [1040, 1475, 580, 400], [1395, 60, 240, 500], [1395, 60, 240, 200]]) {
      const canvas = new OffscreenCanvas(1700, 1000), pen = /** @type {any} */ (canvas.getContext("2d"));
      pen.fillStyle = "#fff"; pen.fillRect(0, 0, 1700, 1000);
      pen.drawImage(print, x, y, side, side, 40, 40, side, side);
      pen.fillStyle = "#000";
      const one = Math.floor(other / (size + 8));
      for (let i = 0; i < size * size; i++) if (modules[i]) pen.fillRect(760 + (4 + (i % size)) * one, 40 + (4 + Math.floor(i / size)) * one, one, one);
      const seen = await readPicture(await createImageBitmap(canvas));
      out.push([seen.kind, ...(seen.others ?? []).map((/** @type {any} */ o) => o.kind)].join(" "));
    }
    return out;
  });
  assert.deepEqual(kinds.map((k) => k.split(" ")[0]), ["opened", "opened", "slip", "slip"], JSON.stringify(kinds));
  await close();
});

test("the settings open once however often they are pressed, and stay open while a key is selected", options, async () => {
  const { page, problems, close } = await visit(browser, STILL), go = await late(page, /ui\/settings\.js/);
  await page.goto(here.url, { waitUntil: "domcontentloaded" });
  await shows(page, "lens", 25000);
  await press(page, "#open-settings"); await press(page, "#open-settings");
  go();
  await page.waitForSelector("#settings[open] [data-agent-check=key]");
  await wait(300);
  assert.deepEqual(problems, []);
  await page.type("[data-agent-check=key]", "sk-or-v1-0000000000000000");
  const box = await page.$eval("#settings", (n) => { const b = n.getBoundingClientRect(); return { x: b.x, y: b.y, r: b.right, b: b.bottom }; }), key = await middle(page, "[data-agent-check=key]");
  const open = () => page.$eval("#settings", (n) => /** @type {HTMLDialogElement} */ (n).open);
  await page.mouse.move(key.x, key.y); await page.mouse.down(); await page.mouse.move(box.x - 120, key.y, { steps: 5 }); await page.mouse.up();
  assert.equal(await open(), true, "a selection that ends outside");
  await page.mouse.click(box.x + 6, box.b - 6);
  assert.equal(await open(), true, "a press on the edge of the sheet itself");
  await page.mouse.click(box.x - 60, box.y + 60);
  assert.equal(await open(), false, "a press beside it");
  await close();
});
