// Every state of the page in all six languages, measured: names, contrast, type and touch size, nothing cut off.
// Then the order of the keyboard, less movement, the dark kitchen, and the marks the challenge's page check looks for.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { answered, endAfter, freshPage, launch, shut } from "./chrome.mjs";
import { inspect } from "./inspect.mjs";
import { makeAll, samples } from "./make.mjs";
import { serveReader } from "./serve.mjs";

const EVENING = "2027-01-10T20:05", LANGS = ["en", "ko", "es", "zh", "vi", "ru"];
/** @type {import("puppeteer-core").Browser} */ let browser;
/** @type {any} */ let server;
/** @type {Awaited<ReturnType<typeof makeAll>>} */ let inks;
/** @typedef {import("puppeteer-core").Page} Page */

before(async () => {
  endAfter(110000);
  inks = await makeAll();
  server = await serveReader(0, { files: samples() });
  browser = await launch();
});
after(async () => { await shut(browser); await server?.close(); });

const click = (/** @type {Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => /** @type {HTMLElement} */ (n).click());
const settle = (/** @type {Page} */ page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
/** Another sheet in the same page, as when a second one is scanned. @param {Page} page @param {string} ink */
async function open(page, ink) {
  await page.evaluate((text) => { document.body.dataset.view = "start"; location.hash = text; }, `#${inks[ink].text}`);
  await page.waitForFunction(() => document.body.dataset.view !== "start" && [...document.querySelectorAll("h1")].some((h) => h.checkVisibility()), { timeout: 30000 });
}

/** @type {[string, (page: Page) => Promise<any>][]} */
const STATES = [
  ["nothing open", async () => {}],
  ["damaged", (p) => open(p, "damaged")],
  ["changed", (p) => open(p, "changed")],
  ["newer", (p) => open(p, "newer")],
  ["unclear", (p) => open(p, "unclear")],
  ["past its date", (p) => open(p, "past")],
  ["unsigned", (p) => open(p, "unsigned")],
  ["a name slip", (p) => open(p, "slip")],
  ["the storm sheet", (p) => open(p, "storm")],
  ["a plain agent", (p) => open(p, "pizza")],
  ["the sheet", (p) => open(p, "going")],
  ["a line", (p) => click(p, ".line-row[data-line='7']")],
  ["an answer", async (p) => { await p.focus("#question"); await p.keyboard.sendCharacter("1.5 kg up since yesterday"); await p.keyboard.press("Enter"); await answered(p); }],
  ["the receipt", (p) => click(p, ".answer-more button[aria-expanded]")],
  ["the settings", async (p) => { await click(p, "#open-settings"); await p.waitForSelector("#settings[open]"); }],
];

for (const size of /** @type {("small" | "desk")[]} */ (["small", "desk"])) {
  test(`every state in every language, ${size}`, async () => {
    const { page, problems, close } = await freshPage(browser, { size, lang: "en", at: EVENING, calm: true });
    await page.goto(`${server.origin}/r/`);
    await page.waitForFunction(() => document.body.dataset.view === "empty");
    const wrong = /** @type {string[]} */ ([]);
    for (const [name, go] of STATES) {
      await go(page);
      for (const lang of LANGS) {
        // The language is changed the way a person does it, except behind an open dialog.
        const modal = await page.$("dialog[open]");
        if (!modal) await click(page, `#languages button:nth-child(${LANGS.indexOf(lang) + 1})`);
        for (const found of await page.evaluate(inspect)) wrong.push(`${name}, ${modal ? "ru" : lang}: ${found}`);
        if (modal) break;
      }
    }
    assert.deepEqual(wrong, []);
    assert.deepEqual(problems, []);
    await close();
  });
}

test("the dark kitchen keeps its contrast", async () => {
  const { page, close } = await freshPage(browser, { size: "phone", lang: "ko", at: EVENING, dark: true, calm: true });
  await page.goto(`${server.origin}/r/`);
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  const wrong = await page.evaluate(inspect);
  for (const ink of ["past", "pizza", "going"]) { await open(page, ink); wrong.push(...(await page.evaluate(inspect)).map((w) => `${ink}: ${w}`)); }
  await click(page, ".line-row[data-line='9']");
  wrong.push(...(await page.evaluate(inspect)));
  await click(page, "#open-settings");
  await page.waitForSelector("#settings[open]");
  wrong.push(...(await page.evaluate(inspect)));
  assert.deepEqual(wrong, []);
  await close();
});

test("the keyboard goes through the page in reading order, always in sight, never behind the dock", async () => {
  const { page, close } = await freshPage(browser, { size: "small", lang: "ru", at: EVENING, calm: true });
  await page.goto(`${server.origin}/r/#${inks.going.text}`);
  await page.waitForFunction(() => document.body.dataset.view === "sheet");
  const wrong = /** @type {string[]} */ ([]), stops = /** @type {string[]} */ ([]);
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const node = /** @type {HTMLElement} */ (document.activeElement), box = (node.matches(".slide") ? /** @type {Element} */ (node.firstElementChild) : node).getBoundingClientRect(), dock = document.querySelector(".dock"), top = dock?.getBoundingClientRect().top || innerHeight;
      const ring = getComputedStyle(node.matches(".slide") ? /** @type {Element} */ (node.firstElementChild) : node);
      return { name: node.id || node.getAttribute("aria-label") || node.textContent?.trim().slice(0, 30) || node.tagName, body: node === document.body, hidden: !dock?.contains(node) && (box.top >= top - 4 || box.bottom <= 4), ring: ring.outlineStyle !== "none" && parseFloat(ring.outlineWidth) >= 3 };
    });
    if (at.body) break;
    stops.push(at.name);
    if (at.hidden) wrong.push(`${at.name} is out of sight`);
    if (!at.ring) wrong.push(`${at.name} has no ring`);
  }
  assert.deepEqual(wrong, []);
  assert.ok(stops.indexOf("question") > stops.indexOf("open-settings"), stops.join(" > "));
  assert.equal(new Set(stops.slice(0, 6)).size, 6, "six languages first");
  await close();
});

test("with less movement nothing moves", async () => {
  const { page, close } = await freshPage(browser, { size: "phone", lang: "ko", at: EVENING, calm: true });
  await page.goto(`${server.origin}/r/#${inks.going.text}`);
  await page.waitForFunction(() => document.body.dataset.view === "sheet");
  await click(page, "#notes li:nth-child(3) button");
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => Number(a.effect?.getComputedTiming().endTime) > 1).map((a) => /** @type {any} */ (a).animationName || /** @type {any} */ (a).transitionProperty));
  await answered(page);
  await settle(page);
  assert.deepEqual(moving, []);
  await close();
});

test("the page check finds the message box, the settings and the key field, and a saved key leaves the box free", async () => {
  const { page, close } = await freshPage(browser, { size: "desk", lang: "en" });
  await page.goto(`${server.origin}/r/`);
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  for (const mark of ["input", "send"]) assert.equal((await page.$$(`[data-agent-check="${mark}"]`)).length, 1, mark);
  const button = await page.evaluateHandle(() => [...document.querySelectorAll("button")].find((b) => /model settings/i.test(b.textContent || "")));
  await /** @type {any} */ (button).click();
  await page.waitForSelector("#settings[open] [data-agent-check='key']");
  await page.type("[data-agent-check='key']", "sk-or-v1-0000000000000000");
  await page.click("[data-agent-check='key-save']");
  await page.waitForFunction(() => !document.querySelector("#settings[open]"), { timeout: 15000 });
  const free = await page.$eval("[data-agent-check='input']", (n) => { const b = n.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return top === n; });
  assert.equal(free, true, "nothing covers the message box");
  assert.equal(await page.evaluate(() => Object.entries({ ...localStorage }).some(([, v]) => v.includes("sk-or-v1-0000"))), true, "the key is kept on this device, as it says");
  await close();
});

test("a phone that is too old for our modules is told so in its language, and one that is not never is", async () => {
  for (const [lang, words] of /** @type {[string, RegExp][]} */ ([["ko", /^이 휴대폰은 오래되어/], ["fr", /^This phone is too old/]])) {
    const { page, close } = await freshPage(browser, { size: "small", lang });
    await page.setRequestInterception(true);
    page.on("request", (request) => (request.url().endsWith("/sheet/hear.js") ? request.respond({ contentType: "text/javascript", body: "const = 1;" }) : request.continue()));
    await page.goto(`${server.origin}/r/`);
    await page.waitForSelector(".too-old", { timeout: 30000 });
    assert.match(await page.evaluate(() => document.body.innerText.trim()), words);
    assert.equal(await page.evaluate(() => [...document.body.children].filter((n) => n.getClientRects().length).length), 1, "and nothing else is there that would not work");
    await close();
  }
  const { page, close } = await freshPage(browser, { size: "small", lang: "ko" });
  // Something else in the browser throws, once before our first module runs and once when all is well.
  await page.evaluateOnNewDocument(() => {
    const add = window.addEventListener;
    /** @type {any} */ (window).addEventListener = function (/** @type {any[]} */ ...given) { add.apply(this, /** @type {any} */ (given)); if (given[0] === "error") queueMicrotask(() => { /** @type {any} */ (window).early = document.body.dataset.runs === undefined; dispatchEvent(new ErrorEvent("error", { error: new SyntaxError("of an extension") })); }); };
  });
  await page.goto(`${server.origin}/r/`);
  await page.waitForFunction(() => document.body.dataset.view === "empty");
  assert.equal(await page.evaluate(() => /** @type {any} */ (window).early), true, "it threw before the reader had begun");
  await page.evaluate(() => { dispatchEvent(new ErrorEvent("error", { message: "Uncaught SyntaxError: later", error: new SyntaxError("later") })); });
  assert.equal(await page.$(".too-old"), null);
  await close();
});
