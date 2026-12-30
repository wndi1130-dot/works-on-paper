// Photographs the site as it is published, for README.md and for whoever writes about it.
//   node tools/pictures.mjs [--out docs/pictures] [--scale 1] [door trials reader press any papers share]
//
// It needs the printed samples (node tools/press-samples.mjs) and, for the answers of a model, UPSTREAM_BASE_URL,
// UPSTREAM_KEY and UPSTREAM_MODEL, as in README.md. Without a model the printed lines answer, and the pictures show that.
// share is the picture that a link to the site shows: site/door/share.jpg.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, shut } from "../tests/screens/reader/chrome.mjs";
import { answered, press, shows, visit, wait } from "../tests/screens/door/browser.mjs";
import { serve } from "./serve.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url)), PORT = 8871;
const option = (/** @type {string} */ name, /** @type {string} */ fallback) => { const at = process.argv.indexOf(`--${name}`); return at > 0 ? process.argv[at + 1] : fallback; };
const OUT = resolve(ROOT, option("out", "docs/pictures")), SCALE = Number(option("scale", "1"));
const parts = process.argv.slice(2).filter((word, i, all) => !word.startsWith("--") && !(all[i - 1] ?? "").startsWith("--"));
const want = (/** @type {string} */ part) => !parts.length || parts.includes(part);
/** Three to two, as galleries want it. */
const FRAME = { width: 1500, height: 1000 }, HAND = { width: 390, height: 844 };

process.env.PER_MINUTE = "500";
mkdirSync(OUT, { recursive: true });
const home = await serve({ folder: "site", host: "localhost", port: PORT, published: true });
const browser = await launch(), url = `${home.origin}/`;
const save = (/** @type {string} */ name, /** @type {Uint8Array} */ picture) => { writeFileSync(join(OUT, `${name}.png`), picture); console.log(`${name}.png ${Math.round(picture.length / 1024)} KB`); };

/** @param {any} how @param {(page: import("puppeteer-core").Page) => Promise<void>} work */
async function on(how, work) {
  const { page, problems, close } = await visit(browser, how);
  if (how.width >= 700) await page.setViewport({ ...FRAME, deviceScaleFactor: SCALE });
  // A phone has a voice for each of the six languages. The browser that takes these pictures has none for most of them.
  else await page.evaluateOnNewDocument(() => { const voices = ["en-US", "ko-KR", "es-MX", "zh-TW", "vi-VN", "ru-RU"].map((lang) => ({ lang, name: lang, voiceURI: lang, localService: true, default: lang === "en-US" })); speechSynthesis.getVoices = () => /** @type {any} */ (voices); });
  try { await work(page); } finally { if (problems.length) console.log(problems); await close(); }
}
/** Several pictures side by side on the colour of the site. @param {string} name @param {{ picture: Uint8Array, h: number, frame?: boolean }[]} list @param {string} colour */
async function together(name, list, colour) {
  await on(FRAME, async (page) => {
    await page.goto(`${url}config.js`);
    await page.evaluate(async (all, back) => {
      const box = Object.assign(document.createElement("main"), {}), css = (/** @type {HTMLElement} */ node, /** @type {Record<string, string>} */ rules) => Object.assign(node.style, rules);
      document.body.replaceChildren(box);
      css(document.body, { margin: "0", background: back });
      css(box, { height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", gap: "64px" });
      for (const { data, h, frame } of all) {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        css(img, { height: `${h}px`, width: "auto", ...(frame ? { borderRadius: "34px", border: "9px solid #14181A", boxShadow: "0 18px 40px rgb(0 0 0 / .28)" } : { boxShadow: "0 10px 26px rgb(0 0 0 / .22)" }) });
        box.append(img);
      }
    }, list.map(({ picture, h, frame }) => ({ data: Buffer.from(picture).toString("base64"), h, frame })), colour);
    save(name, await page.screenshot());
  });
}

try {
  const { take_home_sheet: takeHome, storm_sheet: storm } = JSON.parse(readFileSync(join(ROOT, "site/samples/samples.json"), "utf8"));
  if (want("door")) await on(FRAME, async (page) => {
    await page.goto(url, { waitUntil: "load" });
    await shows(page, "lens", 30000); await wait(1500);
    await press(page, ".note:nth-child(1)"); await answered(page, 30000); await wait(1800);
    save("door", await page.screenshot());
  });
  if (want("share")) await on(FRAME, async (page) => {
    await page.setViewport({ width: 1480, height: 777, deviceScaleFactor: 1200 / 1480 });
    await page.goto(url, { waitUntil: "load" });
    await shows(page, "lens", 30000); await wait(1500);
    await press(page, ".note:nth-child(1)"); await answered(page, 30000); await wait(1800);
    const picture = await page.screenshot({ type: "jpeg", quality: 86 });
    writeFileSync(join(ROOT, "site/door/share.jpg"), picture);
    console.log(`site/door/share.jpg ${Math.round(picture.length / 1024)} KB`);
  });
  if (want("trials")) await on(FRAME, async (page) => {
    await page.goto(url, { waitUntil: "load" });
    await shows(page, "lens", 30000);
    await page.evaluate(() => document.getElementById("lower")?.scrollIntoView());
    await page.waitForSelector(".tests .test:nth-child(5)", { timeout: 20000 });
    for (const n of [1, 2, 3, 4, 5]) {
      await page.evaluate((i) => /** @type {HTMLElement} */ (document.querySelector(`.tests .test:nth-child(${i}) button`)).click(), n);
      await page.waitForFunction((i) => (document.querySelector(`.tests .test:nth-child(${i}) .outcome`)?.textContent || "").length > 4, { timeout: 20000 }, n);
      await wait(900);
    }
    await page.evaluate(() => { const top = /** @type {HTMLElement} */ (document.querySelector(".tests")?.closest("section")).getBoundingClientRect(); scrollBy(0, top.top + top.height / 2 - innerHeight / 2); });
    await wait(900);
    save("trials", await page.screenshot());
  });
  if (want("reader")) {
    const shots = /** @type {Uint8Array[]} */ ([]);
    for (const { sheet, lang, dark, ask } of [
      { sheet: takeHome, lang: "ko-KR", dark: false, ask: "어제보다 1.5kg 늘었어요" }, { sheet: takeHome, lang: "es-MX", dark: true, ask: "¿Puede tomar Advil?" }, { sheet: storm, lang: "vi-VN", dark: false, ask: "Mất điện từ 5 tiếng rồi, thịt trong tủ lạnh còn ăn được không?" },
    ]) await on({ ...HAND, dark, lang }, async (page) => {
      await page.goto(`${url}r/#${sheet.url.split("#")[1]}`, { waitUntil: "load" });
      await page.waitForSelector(".line-row", { timeout: 30000 }); await wait(1500);
      await page.type("#question", ask); await page.keyboard.press("Enter");
      await page.waitForSelector("#rise:not([hidden]) .answer-line", { timeout: 40000 }); await wait(1800);
      shots.push(await page.screenshot());
    });
    await together("reader", shots.map((picture) => ({ picture, h: 880, frame: true })), "#E8EDEB");
  }
  if (want("press")) await on(FRAME, async (page) => {
    await page.goto(`${url}press/`, { waitUntil: "load" }); await wait(2000);
    // The note with gaps shows what the press is for.
    await page.evaluate(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-note="lungs"]'))?.click()); await wait(800);
    await page.evaluate(() => /** @type {HTMLElement | null} */ (document.querySelector("dialog.question[open]:not(.book) .button"))?.click()); await wait(800);
    await page.evaluate((id) => document.getElementById(id)?.click(), process.env.UPSTREAM_KEY ? "turn" : "by-hand");
    await page.waitForFunction(() => document.querySelectorAll("#rows .row").length >= 8 && !document.querySelector("[aria-busy=true]"), { timeout: 120000 }); await wait(3000);
    // The clerk adds the brand a family knows. A picture for a gallery shows no brand, so that line is taken out, and the press says what is missing now.
    await page.evaluate(() => { const row = [...document.querySelectorAll("#rows .row")].find((r) => /\(Tylenol\)/.test(r.textContent || "")); /** @type {HTMLElement | null | undefined} */ (row?.querySelector('[data-part="remove"]'))?.click(); });
    await wait(1200);
    await page.evaluate(() => { for (let i = 0; i < 6; i++) /** @type {HTMLElement | null} */ (document.querySelector(".tick input:not(:checked):not(:disabled)"))?.click(); });
    await wait(1500); await page.waitForFunction(() => !/are answering/.test(document.body.innerText), { timeout: 90000 }).catch(() => console.log("the questions of tonight are not all answered"));
    await page.evaluate(() => { /** @type {HTMLElement | null} */ (document.activeElement)?.blur(); scrollTo(0, 0); }); await wait(900);
    save("press", await page.screenshot());
  });
  if (want("any")) await on(FRAME, async (page) => {
    await page.goto(`${url}any/`, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.ready === "", { timeout: 30000 }); await wait(1200);
    save("any", await page.screenshot());
  });
  if (want("papers")) {
    const file = (/** @type {string} */ name) => readFileSync(join(ROOT, `site/samples/${name}.png`));
    await together("papers", [{ picture: file("take_home_sheet"), h: 860 }, { picture: file("little_oven_pizza"), h: 470 }], "#E8EDEB");
  }
} finally { await shut(browser); await Promise.race([home.close(), wait(1500)]); }
process.exit(0);
