// Pictures of the two ways in: a picture file and the camera, at the moments that pass too fast for the eye.
// node tests/screens/reader/ways.mjs [picture|camera|refused|magnet]
import { fileURLToPath } from "node:url";
import { answered, endAfter, freshPage, withChrome, within } from "./chrome.mjs";
import { makeAll, samples } from "./make.mjs";
import { MADE } from "./press.mjs";
import { serveReader } from "./serve.mjs";

const OUT = fileURLToPath(new URL("./shots/", import.meta.url));
const wanted = process.argv.slice(2);
const want = (/** @type {string} */ name) => !wanted.length || wanted.includes(name);
const start = Date.now(), say = (/** @type {any[]} */ ...words) => console.log(((Date.now() - start) / 1000).toFixed(1), ...words);
endAfter(75000);
await makeAll();
say("samples are ready");
const server = await serveReader(0, { files: samples() });
const at = "2027-01-10T20:05";

try {
  await withChrome(async (browser) => {
    const open = async (/** @type {any} */ options) => {
      const made = await freshPage(browser, { size: "phone", lang: "ko", at, origin: server.origin, ...options });
      await made.page.goto(`${server.origin}/r/`);
      await made.page.waitForFunction(() => document.body.dataset.view === "empty");
      return { ...made, shoot: (/** @type {string} */ name) => within(made.page.screenshot({ path: /** @type {any} */ (`${OUT}${name}.png`) }), 8000, name) };
    };
    const pick = async (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ file) => { const input = await page.$("#file"); await /** @type {any} */ (input).uploadFile(`${MADE}${file}`); };

    if (want("picture")) {
      const { page, problems, shoot, close } = await open({});
      await pick(page, "hand.jpg");
      await page.waitForFunction(() => document.body.dataset.view !== "empty", { timeout: 60000 });
      say("picture:", await page.evaluate(() => [document.body.dataset.view, document.activeElement?.textContent]));
      await new Promise((r) => setTimeout(r, 1200));
      await page.evaluate(() => { document.querySelector(".stack")?.scrollIntoView(); });
      await page.focus(".slide");
      for (let i = 0; i < 2; i++) await page.keyboard.press("PageUp");
      await shoot("picture-phone-ko-slid");
      say("picture", problems);
      await close();
    }
    if (want("magnet")) {
      const { page, problems, shoot, close } = await open({ lang: "en" });
      await pick(page, "little_oven_pizza.png");
      await page.waitForFunction(() => document.body.dataset.view !== "empty", { timeout: 60000 });
      await new Promise((r) => setTimeout(r, 500));
      await shoot("picture-magnet-phone-en");
      say("magnet", problems);
      await close();
    }
    if (want("camera")) {
      const { page, problems, shoot, close } = await open({ allow: ["camera"] });
      // Slow the landing down eight times so that a picture can catch it on a busy computer.
      await page.evaluate(() => { const real = requestAnimationFrame; let from = 0; window.requestAnimationFrame = (then) => real((t) => { if (document.querySelector("body > .still")) { from ||= t; t = from + (t - from) / 12; } then(t); }); });
      await page.evaluate(() => { new MutationObserver(() => { const b = document.querySelector(".camera"); if (b?.classList.contains("tick") && b.querySelector(".still") && !(/** @type {any} */ (window).ticked)) /** @type {any} */ (window).ticked = performance.now(); }).observe(document.body, { subtree: true, childList: true, attributes: true }); });
      await page.$eval("#scan", (b) => /** @type {HTMLElement} */ (b).click());
      await page.waitForFunction(() => /** @type {HTMLVideoElement | null} */ (document.querySelector(".camera video"))?.videoWidth, { timeout: 45000 });
      await shoot("camera-phone");
      say("camera is up");
      await page.waitForFunction(() => /** @type {any} */ (window).ticked || document.querySelector("body > .still"), { timeout: 60000 });
      say("read");
      await shoot("camera-tick-phone");
      await page.waitForSelector("body > .still", { timeout: 24000 }).catch(() => say("the landing was missed"));
      for (let i = 1; i <= 3; i++) { await new Promise((r) => setTimeout(r, i === 1 ? 250 : 900)); await shoot(`camera-land-${i}-phone`); }
      await page.waitForFunction(() => document.body.dataset.view === "sheet" && !document.querySelector(".still"), { timeout: 45000 });
      say("landed:", await page.evaluate(() => [document.activeElement?.textContent, document.querySelector(".camera")]));
      await page.focus("#question");
      await page.keyboard.sendCharacter("어제보다 1.5 kg 늘었어요");
      await page.keyboard.press("Enter");
      await answered(page);
      say("camera answer:", await page.$eval(".answer-verdict", (h) => h.textContent), problems);
      await shoot("camera-answer-phone-ko");
      await close();
    }
    if (want("refused")) {
      const { page, problems, shoot, close } = await open({ lang: "vi" });
      await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError")); });
      await page.$eval("#scan", (b) => /** @type {HTMLElement} */ (b).click());
      await page.waitForSelector(".trouble", { timeout: 24000 });
      await shoot("camera-refused-phone-vi");
      say("refused", problems);
      await close();
    }
  }, { args: ["--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${MADE}hand.mjpeg`], most: 58000 });
} catch (error) { say("stopped:", /** @type {Error} */ (error).message); process.exitCode = 1; }
process.exit();
