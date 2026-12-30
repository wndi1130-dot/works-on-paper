// The door without a model, without motion, in a small hand, and for those who do not see it.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launch, shut } from "../reader/chrome.mjs";
import { answered, missing, press, shows, site, visit, wait } from "./browser.mjs";
import { readable } from "./lens.mjs";

/** @type {Awaited<ReturnType<typeof site>>} */ let here;
/** @type {import("puppeteer-core").Browser} */ let browser;
const DESK = { width: 1440, height: 900, calm: true }, HAND = { width: 390, height: 844, calm: true };
const options = { skip: missing, timeout: 50000 };

before(async () => { if (missing) return; here = await site({ model: false }); browser = await launch(here.args); });
after(async () => { await shut(browser); await here?.close(); });

const text = (/** @type {import("puppeteer-core").Page} */ page, /** @type {string} */ selector) => page.$eval(selector, (n) => /** @type {HTMLElement} */ (n).innerText.replaceAll("\u2060", ""));

test("without any model the printed lines answer, and the receipt says that no model did", options, async () => {
  const { page, problems, close } = await visit(browser, DESK);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens");
  await press(page, ".note:nth-child(1)");
  await answered(page);
  assert.match(await text(page, "#receipt"), /Over the limit on line 9[\s\S]*with no AI model/);
  assert.match(await text(page, "#panel"), /555-0142/);
  assert.equal(here.asked.length, 0);
  // Tonight's pills, from the lines and the clock.
  await press(page, ".note:nth-child(3)");
  await page.waitForFunction(() => /What does he take now/.test(document.querySelector("#panel .asked")?.textContent || ""));
  await answered(page);
  assert.match(await text(page, "#receipt"), /with no AI model/);
  assert.deepEqual(problems, []);
  await close();
});

test("with less motion the phone is simply there", options, async () => {
  const { page, problems, close } = await visit(browser, DESK);
  await page.evaluateOnNewDocument(() => {
    const places = /** @type {any} */ (window).places = /** @type {string[]} */ ([]);
    addEventListener("DOMContentLoaded", () => { const phone = /** @type {HTMLElement} */ (document.querySelector("#phone")); new MutationObserver(() => { if (places.at(-1) !== phone.style.transform) places.push(phone.style.transform); }).observe(phone, { attributes: true, attributeFilter: ["style"] }); });
  });
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens");
  const places = await page.evaluate(() => /** @type {any} */ (window).places);
  assert.ok(places.length <= 3, `at the edge, on the square, over the lines: ${places.join(" ")}`);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getComputedTiming().duration) > 20).length);
  assert.equal(moving, 0);
  assert.deepEqual(problems, []);
  await close();
});

test("on a real phone the strip reads, the question box is in reach and the answer leaves its line in view", options, async () => {
  const { page, problems, close } = await visit(browser, HAND);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens");
  assert.equal(await page.$eval("#phone", (n) => n.classList.contains("strip")), true);
  const reach = async (/** @type {string} */ when) => {
    const box = await page.evaluate(() => { const at = (/** @type {string} */ s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && [Math.round(b.top), Math.round(b.bottom)]; }; return { question: at("#question"), notes: at("#notes"), door: at("#door"), panel: at("#panel"), high: innerHeight, seen: visualViewport?.height, wide: document.documentElement.scrollWidth, scrolled: Math.round(scrollY) }; });
    assert.ok(box.question && box.question[0] > 422 && box.question[1] <= 844, `${when} the question box lies in the lower half: ${JSON.stringify(box)}`);
  };
  await reach("at rest");
  await page.type("#question", "He gained 1.5 kg since yesterday");
  await page.tap("#ask .send");
  await answered(page);
  await wait(500);
  const seen = await page.evaluate(() => { const mark = document.querySelector(".marks.on svg")?.getBoundingClientRect(), rise = document.querySelector("#panel")?.getBoundingClientRect(); return { mark: mark && { top: mark.top, bottom: mark.bottom }, rise: rise?.top, wide: document.documentElement.scrollWidth }; });
  assert.ok(seen.mark && seen.rise && seen.mark.top >= 0 && seen.mark.bottom <= seen.rise, JSON.stringify(seen));
  assert.equal(seen.wide, HAND.width); // not innerWidth: a phone makes its window as wide as the widest thing
  await reach("with an answer");
  await press(page, "[data-paper=storm_sheet] .bring");
  await page.waitForFunction(() => document.querySelector("#door")?.getAttribute("data-front") === "storm_sheet");
  await shows(page, "lens");
  await reach("with the storm sheet");
  await press(page, ".note:nth-child(1)");
  await answered(page);
  await wait(400);
  await reach("with an answer of the storm sheet");
  await press(page, "[data-paper=little_oven_pizza] .bring");
  await shows(page, "panel");
  assert.match(await text(page, "#panel"), /Little Oven Pizza/);
  await reach("with the pizza card");
  assert.deepEqual(problems, []);
  await close();
});

/** Runs in the page: names, contrast on plain grounds, sizes to press, ids, order of headings. @param {[number, number]} sizes the smallest side of something to press, and the width of the window */
function inspect([least, width]) {
  const wrong = /** @type {string[]} */ ([]);
  const shown = (/** @type {Element} */ n) => { const b = n.getBoundingClientRect(); return n.checkVisibility({ visibilityProperty: true }) && b.width > 1 && b.height > 1; };
  const what = (/** @type {Element} */ n) => `<${n.tagName.toLowerCase()}${n.id ? `#${n.id}` : ""}${typeof n.className === "string" && n.className ? `.${n.className.trim().replace(/\s+/g, ".")}` : ""}> "${(n.textContent || "").trim().slice(0, 32)}"`;
  const rgba = (/** @type {string} */ c) => { const n = (c.match(/[\d.]+/g) || []).map(Number); return [n[0], n[1], n[2], n[3] ?? 1]; };
  const light = (/** @type {number[]} */ c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const node of document.querySelectorAll("button, a[href], input, textarea, select, summary")) {
    if (!shown(node) || node.classList.contains("skip") || getComputedStyle(node).pointerEvents === "none") continue;
    const labels = [.../** @type {any} */ (node).labels || []].map((l) => l.textContent).join(" ");
    if (!(node.getAttribute("aria-label") || labels || node.textContent || "").trim()) wrong.push(`no name: ${what(node)}`);
    const b = node.getBoundingClientRect();
    if (Math.min(b.width, b.height) < least && !(node.matches("a") && node.closest("p, li, figcaption"))) wrong.push(`${Math.round(b.width)} x ${Math.round(b.height)} to press: ${what(node)}`);
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const node = /** @type {Element} */ (t.parentElement);
    if (!t.textContent?.trim() || node.closest("script, style, noscript, .as-text, svg") || !shown(node)) continue;
    let ground = null;
    // A label that lies in its own empty field is read against the field.
    const field = /** @type {HTMLLabelElement | null} */ (node.closest("label"))?.control, a = node.getBoundingClientRect(), b = field?.getBoundingClientRect();
    if (field && b && a.top >= b.top && a.bottom <= b.bottom) ground = rgba(getComputedStyle(field).backgroundColor);
    for (let up = /** @type {Element | null} */ (node); up && !ground; up = up.parentElement) {
      const s = getComputedStyle(up);
      if (s.backgroundImage !== "none") break; // a picture is judged by eye
      const c = rgba(s.backgroundColor);
      if (c[3] > 0.98) ground = c;
    }
    const s = getComputedStyle(node), size = parseFloat(s.fontSize);
    if (size < 11.9) wrong.push(`text of ${size} px: ${what(node)}`);
    if (!ground) continue;
    const [x, y] = [light(rgba(s.color)), light(ground)].sort((a, b) => b - a), has = (x + 0.05) / (y + 0.05), need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    if (has < need) wrong.push(`contrast ${has.toFixed(2)}: ${what(node)}`);
  }
  const ids = [...document.querySelectorAll("[id]")].map((n) => n.id), twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (twice.length) wrong.push(`ids used twice: ${twice}`);
  for (const node of document.querySelectorAll("[aria-labelledby], [aria-controls]")) for (const id of `${node.getAttribute("aria-labelledby") || ""} ${node.getAttribute("aria-controls") || ""}`.trim().split(/\s+/)) if (!document.getElementById(id)) wrong.push(`${what(node)} points at #${id}, which is not there`);
  for (const image of document.images) if (image.getAttribute("alt") === null) wrong.push(`a picture without alt: ${image.src}`);
  let last = 0;
  for (const h of document.querySelectorAll("h1, h2, h3, h4")) { if (h.closest("dialog") || !shown(h)) continue; const n = Number(h.tagName[1]); if (n > last + 1) wrong.push(`${what(h)} comes after a heading of level ${last}`); last = n; }
  if (document.documentElement.scrollWidth > width) wrong.push(`${document.documentElement.scrollWidth - width} px too wide`);
  return [...new Set(wrong)];
}

for (const [name, how, dark, least] of /** @type {[string, typeof DESK, boolean, number][]} */ ([["a desk", DESK, false, 24], ["a desk in the dark", DESK, true, 24], ["a hand", HAND, false, 40], ["a hand in the dark", HAND, true, 40]])) {
  test(`names, contrast and sizes on ${name}`, options, async () => {
    const { page, problems, close } = await visit(browser, { ...how, dark });
    await page.goto(here.url, { waitUntil: "load" });
    await shows(page, "lens");
    const wrong = await page.evaluate(inspect, /** @type {[number, number]} */ ([least, how.width]));
    await press(page, ".note:nth-child(1)");
    await answered(page);
    await page.$eval("#lower", (n) => n.scrollIntoView());
    await page.waitForSelector(".foot");
    await page.waitForFunction(() => document.querySelector(".test .outcome b"));
    assert.deepEqual([...new Set([...wrong, ...await page.evaluate(inspect, /** @type {[number, number]} */ ([least, how.width]))])], []);
    assert.deepEqual(problems, []);
    await close();
  });
}

/** A line may stand in two rows on the paper. A row that ends is a pause and not a letter. */
const tight = (/** @type {string} */ text) => text.replace(/[\s\u2060]+/g, "");

test("a screen reader finds the paper, its thirteen lines, the questions and the phone", options, async () => {
  const { page, close } = await visit(browser, DESK);
  await page.goto(here.url, { waitUntil: "load" });
  await shows(page, "lens");
  const tree = await page.accessibility.snapshot({ interestingOnly: false }), names = /** @type {string[]} */ ([]);
  let spoken = ""; // a line with a bold number in it comes in pieces and is read as one
  const walk = (/** @type {any} */ n) => { if (n.name) names.push(`${n.role}: ${n.name}`); if (n.role === "StaticText") spoken += n.name; (n.children || []).forEach(walk); };
  walk(tree);
  const all = names.join("\n");
  for (const said of ["heading: Works on Paper", "region: A fridge door with papers on it", "group: Ask the paper", "button: ¿Puede tomar ibuprofeno?", "textbox: Ask your own question", "button: Fold the name corner back", "button: Model settings"]) assert.ok(all.includes(said), `${said} is not in\n${all.slice(0, 3000)}`);
  for (const line of ["Weight up 3 lb or more in 1 day: call Ward 5 West.", "Questions, day or night: Ward 5 West, 555-0142."]) assert.ok(tight(spoken).includes(tight(line)), `${line} is not in\n${spoken}`);
  await close();
});

for (const size of ["1440x900", "1280x720", "1024x768", "820x1180"]) test(`every line in the glass can be read whole, in six languages, at ${size}`, options, async () => {
  const wrong = Object.entries(await readable(browser, here.url, size)).filter(([, found]) => found.wrong.length).map(([what, found]) => `${what}: ${found.wrong.join("; ")}`);
  assert.deepEqual(wrong, []);
});
