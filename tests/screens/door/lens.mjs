// Which lines of the lens run into the next one, out of the glass or out of the black bar, for every language, sheet and size of screen, and which are set small.
//   node tests/screens/door/lens.mjs [1280x720 ...]
import { atTheDoor, missing, press, shows, visit, wait } from "./browser.mjs";

/** Runs in the page. @returns {{ wrong: string[], small: string[] }} the lines that cannot be read whole, and those with type under 11 pixels */
function crowded() {
  const lens = /** @type {HTMLElement} */ (document.querySelector("#lens-host .lens")), wrong = /** @type {string[]} */ ([]), small = /** @type {string[]} */ ([]);
  const glass = /** @type {HTMLElement} */ (document.querySelector("#pane")).getBoundingClientRect(), base = lens.getBoundingClientRect().top;
  for (const side of ["left", "right"]) {
    lens.dataset.side = side;
    const words = [...lens.querySelectorAll(".lens-group, .said, .lens-title, .lens-from, .lens-dates, .lens-promise")].filter((n) => n.textContent && n.checkVisibility({ visibilityProperty: true })).map((n) => {
      const range = document.createRange(); range.selectNodeContents(n);
      const box = range.getBoundingClientRect(), size = parseFloat(getComputedStyle(n).fontSize);
      const text = `${/** @type {HTMLElement | null} */ (n.closest(".lens-row"))?.dataset.n ?? ""} ${n.textContent}`.trim().slice(0, 28), bar = n.closest(".urgent")?.getBoundingClientRect();
      if (size < 11) small.push(`${text} (${size})`);
      if (bar && (box.top + 0.16 * size < bar.top || box.bottom - 0.16 * size > bar.bottom)) wrong.push(`${text} (${size}) is higher than its bar`);
      return { text, top: box.top - base, bottom: box.bottom - base, right: box.right, size };
    }).sort((a, b) => a.top - b.top);
    words.forEach((w, i) => {
      const next = words[i + 1];
      // The box of a line of type is a little higher than its letters.
      if (next && w.bottom - 0.16 * w.size > next.top + 0.16 * next.size) wrong.push(`${w.text} (${w.size}) runs ${(w.bottom - next.top).toFixed(1)} px into ${next.text}`);
      if (w.right > glass.right + 0.5) wrong.push(`${w.text} (${w.size}) is ${(w.right - glass.right).toFixed(1)} px too wide`);
    });
  }
  return { wrong: [...new Set(wrong)], small: [...new Set(small)] };
}

/** @param {import("puppeteer-core").Browser} browser @param {string} url @param {string} size @returns {Promise<Record<string, { wrong: string[], small: string[] }>>} */
export async function readable(browser, url, size) {
  const [width, height] = size.split("x").map(Number), { page, close } = await visit(browser, { width, height, calm: true }), out = /** @type {Record<string, { wrong: string[], small: string[] }>} */ ({});
  await page.goto(url, { waitUntil: "load" });
  await shows(page, "lens");
  for (const sheet of ["home", "storm"]) {
    if (sheet === "storm") { await press(page, "[data-paper=storm_sheet] .bring"); await wait(300); await shows(page, "lens"); }
    for (let i = 1; i <= 6; i++) {
      await press(page, `#tongues button:nth-child(${i})`);
      await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
      out[`${size} ${sheet} ${["en", "ko", "es", "zh", "vi", "ru"][i - 1]}`] = await page.evaluate(crowded);
    }
  }
  await close();
  return out;
}

if (process.argv[1]?.endsWith("lens.mjs")) {
  if (missing) { console.error(missing); process.exit(1); }
  const sizes = process.argv.slice(2);
  await atTheDoor(async ({ url, browser }) => { for (const size of sizes.length ? sizes : ["1440x900", "1280x720", "820x1180"]) for (const [what, { wrong, small }] of Object.entries(await readable(browser, url, size))) console.log(what, wrong.length ? wrong : "every line whole", small.length ? `small: ${small.join(", ")}` : ""); });
  process.exit(0);
}
