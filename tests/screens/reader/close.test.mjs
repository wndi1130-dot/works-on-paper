// What is put away stays away, and nothing that comes late replaces what a person has opened since.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { answered, endAfter, freshPage, launch, shut } from "./chrome.mjs";
import { makeAll, samples } from "./make.mjs";
import { does, says, serveReader } from "./serve.mjs";

const EVENING = "2027-01-10T20:05";
/** @type {import("puppeteer-core").Browser} */ let browser;
/** @type {any} */ let server;
/** @type {Awaited<ReturnType<typeof makeAll>>} */ let inks;
/** @typedef {import("puppeteer-core").Page} Page */

before(async () => {
  endAfter(170000);
  inks = await makeAll();
  server = await serveReader(0, { files: samples(), script: [] });
  browser = await launch();
});
after(async () => { await shut(browser); await server?.close(); });

/** @param {string} ink @param {string} view @param {any} [options] */
async function visit(ink, view, options = {}) {
  const phone = await freshPage(browser, { size: "phone", lang: "en", at: EVENING, ...options });
  await phone.page.goto(`${server.origin}/r/#${inks[ink].text}`);
  await phone.page.waitForFunction((/** @type {string} */ want) => document.body.dataset.view === want, { timeout: 36000 }, view);
  if (view === "sheet") await phone.page.waitForSelector(".line-row", { timeout: 24000 }); // the list comes after the paper
  return phone;
}
/** @param {Page} page @param {string} text */
async function type(page, text) {
  await page.focus("#question");
  await page.keyboard.sendCharacter(text);
  await page.keyboard.press("Enter");
}
const hidden = (/** @type {Page} */ page) => page.$eval("#rise", (r) => /** @type {HTMLElement} */ (r).hidden);
const focused = (/** @type {Page} */ page) => page.evaluate(() => { const at = /** @type {HTMLElement} */ (document.activeElement); return at.id || at.className || at.tagName; });
const pause = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));
/** Wait until something has stopped moving: the panel grows while the agents come in. @param {Page} page @param {string} what */
const still = (page, what) => page.waitForFunction((/** @type {string} */ at) => { const it = /** @type {any} */ (document.querySelector(at)), y = it.getBoundingClientRect().y, same = it.wasAt === y; it.wasAt = y; return same; }, { polling: 150, timeout: 9000 }, what);

for (const [how, putAway] of /** @type {[string, (page: Page) => Promise<any>][]} */ ([["Escape", (page) => page.keyboard.press("Escape")], ["the close button", async (page) => { await still(page, ".rise-close"); await page.click(".rise-close"); }]])) {
  test(`a question put away with ${how} does not come back with its answer`, async () => {
    server.play([says("[9]", 1500)]);
    const { page, problems, close } = await visit("going", "sheet");
    await type(page, "Can she have soup?");
    await page.waitForSelector("#rise:not([hidden]) .working", { timeout: 24000 });
    await putAway(page);
    assert.equal(await hidden(page), true);
    await pause(2200);
    assert.equal(await hidden(page), true, "the answer came late and stays away");
    assert.equal(await page.$$eval(".marked", (all) => all.length), 0, "no line is marked");
    assert.deepEqual(problems, []);
    await close();
  });
}

test("the close button works when the answer comes while a finger is on it", async () => {
  server.play([says("[9]", 1200)]);
  const { page, problems, close } = await visit("going", "sheet");
  await type(page, "Can she have soup?");
  await page.waitForSelector("#rise:not([hidden]) .working", { timeout: 24000 });
  await still(page, ".rise-close");
  const { x, y } = await page.$eval(".rise-close", (b) => { const r = b.getBoundingClientRect(); /** @type {any} */ (globalThis).pressed = b; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(x, y); await page.mouse.down();
  await answered(page, 12000);
  assert.equal(await page.evaluate(() => document.querySelector(".rise-close") === /** @type {any} */ (globalThis).pressed), true, "it is the same button");
  const now = await page.$eval(".rise-close", (b) => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.move(now.x, now.y); await page.mouse.up(); // a finger covers the few pixels that the panel grew
  assert.equal(await hidden(page), true);
  assert.deepEqual(problems, []);
  await close();
});

test("a line opened with the keyboard leads to its call button, and back", async () => {
  const { page, close } = await visit("going", "sheet", { size: "desk" });
  const line = "9"; // weight up: call Ward 5 West
  await page.focus(`.line-row[data-line="${line}"]`);
  await page.keyboard.press("Enter");
  assert.equal(await focused(page), "rise", "the focus goes along");
  for (let i = 0; i < 6 && !(await page.evaluate(() => document.activeElement?.matches("#rise a[href^='tel:']"))); i++) await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("href")), "tel:5550142", "Tab reaches the call button");
  await page.keyboard.press("Escape");
  assert.equal(await hidden(page), true);
  assert.equal(await page.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).dataset.line), line, "back at the line");
  // With a pointer the focus stays where it is.
  await page.click(`.line-row[data-line="${line}"]`);
  assert.equal(await hidden(page), false);
  assert.notEqual(await focused(page), "rise");
  await close();
});

test("a talk with a plain agent goes on when the language changes in the middle of it", async () => {
  server.play([says("Yes, it has **no meat**.", 1500)]);
  const { page, close } = await visit("pizza", "agent");
  await type(page, "Is the margherita vegetarian?");
  await page.waitForSelector(".thinking", { timeout: 24000 });
  await page.$eval("#languages button:nth-child(2)", (b) => /** @type {HTMLElement} */ (b).click()); // the page may be scrolling
  await page.waitForFunction(() => /no meat/.test(document.querySelector(".thread")?.textContent || ""), { timeout: 24000 });
  assert.match(await page.$eval(".thread", (t) => t.textContent || ""), /Is the margherita vegetarian\?/);
  await page.$eval("#languages button:nth-child(1)", (b) => /** @type {HTMLElement} */ (b).click()); // the page may be scrolling
  assert.match(await page.$eval(".thread", (t) => t.textContent || ""), /no meat/, "and what was said stays");
  await close();
});

test("a picture that takes long does not replace the sheet that was opened meanwhile", async () => {
  const { page, close } = await visit("going", "sheet");
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas"); canvas.width = 3000; canvas.height = 4000;
    const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    for (let i = 0; i < 4000; i++) { pen.fillStyle = i % 2 ? "#888" : "#ddd"; pen.fillRect((i * 97) % 3000, (i * 211) % 4000, 40, 26); }
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png")), data = new DataTransfer();
    data.items.add(new File([/** @type {Blob} */ (blob)], "wall.png", { type: "image/png" }));
    dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
  });
  await page.evaluate((text) => { location.hash = text; }, `#${inks.storm.text}`);
  await page.waitForFunction(() => /storm/i.test(document.title), { timeout: 36000 });
  await page.waitForFunction(() => !("busy" in document.body.dataset), { timeout: 60000 });
  assert.equal(await page.evaluate(() => document.body.dataset.view), "sheet", "no word about a picture nobody waits for");
  assert.match(await page.title(), /storm/i);
  await close();
});

test("the page stays where it is while somebody types", async () => {
  const { page, problems, close } = await visit("going", "sheet");
  const top = () => page.evaluate(() => Math.round(scrollY));
  for (const from of [0, 300]) {
    await page.evaluate((y) => { /** @type {HTMLElement} */ (document.activeElement).blur(); scrollTo({ top: y, behavior: "instant" }); }, from);
    await page.tap("#question");
    await page.keyboard.type("He gained 4 lb");
    await pause(700);
    assert.equal(await top(), from);
  }
  assert.deepEqual(problems, []);
  await close();
});

test("what is pasted while typing stays in its box, an address opens its sheet", async () => {
  const { page, close } = await visit("going", "sheet");
  /** @param {string} selector @param {string} text @returns {Promise<boolean>} was it taken? */
  const paste = (selector, text) => page.$eval(selector, (node, words) => {
    const data = new DataTransfer(); data.setData("text", words);
    return !node.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  assert.equal(await paste("#question", "RX-2027-0108-004210"), false);
  assert.equal(await page.evaluate(() => document.body.dataset.view), "sheet");
  await page.click("#open-settings");
  await page.waitForSelector("#settings[open] [data-agent-check='key']");
  assert.equal(await paste("[data-agent-check='key']", "0123456789ABCDEF0123456789ABCDEF0"), false);
  await page.keyboard.press("Escape");
  assert.equal(await paste("#question", `https://works-on-paper.vercel.app/r/#${inks.storm.text}`), true);
  await page.waitForFunction(() => /storm/i.test(document.title), { timeout: 36000 });
  await close();
});

test("the settings are whole, however fast somebody is", async () => {
  const { page, problems, close } = await visit("going", "sheet");
  await page.evaluate(() => {
    const settings = /** @type {HTMLElement} */ (document.querySelector("#open-settings"));
    /** @type {HTMLElement} */ (document.querySelector("#languages button:nth-child(3)")).click();
    settings.click(); settings.click();
    /** @type {HTMLElement} */ (document.querySelector("#languages button:nth-child(6)")).click();
  });
  await page.waitForSelector("#settings[open] #settings-head", { timeout: 24000 });
  assert.equal(await page.$eval("#settings-head", (h) => h.textContent), await page.$eval("#open-settings", (b) => b.textContent), "in the language chosen last");
  assert.deepEqual(problems, []);
  await close();
});

test("the arrow keys pass by the choice that needs a key, and leaving without one changes nothing", async () => {
  const { page, close } = await visit("going", "sheet", { size: "desk" });
  await page.click("#open-settings");
  await page.waitForSelector("#settings[open] input[value='site']:checked");
  const at = () => page.evaluate(() => { const now = /** @type {HTMLInputElement} */ (document.activeElement); return `${now.type} ${now.value}`; });
  await page.focus("#settings input[value='site']");
  await page.keyboard.press("ArrowDown");
  assert.equal(await at(), "radio own", "the focus stays in the list");
  assert.match(await page.$eval(".settings-said", (p) => p.textContent || ""), /key/);
  await page.keyboard.press("ArrowDown");
  assert.equal(await at(), "radio none"); // the model of the device is not there, so it is passed over
  await page.keyboard.press("ArrowUp"); await page.keyboard.press("ArrowUp");
  assert.equal(await at(), "radio site");
  await page.click("#settings input[value='own']");
  assert.equal(await at(), "password ", "with a pointer the field is next");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#settings[open]"));
  await page.waitForSelector("#settings input[value='site']:checked", { timeout: 9000 });
  await close();
});

test("a card for a question that was already stopped is not shown; a line that can be tapped is a button too", async () => {
  const { page, close } = await visit("going", "sheet");
  const got = await page.evaluate(async () => {
    const [{ askConfirm, askConsent }, { lineView }] = await Promise.all([import(/** @type {string} */ ("/ui/dialogs.js")), import(/** @type {string} */ ("/ui/answer.js"))]), signal = AbortSignal.abort();
    const no = [await askConfirm([{ action: "x" }], { lang: "en", sheet: null, signal }), await askConsent({ peerOrigin: "https://a.example", signal }, { lang: "en", sheet: null })];
    let taps = 0;
    const row = lineView({ n: 3, type: "note", text: "Note: hello." }, "en", { onLine: () => { taps++; } });
    document.body.append(row);
    row.querySelector("button").click();
    const plain = lineView({ n: 3, type: "note", text: "Note: hello." }, "en").querySelector("button");
    return { no, taps, plain, dialogs: document.querySelectorAll("dialog.question").length };
  });
  assert.deepEqual(got, { no: [false, "decline"], taps: 1, plain: null, dialogs: 0 });
  await close();
});

test("a question taken back before the engine is there is never put", async () => {
  server.play([does("limit_watch", { request: "x" }), says("[9]")]);
  const { page, close } = await visit("going", "sheet");
  const before = server.asked.filter((/** @type {string} */ path) => path.startsWith("api/llm")).length;
  await page.evaluate(() => {
    const box = /** @type {HTMLTextAreaElement} */ (document.querySelector("#question")); box.value = "Can she have soup?";
    /** @type {HTMLFormElement} */ (document.querySelector("#ask")).requestSubmit();
    /** @type {HTMLElement} */ (document.querySelector(".line-row[data-line='2']")).click();
  });
  await page.waitForSelector("#rise:not([hidden]) .answer-line[data-line='2']", { timeout: 15000 });
  await pause(1200);
  assert.ok(await page.$("#rise .answer-line[data-line='2']"), "the line that was tapped stays");
  assert.equal(server.asked.filter((/** @type {string} */ path) => path.startsWith("api/llm")).length - before <= 1, true, "no question went to the model"); // one may be the look whether the site has a model
  await answered(page, 200).catch(() => {});
  await close();
});

test("a sheet that is closed before the engine was fetched for it leaves no error behind", async () => {
  const phone = await freshPage(browser, { size: "phone", lang: "en", at: EVENING }), { page, problems, close } = phone;
  // What waits for a quiet moment is held back until the sheet is gone.
  await page.evaluateOnNewDocument(() => { const held = /** @type {any[]} */ ([]); Object.assign(globalThis, { requestIdleCallback: (/** @type {any} */ work) => held.push(work), quietNow: () => held.splice(0).forEach((work) => work({ didTimeout: false, timeRemaining: () => 9 })) }); });
  await page.goto(`${server.origin}/r/#${inks.going.text}`);
  await page.waitForFunction(() => document.body.dataset.view === "sheet", { timeout: 36000 });
  await pause(600);
  await page.evaluate(() => /** @type {HTMLElement} */ ([...document.querySelectorAll("#view button.text-button")].at(-1)).click());
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  await page.evaluate(() => /** @type {any} */ (globalThis).quietNow());
  await pause(900);
  assert.deepEqual(problems, []);
  await close();
});

test("the settings open after the network was gone for a moment", async () => {
  const { page, close } = await freshPage(browser, { size: "phone", lang: "en", at: EVENING });
  let gone = true;
  await page.setBypassServiceWorker(true); // on a slow computer its offline copy is ready first, and then nothing is gone
  await page.setRequestInterception(true);
  page.on("request", (request) => (gone && request.url().endsWith("/reader/models.js") ? request.abort("internetdisconnected") : request.continue()));
  await page.goto(`${server.origin}/r/`);
  await page.waitForSelector("#open-settings");
  await page.click("#open-settings"); await pause(1500);
  assert.equal(await page.$("dialog#settings[open]"), null);
  gone = false;
  await page.click("#open-settings");
  await page.waitForSelector("dialog#settings[open]", { timeout: 9000 });
  await close();
});
