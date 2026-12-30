// The whole way, in a real browser with the real modules: one visit, then the server is gone, then a sheet and a question.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { answered, endAfter, freshPage, launch, shut } from "./chrome.mjs";
import { makeAll, samples } from "./make.mjs";
import { MADE } from "./press.mjs";
import { serveReader } from "./serve.mjs";

const EVENING = "2027-01-10T20:05", OVER = "9번 항목의 기준을 넘었습니다", QUESTION = "어제보다 1.5 kg 늘었어요";
/** @type {import("puppeteer-core").Browser} */ let browser;
/** @type {Awaited<ReturnType<typeof makeAll>>} */ let inks;
/** @type {Awaited<ReturnType<typeof freshPage>>} */ let phone;
let url = "";

// One visit with a network, long enough for the page to keep itself. From then on there is no server at all.
before(async () => {
  endAfter(75000);
  inks = await makeAll();
  browser = await launch(["--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${MADE}hand.mjpeg`]);
  const server = await serveReader(0, { files: samples() });
  url = `${server.origin}/r/`;
  phone = await freshPage(browser, { size: "phone", lang: "ko", at: EVENING, origin: server.origin, allow: ["camera"] });
  await phone.page.goto(url);
  await phone.page.waitForFunction(async () => navigator.serviceWorker.controller && (await (await caches.open("reader-current")).match("/name")), { timeout: 75000, polling: 250 });
  await server.close();
  phone.problems.length = 0;
});
after(() => shut(browser));

/** Open the page again, as the camera app of the phone does. @param {string} [ink] */
async function arrive(ink = "") {
  const { page } = phone;
  await page.goto("about:blank");
  await page.goto(ink ? `${url}#${ink}` : url);
  await page.waitForFunction((want) => document.body.dataset.view === want, { timeout: 36000 }, ink ? "sheet" : "empty");
  return page;
}

/** The verdict is on the screen, in the line, on the paper and for a screen reader. @param {import("puppeteer-core").Page} page */
async function isOver(page) {
  const got = await page.evaluate(() => {
    const text = (/** @type {string} */ selector) => (document.querySelector(selector)?.textContent || "").replace(/\u00a0/g, " ").replace(/\u2060/g, "");
    return {
      title: text(".answer-verdict"), line: document.querySelector(".answer-line.decided")?.getAttribute("data-line"), printed: text(".answer-line.decided .printed"),
      call: document.querySelector(".answer-calls a")?.getAttribute("href"), said: text("#live"), marked: document.querySelectorAll(".layer.over .marked").length, hash: location.hash,
    };
  });
  assert.equal(got.title, OVER);
  assert.equal(got.line, "9");
  assert.match(got.printed, /Weight up 3 lb or more in 1 day: call Ward 5 West\./);
  assert.equal(got.call, "tel:5550142");
  assert.match(got.said, new RegExp(OVER), "a screen reader hears the verdict");
  assert.equal(got.marked, 1, "the line is marked on the paper too");
  assert.equal(got.hash, "", "the sheet has left the address bar");
  // The small pictures of the samples need the network; without it their names stand alone.
  assert.deepEqual(phone.problems.splice(0).filter((p) => !p.includes("/samples/")), []);
}
/** @param {import("puppeteer-core").Page} page */
async function askByKeyboard(page) {
  await page.keyboard.sendCharacter(QUESTION);
  await page.keyboard.press("Enter");
  await answered(page);
}

test("no server: an address with ink, then a question with the keyboard alone", async () => {
  const page = await arrive(inks.going.text);
  let tabs = 0;
  while (tabs < 80 && !(await page.evaluate(() => document.activeElement?.id === "question"))) { await page.keyboard.press("Tab"); tabs++; }
  assert.ok(tabs < 80, "Tab reaches the question");
  await askByKeyboard(page);
  await isOver(page);
  await page.keyboard.press("Escape");
  assert.equal(await page.$eval("#rise", (r) => /** @type {HTMLElement} */ (r).hidden), true, "Escape puts the answer away");
});

test("no server: by touch, then a paper note, then a tap on the paper", async () => {
  const page = await arrive(inks.going.text);
  await page.tap("#question");
  await page.keyboard.sendCharacter(QUESTION);
  await page.tap("#ask button[type=submit]");
  await answered(page);
  await isOver(page);
  await page.tap(".rise-close");
  await page.tap("#notes li:nth-child(2) button");
  await answered(page);
  assert.match(await page.$eval("#rise", (r) => r.textContent || ""), /ibuprofen/);
  await page.tap(".rise-close");
  await page.evaluate(() => scrollTo(0, 0));
  const spot = await page.evaluate(() => { const b = /** @type {Element} */ (document.querySelector(".layer.over [data-n='2']")).getBoundingClientRect(); return { x: b.left + b.width / 3, y: b.top + b.height / 2 }; });
  await page.touchscreen.tap(spot.x, spot.y);
  await page.waitForSelector("#rise:not([hidden]) .answer-line[data-line='2']", { timeout: 15000 });
});

test("no server: what was counted is marked in the person's own words, and the rest is not", async () => {
  const page = await arrive(inks.going.text), typed = "어제보다 0.5 kg 늘었고 요즘 국을 좀 짜게 먹어요";
  await page.focus("#question");
  await page.keyboard.sendCharacter(typed);
  await page.keyboard.press("Enter");
  await answered(page);
  const got = await page.evaluate(() => ({ words: document.querySelector(".answer-typed")?.textContent, marks: [...document.querySelectorAll(".answer-typed mark")].map((m) => m.textContent), said: document.querySelector("#live")?.textContent ?? "" }));
  assert.deepEqual([got.words, got.marks], [typed, ["어제", "0.5 kg"]]);
  assert.match(got.said, /숫자만 확인했습니다/, "a screen reader hears it too");
});

test("no server: a photograph of the sheet from a file", async () => {
  const page = await arrive();
  await /** @type {any} */ (await page.$("#file")).uploadFile(`${MADE}hand.jpg`);
  await page.waitForFunction(() => document.body.dataset.view === "sheet", { timeout: 60000 });
  assert.ok(await page.$(".layer:not(.over) canvas"), "the photograph lies under the translation");
  assert.match(await page.$eval(".layer.over", (l) => l.textContent || ""), /Kim Sun-ho/, "the name on the corner was read too");
  await page.focus("#question");
  await askByKeyboard(page);
  await isOver(page);
});

test("no server: the camera", async () => {
  const page = await arrive();
  await page.tap("#scan");
  await page.waitForFunction(() => document.body.dataset.view === "sheet" && !document.querySelector(".still, .camera"), { timeout: 60000 });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "now-head", "a screen reader goes on with what is due now");
  await page.focus("#question");
  await askByKeyboard(page);
  await isOver(page);
});
