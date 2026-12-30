// The lower door when somebody does not come by from top to bottom, types something else, or was offline for a moment.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch, shut } from "../reader/chrome.mjs";
import { late, missing, press, shows, site, visit, wait } from "./browser.mjs";

/** @type {Awaited<ReturnType<typeof site>>} */ let here;
/** @type {import("puppeteer-core").Browser} */ let browser;
const STILL = { width: 1440, height: 900, calm: true };
const options = { skip: missing, timeout: 50000 };

before(async () => { if (missing) return; here = await site(); browser = await launch(here.args); });
after(async () => { await shut(browser); await here?.close(); });

const text = (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => /** @type {HTMLElement} */ (n).innerText.replace(/[\u2060]/g, "").replace(/\u00a0/g, " "));
/** Go straight to a part of the lower door, as the End key and a quick wheel do. @param {import("puppeteer-core").Page} page @param {string} part */
async function jump(page, part) {
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await page.waitForSelector(part);
  await page.$eval(part, (n) => n.scrollIntoView({ behavior: "instant", block: "start" }));
  await wait(300);
  assert.equal(await page.$eval(".bench", (n) => n.childElementCount), 0, "the trials were passed by");
}

test("one sentence, three readers works for those who jumped over the trials", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await jump(page, ".readers");
  await page.waitForFunction(() => /It fits/.test(document.querySelector(".readers")?.textContent || ""), { timeout: 8000 });
  assert.match(await text(page, ".readers"), /1일 사이에[\s\S]*Over the limit on line 9[\s\S]*9\. Weight up 3 lb/);
  assert.deepEqual(problems, []);
  await close();
});

test("an order to the agents runs for those who jumped over the trials, and an empty one leaves it alone", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await jump(page, ".shown");
  const go = here.hold();
  try {
    await press(page, ".order .send");
    await page.waitForSelector(".shown .waiting");
    await page.$eval("#order", (n) => { /** @type {HTMLTextAreaElement} */ (n).value = "  "; });
    await press(page, ".order .send"); // nothing was written, so nothing is told, and the first order goes on
    await wait(200);
  } finally { go(); }
  await page.waitForSelector(".shown .answer", { timeout: 12000 });
  assert.match(await text(page, ".shown"), /555-0142/);
  assert.deepEqual(problems, []);
  await close();
});

test("a number the paper cannot hold is not rounded, and nobody goes on with the old one", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await jump(page, ".readers");
  await page.waitForFunction(() => /It fits/.test(document.querySelector(".readers")?.textContent || ""), { timeout: 8000 });
  const type = (/** @type {string} */ value) => page.$eval(".hand input", (n, v) => { /** @type {HTMLInputElement} */ (n).value = v; n.dispatchEvent(new Event("input", { bubbles: true })); }, value);
  for (const value of ["3.5", "2e1", "", "-1", "0", "21"]) {
    await type(value);
    await page.waitForFunction(() => /only takes whole pounds/.test(document.querySelector(".readers .sum")?.textContent || ""), { timeout: 4000 }).catch(() => assert.fail(`${JSON.stringify(value)} was taken for a number of the paper`));
    await wait(200);
    assert.doesNotMatch(await text(page, ".readers"), /It fits|It no longer fits|\d lb|limit on line/, JSON.stringify(value));
  }
  await type("3");
  await page.waitForFunction(() => /It fits/.test(document.querySelector(".readers")?.textContent || ""), { timeout: 4000 });
  await press(page, ".hand button:last-child");
  await page.waitForFunction(() => /no longer fits/.test(document.querySelector(".readers")?.textContent || ""), { timeout: 4000 });
  assert.deepEqual(problems, []);
  await close();
});

test("a trial whose picture did not come works when it is pressed again", options, async () => {
  const { page, close } = await visit(browser, STILL), go = await late(page, /take_home_sheet\.changed\.webp/, { fail: true });
  await jump(page, ".without");
  await press(page, ".test:nth-child(3) button");
  await page.waitForFunction(() => /Not finished/.test(document.querySelector(".test:nth-child(3) .outcome")?.textContent || ""), { timeout: 8000 });
  go();
  await press(page, ".test:nth-child(3) button");
  await page.waitForFunction(() => /Refused/.test(document.querySelector(".test:nth-child(3) .outcome")?.textContent || ""), { timeout: 8000 });
  await close();
});
