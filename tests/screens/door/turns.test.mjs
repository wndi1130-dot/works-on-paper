// Who has the word on the door: a question that was stopped, replaced, or whose paper or square is gone never shows its answer.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch, shut } from "../reader/chrome.mjs";
import { answered, late, missing, press, shows, site, visit, wait, whenItComes } from "./browser.mjs";

/** @type {Awaited<ReturnType<typeof site>>} */ let here;
/** @type {import("puppeteer-core").Browser} */ let browser;
const DESK = { width: 1440, height: 900 }, STILL = { ...DESK, calm: true };
const options = { skip: missing, timeout: 50000 };

before(async () => { if (missing) return; here = await site(); browser = await launch(here.args); });
after(async () => { await shut(browser); await here?.close(); });

const text = (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => /** @type {HTMLElement} */ (n).innerText.replaceAll("\u2060", ""));
/** What lies in the phone. @param {import("puppeteer-core").Page} page */
const inPhone = (page) => page.evaluate(() => ({ open: !(/** @type {HTMLElement} */ (document.querySelector("#panel")).hidden), answer: Boolean(document.querySelector("#panel .answer")), waiting: Boolean(document.querySelector("#panel .waiting")), front: document.querySelector("#door")?.getAttribute("data-front") ?? "take_home_sheet" }));
/** Drag the third note over the square, or anywhere. @param {import("puppeteer-core").Page} page @param {{ x: number, y: number }} to */
async function drag(page, to) {
  const from = await page.$eval(".note:nth-child(3)", (n) => { const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 5 }); await page.mouse.up();
}
/** The middle of the square on the paper in front. @param {import("puppeteer-core").Page} page */
const square = (page) => page.$eval("[data-place=front] .print", (n) => { const b = n.getBoundingClientRect(); return { x: b.x + b.width * 0.781, y: b.y + b.height * 0.802 }; });

test("a question that is stopped while its agents are still on their way never runs", options, async () => {
  const { page, problems, close } = await visit(browser, STILL), go = await late(page, /reader\/session\.js/), asked = here.asked.length;
  await page.goto(here.url, { waitUntil: "domcontentloaded" });
  await shows(page, "lens", 25000);
  await press(page, ".note:nth-child(2)");
  await page.waitForSelector("#panel .waiting");
  await page.focus("#question"); await page.keyboard.press("Escape");
  go();
  await page.waitForResponse((r) => /runtime\/engine/.test(r.url()), { timeout: 15000 });
  await wait(2500);
  assert.deepEqual(await inPhone(page), { open: false, answer: false, waiting: false, front: "take_home_sheet" });
  assert.equal(here.asked.length, asked, "no agent was asked");
  assert.match(await text(page, "#receipt"), /Stopped/);
  assert.deepEqual(problems, []);
  await close();
});

test("an answer that is stopped while the phone moves to its line stays away, and so does one whose paper left", options, async () => {
  const { page, problems, close } = await visit(browser, DESK);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await whenItComes(page, "Escape");
  await press(page, ".note:nth-child(2)");
  await page.waitForFunction(() => /^Answered/.test(document.querySelector(".receipt-foot")?.textContent || ""), { timeout: 15000 });
  await wait(1300);
  assert.deepEqual(await inPhone(page), { open: false, answer: false, waiting: false, front: "take_home_sheet" });
  await page.focus("#grip"); await page.keyboard.press("k"); // away from the line, so that the phone has a way to go again
  await wait(700);
  await whenItComes(page, "[data-paper=storm_sheet] .bring");
  await press(page, ".note:nth-child(2)");
  await page.waitForFunction(() => document.querySelector("#door")?.getAttribute("data-front") === "storm_sheet", { timeout: 15000 });
  const seen = await page.evaluate(() => new Promise((done) => { // what lay in the phone at any time until the storm sheet was read
    let old = false;
    const look = () => { old ||= Boolean(document.querySelector("#panel .answer")); if (document.querySelector("#phone")?.getAttribute("data-shows") === "lens" && /storm_guide/.test(document.querySelector("#receipt")?.textContent || "")) done(old); else requestAnimationFrame(look); };
    look();
  }));
  assert.equal(seen, false, "the answer of the hospital sheet lay over the storm sheet");
  assert.deepEqual(problems, []);
  await close();
});

test("a model that never answers keeps nobody waiting: after twelve seconds code has the word, and the call is there", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  const go = here.hold(), began = Date.now();
  try {
    await press(page, ".note:nth-child(1)");
    await page.waitForSelector("#panel .waiting");
    // Four seconds: a limit is passed, and code says so. The helpers may go on.
    await page.waitForSelector("#panel .answer-calls a", { timeout: 9000 });
    assert.ok((Date.now() - began) / 1000 > 3.5 && (Date.now() - began) / 1000 < 8, `the call after ${(Date.now() - began) / 1000} seconds`);
    assert.ok(await page.$("#panel .waiting"), "the helpers are still at it");
    await answered(page, 20000);
    const seconds = (Date.now() - began) / 1000;
    assert.ok(seconds > 11 && seconds < 15, `it took ${seconds} seconds`);
    assert.match(await text(page, "#panel .answer-verdict"), /9번 항목/);
    assert.ok(await page.$("#panel .answer-calls a"), "the call");
    assert.match(await text(page, "#panel .answer-trouble"), /No answer in time/);
    // The next question does not wait at all.
    const again = Date.now();
    await press(page, ".note:nth-child(2)");
    await page.waitForFunction(() => /ibuprof/i.test(document.querySelector("#panel .asked")?.textContent || ""), { timeout: 3000 });
    await answered(page, 6000);
    assert.ok(Date.now() - again < 4000, "the next one");
  } finally { go(); }
  assert.deepEqual(problems, []);
  await close();
});

test("a limit that is passed is said before the agents have finished, and the call stays under the finger", options, async () => {
  const { page, problems, close } = await visit(browser, STILL), call = "#panel .answer-calls a";
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  const go = here.hold(2); // the question is handed over and code compares; then the agents take their time
  try {
    await press(page, ".note:nth-child(1)");
    await page.waitForSelector(call, { timeout: 15000 });
    assert.deepEqual(await inPhone(page), { open: true, answer: true, waiting: true, front: "take_home_sheet" });
    assert.match(await text(page, "#panel .answer-verdict"), /9/);
    await page.$eval(call, (node) => node.setAttribute("data-first", ""));
  } finally { go(); }
  await answered(page);
  assert.ok(await page.$(`${call}[data-first]`), "the end put another button in its place");
  assert.deepEqual(problems, []);
  await close();
});

test("what the hospital has answered stays when a limit is passed after it, and the verdict is read out once", options, async () => {
  const { page, problems, close } = await visit(browser, STILL), call = "#panel .answer-calls a";
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await page.evaluate(() => { const live = /** @type {HTMLElement} */ (document.querySelector("#live")), heard = /** @type {any} */ (window).heard = []; new MutationObserver(() => heard.push(live.textContent)).observe(live, { childList: true }); });
  await page.type("#question", "Is this sheet still current? He gained 1.5 kg since yesterday");
  await press(page, "#ask .send");
  await page.waitForSelector("dialog.question[open]", { timeout: 15000 });
  const go = here.hold(6); // the ward's two agents and their last words, then the guide and the limit agent
  try {
    await press(page, "dialog.question .button:not(.quiet)");
    await page.waitForSelector(call, { timeout: 20000 });
    assert.deepEqual(await inPhone(page), { open: true, answer: true, waiting: true, front: "take_home_sheet" });
    assert.match(await text(page, "#panel .answer-verdict"), /9/);
    assert.match(await text(page, "#panel .answer-partners"), /Sheet 5W-0108-07 is current\. The ward has not replaced it\./);
    await page.$eval(call, (node) => node.setAttribute("data-first", ""));
  } finally { go(); }
  await answered(page);
  assert.ok(await page.$(`${call}[data-first]`), "the end put another button in its place");
  assert.equal(await page.$$eval("#panel .answer-partner", (all) => all.length), 1);
  assert.equal(await page.evaluate(() => /** @type {any} */ (window).heard.filter((/** @type {string} */ s) => /9/.test(s)).length), 1, "a screen reader hears it once");
  assert.deepEqual(problems, []);
  await close();
});

test("the same question asked again waits for its own answer", options, async () => {
  const { page, close } = await visit(browser, DESK);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  await whenItComes(page, ".note:nth-child(2)");
  const go = here.hold(1), asked = here.asked.length; // the first is answered at once, the second has to wait
  try {
    await press(page, ".note:nth-child(2)");
    for (let i = 0; i < 100 && here.asked.length < asked + 2; i++) await wait(100);
    await wait(1300);
    assert.deepEqual(await inPhone(page), { open: true, answer: false, waiting: true, front: "take_home_sheet" });
  } finally { go(); }
  await answered(page);
  await close();
});

test("a question whose square was covered leaves the phone to what was found since, and its marks are gone", options, async () => {
  const { page, problems, close } = await visit(browser, STILL), go = await late(page, /reader\/session\.js/);
  await page.goto(here.url, { waitUntil: "domcontentloaded" });
  await shows(page, "lens", 25000);
  await press(page, ".note:nth-child(1)");
  await page.waitForSelector("#panel .waiting");
  await drag(page, await square(page));
  await page.waitForFunction(() => /Covered/.test(document.querySelector("#how")?.textContent || ""));
  go();
  await page.waitForResponse((r) => /runtime\/engine/.test(r.url()), { timeout: 15000 }).catch(() => {});
  await wait(1500);
  assert.match(await text(page, "#panel"), /사진에서 QR 코드를 찾지 못했습니다/);
  assert.match(await text(page, "#receipt"), /so there is no agent to answer/);
  // Read again and answered, line 9 is marked. Covered once more, the paper and the phone forget it.
  await press(page, "#how button");
  await shows(page, "lens");
  await press(page, ".note:nth-child(1)");
  await answered(page);
  assert.equal(await page.$$eval("#lens-host .marked", (all) => all.length), 1);
  await drag(page, await square(page)); // the note lands on the square the second time as well
  await page.waitForFunction(() => /Covered/.test(document.querySelector("#how")?.textContent || ""));
  await press(page, "#how button");
  await shows(page, "lens");
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll("#lens-host .marked").length, document.querySelectorAll(".marks svg").length]), [0, 0]);
  assert.deepEqual(problems, []);
  await close();
});

test("reading again and folding the corner take a question back", options, async () => {
  const { page, problems, close } = await visit(browser, STILL);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens", 25000);
  for (const act of ["s", ".corner"]) {
    const go = here.hold();
    try {
      await press(page, ".note:nth-child(2)");
      await page.waitForSelector("#panel .waiting");
      if (act === "s") { await page.focus("#grip"); await page.keyboard.press("s"); } else await press(page, act);
      await page.waitForFunction(() => !document.querySelector("#panel .waiting"));
    } finally { go(); }
    await wait(1500);
    assert.equal((await inPhone(page)).answer, false, act);
  }
  assert.deepEqual(problems, []);
  await close();
});
