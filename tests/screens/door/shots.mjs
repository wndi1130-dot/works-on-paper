// Pictures of the door for the eye, in shots/. One size and light at a time, so that a run stays short.
//   node tests/screens/door/shots.mjs 1440x900 light          the first screen: rest, reading, lens, answer
//   node tests/screens/door/shots.mjs 1440x900 dark things    storm sheet and pizza card, with answers
//   node tests/screens/door/shots.mjs 390x844 light broken    covered, changed, folded, offline, one number changed
//   node tests/screens/door/shots.mjs 1440x900 light lower    the lower door, part by part
import { answered, atTheDoor, missing, press, SHOTS, shows, visit, wait } from "./browser.mjs";

const [size = "1440x900", light = "light", part = "first"] = process.argv.slice(2), [width, height] = size.split("x").map(Number);
if (missing) { console.error(missing); process.exit(1); }

await atTheDoor(async ({ url, browser }) => {
  const { page, problems } = await visit(browser, { width, height, dark: light === "dark" });
  const shot = (/** @type {string} */ name) => page.screenshot({ path: `${SHOTS}${size}-${light}-${name}.png` });
  const ask = async (/** @type {number} */ note) => { await press(page, `.notes .note:nth-child(${note})`); await answered(page); await wait(900); };
  const see = async (/** @type {string} */ selector) => { await page.$eval(selector, (node) => scrollTo(0, node.getBoundingClientRect().top + scrollY - 24)); await wait(350); };
  await page.goto(url, { waitUntil: "load" });
  if (part === "first") {
    await wait(120); await shot("1-rest");
    await shows(page, "camera panel"); await wait(500); await shot("2-reading");
    await shows(page, "lens"); await wait(900); await shot("3-lens");
    await ask(1); await shot("4-answer");
    await ask(3); await shot("5-pills");
  } else await shows(page, "lens");
  if (part === "things") {
    await press(page, "[data-paper=storm_sheet] .bring"); await shows(page, "lens"); await wait(900); await shot("6-storm");
    await ask(1); await shot("7-storm-answer");
    await ask(2); await shot("7-storm-less");
    await press(page, "[data-paper=little_oven_pizza] .bring"); await shows(page, "panel"); await wait(700); await shot("8-pizza");
    await ask(1); await shot("9-pizza-answer");
  }
  if (part === "broken") {
    if (width >= 700) {
      await page.evaluate(() => { const note = /** @type {HTMLElement} */ (document.querySelector(".notes .note:nth-child(3)")), a = note.getBoundingClientRect(), b = /** @type {HTMLElement} */ (document.querySelector("[data-place=front] .print")).getBoundingClientRect(); note.classList.add("loose"); note.style.translate = `${b.x + b.width * 0.782 - a.x - a.width / 2}px ${b.y + b.height * 0.802 - a.y - a.height / 2}px`; });
      await page.focus("#grip"); await page.keyboard.press("s"); await shows(page, "camera panel"); await wait(700); await shot("10-covered");
      await press(page, "#how button"); await shows(page, "lens");
      await press(page, ".corner"); await wait(1500); await shot("11-folded");
    }
    await see(".break");
    for (const [n, name] of /** @type {[number, string][]} */ ([[2, "12-note"], [3, "13-changed"], [4, "14-corner"], [5, "15-offline"]])) {
      await press(page, `.test:nth-child(${n}) button`);
      await page.waitForFunction((i) => document.querySelector(`.test:nth-child(${i}) .outcome b`), { timeout: 9000 }, n);
      await wait(600); await shot(name);
    }
  }
  if (part === "lower") {
    await see(".break"); await page.waitForFunction(() => document.querySelector(".test .outcome b"), { timeout: 9000 }); await wait(500); await shot("16-break");
    await see(".point"); await press(page, ".order .send"); await page.waitForSelector(".shown .answer", { timeout: 9000 }); await wait(500); await shot("23-order");
    await see(".cut"); await shot("17-sentence"); await press(page, ".hand button:last-child"); await press(page, ".hand button:last-child"); await wait(900); await shot("18-sentence-changed");
    await see(".without"); await wait(900); await shot("19-without"); await see(".any"); await shot("20-any"); await see(".cannot"); await shot("21-cannot"); await see(".foot"); await shot("22-foot");
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth) - width; // not innerWidth: a phone makes its window as wide as the widest thing
  console.log(size, light, part, wide > 0 ? `${wide} px too wide` : "fits", problems.length ? problems : "no console errors");
});
process.exit(0);
