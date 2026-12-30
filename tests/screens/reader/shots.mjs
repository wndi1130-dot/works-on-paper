// Pictures of every state of the reader, for eyes. node tests/screens/reader/shots.mjs [parts of names]
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { answered, endAfter, freshPage, withChrome, within } from "./chrome.mjs";
import { makeAll, samples } from "./make.mjs";
import { does, says, serveReader } from "./serve.mjs";

const OUT = fileURLToPath(new URL("./shots/", import.meta.url));
const EVENING = "2027-01-10T20:05", DINNER = "2027-01-10T18:10", MORNING = "2027-01-11T08:20";

/** @typedef {import("puppeteer-core").Page} Page */
/** Ask by keyboard. The whole text arrives at once, as from a Korean keyboard. @param {Page} page @param {string} text */
async function type(page, text) {
  await page.focus("#question");
  await page.keyboard.sendCharacter(text);
  await page.keyboard.press("Enter");
}
const ask = (/** @type {Page} */ page, /** @type {string} */ text) => type(page, text).then(() => answered(page));
/** The helpers of the sheet at work on a gain in weight. @param {number} wait how long the last word takes */
const weight = (wait) => [does("limit_watch", { request: "1.5 kg since yesterday" }), does("website_check_limit", { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "어제" }), says("[9]"), says("[9]", wait)];
/** The helper's own count lies on the other side of the limit. @param {number} typed liters @param {number} own liters */
const tea = (typed, own) => [does("limit_watch", { request: "tea" }), does("website_check_limit", { what: "drinks", amounts: [{ amount: typed, unit: "L" }], comes_to: { amount: own, unit: "L" } }), says("[8]"), says("[8]")];
const press = (/** @type {Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (node) => /** @type {HTMLElement} */ (node).click());
/** Slide the translation up so that the page below shows. @param {Page} page @param {number} percent */
const slide = async (page, percent) => { await page.focus(".slide"); for (let at = 100; at > percent; at -= 25) await page.keyboard.press("PageUp"); };

/** The two questions put to a person, opened with what the session hands over. @param {Page} page @param {"askConsent" | "askConfirm"} name @param {string | null} [person] */
async function dialog(page, name, person = null) {
  await page.evaluate(async (name, person) => {
    const dialogs = await import(/** @type {string} */ ("/ui/dialogs.js")), sheet = JSON.parse(await (await fetch("/samples/take_home_sheet.sheet.json")).text());
    const what = name === "askConsent" ? { peerOrigin: "https://marrow-point-general.vercel.app", requestText: "Is it normal to cough after starting lisinopril?" } : [{ action: "call_line", line: 9, arguments: { line: 9 } }];
    dialogs[name](what, { lang: document.documentElement.lang, sheet, person });
  }, name, person);
  await page.waitForSelector("dialog.question[open]");
}

/** @type {Record<string, { size: "phone" | "small" | "tablet" | "desk", lang: string, at?: string, ink?: string, dark?: boolean, full?: boolean, stuck?: boolean, model?: import("./serve.mjs").Turn[], then?: (page: Page) => Promise<any> }>} */
const SHOTS = {
  "opening-phone": { size: "phone", lang: "ko", stuck: true },
  "empty-phone-ko": { size: "phone", lang: "ko" },
  "empty-small-vi": { size: "small", lang: "vi" },
  "empty-tablet-ru": { size: "tablet", lang: "ru" },
  "empty-desk-en": { size: "desk", lang: "en" },
  "sheet-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going" },
  "sheet-phone-ko-full": { size: "phone", lang: "ko", at: EVENING, ink: "going", full: true },
  "sheet-phone-ko-dark": { size: "phone", lang: "ko", at: EVENING, ink: "going", dark: true },
  "sheet-phone-ko-slid": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: async (p) => { await slide(p, 50); await p.$eval(".stack", (s) => s.scrollIntoView({ block: "start" })); } },
  "sheet-small-ru": { size: "small", lang: "ru", at: MORNING, ink: "going" },
  "sheet-small-vi": { size: "small", lang: "vi", at: DINNER, ink: "going" },
  "sheet-small-en": { size: "small", lang: "en", at: EVENING, ink: "going" },
  "sheet-tablet-vi": { size: "tablet", lang: "vi", at: MORNING, ink: "going" },
  "sheet-desk-ko": { size: "desk", lang: "ko", at: EVENING, ink: "going" },
  "sheet-desk-ru": { size: "desk", lang: "ru", at: MORNING, ink: "going", then: (p) => ask(p, "За ночь прибавилось 1,5 кг") },
  "sheet-desk-en-dark": { size: "desk", lang: "en", at: EVENING, ink: "going", dark: true },
  "answer-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => ask(p, "어제보다 1.5 kg 늘었어요") },
  "answer-small-ru": { size: "small", lang: "ru", at: EVENING, ink: "going", then: (p) => ask(p, "За ночь прибавилось 1,5 кг") },
  "answer-small-vi-need": { size: "small", lang: "vi", at: EVENING, ink: "going", then: (p) => ask(p, "Tôi tăng cân") },
  "answer-phone-ko-under": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => ask(p, "어제보다 0.5 kg 늘었어요") },
  "answer-phone-en-only": { size: "phone", lang: "en", at: EVENING, ink: "going", then: (p) => ask(p, "Mom had 1.1 liters today that I wrote down, but the little kids keep drinking out of her glass") },
  "answer-small-ko-only-dark": { size: "small", lang: "ko", at: EVENING, ink: "going", dark: true, then: (p) => ask(p, "오늘 600ml랑 400ml 마셨고, 손주가 자꾸 할머니 컵으로 마셔서 헷갈려요") },
  "answer-small-zh-only": { size: "small", lang: "zh", at: EVENING, ink: "going", then: (p) => ask(p, "昨天早上 150.5 磅，今天早上 151.5 磅，她覺得腳踝看起來還好") },
  "answer-phone-ko-pills": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => press(p, "#notes li:first-child button").then(() => answered(p)) },
  "answer-phone-ko-not": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => ask(p, "축구 경기는 몇 시인가요?") },
  // With a model: first what the code has compared while the helper is still busy, then all of it.
  "helper-phone-ko-first": { size: "phone", lang: "ko", at: EVENING, ink: "going", model: weight(6000), then: async (p) => { await type(p, "어제보다 1.5 kg 늘었어요"); await p.waitForSelector(".answer-verdict"); } },
  "helper-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", model: weight(0), then: (p) => ask(p, "어제보다 1.5 kg 늘었어요") },
  "helper-phone-ko-receipt": { size: "phone", lang: "ko", at: EVENING, ink: "going", model: weight(300), then: async (p) => { await ask(p, "어제보다 1.5 kg 늘었어요"); await press(p, ".answer-more button[aria-expanded]"); } },
  "helper-phone-en-open": { size: "phone", lang: "en", at: EVENING, ink: "going", model: tea(2.5, 0.5), then: async (p) => { await ask(p, "We had 2.5 liters of tea at home, and Rob got most of that"); await press(p, ".answer-more button[aria-expanded]"); } },
  "helper-phone-ko-open": { size: "phone", lang: "ko", at: EVENING, ink: "going", model: tea(2.5, 0.5), then: async (p) => { await ask(p, "오늘 보리차 2.5리터가 있었는데 거의 다 딸 차지였어요"); await press(p, ".answer-more button[aria-expanded]"); } },
  "helper-small-ru-about": { size: "small", lang: "ru", at: EVENING, ink: "going", model: [says("[none: холодный душ]")], then: (p) => ask(p, "Можно ли ему холодный душ?") },
  "helper-phone-en-partly": { size: "phone", lang: "en", at: EVENING, ink: "going", model: [says("[5] [none: a cold shower]")], then: (p) => ask(p, "Can he take ibuprofen after a cold shower?") },
  "helper-pizza-phone-en": { size: "phone", lang: "en", at: DINNER, ink: "pizza", model: [says("Two are vegan:\n\n- **Roasted Veg**, $14\n- **Marinara**, $11\n\nThe kitchen also uses milk and eggs.")], then: (p) => ask(p, "Which pizzas are vegan?") },
  "receipt-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: async (p) => { await ask(p, "어제보다 1.5 kg 늘었어요"); await press(p, ".answer-more button[aria-expanded]"); } },
  "consent-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => dialog(p, "askConsent") },
  "consent-small-ru-name": { size: "small", lang: "ru", at: EVENING, ink: "going", then: (p) => dialog(p, "askConsent", "Kim Sun-ho") },
  "call-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => dialog(p, "askConfirm") },
  "line-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: (p) => press(p, ".line-row[data-line='7']") },
  "danger-phone-en": { size: "phone", lang: "en", at: EVENING, ink: "going", then: (p) => press(p, "#danger") },
  "settings-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "going", then: async (p) => { await press(p, "#open-settings"); await p.waitForSelector("#settings[open]"); } },
  "settings-small-ru": { size: "small", lang: "ru", then: async (p) => { await press(p, "#open-settings"); await p.waitForSelector("#settings[open]"); } },
  "pizza-phone-en": { size: "phone", lang: "en", at: DINNER, ink: "pizza" },
  "pizza-phone-en-asked": { size: "phone", lang: "en", at: DINNER, ink: "pizza", then: (p) => ask(p, "Which pizzas are vegan?") },
  "pizza-desk-ko": { size: "desk", lang: "ko", at: DINNER, ink: "pizza" },
  "storm-phone-es": { size: "phone", lang: "es", at: EVENING, ink: "storm" },
  "storm-phone-zh-answer": { size: "phone", lang: "zh", at: EVENING, ink: "storm", then: (p) => press(p, "#notes li:first-child button").then(() => answered(p)) },
  "past-phone-ru": { size: "phone", lang: "ru", at: EVENING, ink: "past" },
  "past-phone-ru-anyway": { size: "phone", lang: "ru", at: EVENING, ink: "past", then: (p) => press(p, ".trouble > .text-button") },
  "unsigned-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "unsigned" },
  "changed-phone-ko": { size: "phone", lang: "ko", at: EVENING, ink: "changed" },
  "damaged-small-vi": { size: "small", lang: "vi", at: EVENING, ink: "damaged" },
  "unclear-phone-en": { size: "phone", lang: "en", at: EVENING, ink: "unclear" },
};

mkdirSync(OUT, { recursive: true });
const wanted = process.argv.slice(2);
const names = Object.keys(SHOTS).filter((name) => !wanted.length || wanted.some((w) => (w.startsWith("=") ? name === w.slice(1) : name.includes(w))));

endAfter(75000);
const stuck = await serveReader(0, { files: { "r/app.js": "" } }); // a first visit whose modules are still on their way
const inks = await makeAll(), server = await serveReader(0, { files: { ...samples(), "samples/take_home_sheet.sheet.json": readFileSync(new URL("../../../samples/take_home_sheet.sheet.json", import.meta.url)) } });
try {
  await withChrome(async (browser) => {
    const queue = [...names];
    // Three pages at once in the one browser.
    await Promise.all([0, 1, 2].map(async () => {
      for (let name = queue.shift(); name; name = queue.shift()) {
        const { size, lang, at, ink, dark, full, stuck: waits, model, then } = SHOTS[name];
        const { page, problems, close } = await freshPage(browser, { size, lang, at, dark });
        const own = model && await serveReader(0, { files: samples(), script: [...model] }); // each with a model of its own, so that no two mix their turns
        const shoot = () => within(page.screenshot({ path: /** @type {any} */ (`${OUT}${name}.png`), fullPage: Boolean(full), captureBeyondViewport: Boolean(full) }), 8000, "picture");
        try {
          await page.goto(`${(own || (waits ? stuck : server)).origin}/r/${ink ? `#${/** @type {any} */ (inks)[ink].text}` : ""}`, { waitUntil: "load" });
          if (waits) await new Promise((r) => setTimeout(r, 2600));
          else await page.waitForFunction(() => document.body.dataset.view !== "start", { timeout: 24000 });
          await new Promise((r) => setTimeout(r, ink ? 1100 : 300)); // the paper follows a moment after what is due
          await then?.(page);
          await new Promise((r) => setTimeout(r, 700));
          await shoot();
        } catch (error) { problems.push(`failed: ${/** @type {Error} */ (error).message}`); await shoot().catch(() => {}); }
        console.log(name, problems.length ? problems.slice(0, 4) : "ok");
        await close();
        await own?.close();
      }
    }));
  });
} catch (error) { console.log("stopped:", /** @type {Error} */ (error).message); process.exitCode = 1; } finally { await within(Promise.all([server.close(), stuck.close()]), 2000, "server").catch(() => {}); }
process.exit(); // the browser on Windows can keep a pipe open after it is closed
