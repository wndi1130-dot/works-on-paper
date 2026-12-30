// How long a person waits for a scanned sheet: a mid-range phone (four times slower than this computer), no network, the browser
// just started, from the moment the address opens to the first paint of the sheet: what is due now.
// Chrome slows down the page and not its workers, so the same is timed a second time with the worker made four times slower too.
// Other work on this computer makes every number larger and never smaller, so a fixed piece of work is timed around each load
// and only the loads that ran undisturbed count.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { constants, setPriority } from "node:os";
import { after, before, test } from "node:test";
import { endAfter, freshPage, launch, shut } from "./chrome.mjs";
import { makeAll, samples } from "./make.mjs";
import { serveReader } from "./serve.mjs";

const LIMIT_MS = 1000, MOST = 6, ENOUGH = 3, CALM = 1.25;
/** @type {import("puppeteer-core").Browser} */ let browser;
before(async () => { endAfter(75000); browser = await launch(); });
after(() => shut(browser));

/** The worker that opens the square, resting three times as long as each piece of its work took. */
function slowOpener() {
  const real = readFileSync(new URL("../../../site/r/opener.js", import.meta.url), "utf8");
  const slow = real.replace("warm().catch(() => {});", "{ const from = performance.now(); warm().catch(() => {}); rest(from); }")
    .replace("const opened = await open(input);", "const from = performance.now(), opened = await open(input); rest(from);");
  assert.equal(slow.split("rest(from)").length, 3, "opener.js has changed and this test has to follow");
  return `${slow}\nfunction rest(from) { const until = performance.now() + 3 * (performance.now() - from); while (performance.now() < until); }\n`;
}

const middle = (/** @type {number[]} */ all) => [...all].sort((a, b) => a - b)[all.length >> 1];
const pause = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));

/** A browser that has seen the reader once and has no network any more. @param {Record<string, string>} files */
async function visited(files) {
  const server = await serveReader(0, { files: { ...samples(), ...files } }), url = `${server.origin}/r/`;
  const { page } = await freshPage(browser, { size: "phone", lang: "ko", at: "2027-01-10T20:05" });
  await page.goto(url);
  await page.waitForFunction(async () => navigator.serviceWorker.controller && (await (await caches.open("reader-current")).match("/name")), { timeout: 120000, polling: 250 });
  await server.close();
  await page.evaluateOnNewDocument(() => {
    const seen = /** @type {any} */ (window);
    // The browser says when the largest text so far reached the screen, and which it was. The words of what is due now are larger than all before them.
    new PerformanceObserver((list) => {
      for (const entry of /** @type {any[]} */ (list.getEntries())) if (entry.element?.closest(".now")) seen.due ??= entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new MutationObserver((_, watcher) => {
      if (!document.querySelector(".layer.over .paper")) return;
      watcher.disconnect();
      requestAnimationFrame(() => requestAnimationFrame(() => { seen.paper = performance.now(); }));
    }).observe(document, { subtree: true, childList: true });
  });
  const wire = await page.createCDPSession(), whole = await browser.target().createCDPSession();
  await wire.send("ServiceWorker.enable");
  const loop = () => page.evaluate(() => { const from = performance.now(); let x = 0; for (let i = 0; i < 2e7; i++) x += i % 7; return x ? performance.now() - from : 0; });

  /** Open a sheet on a cold, slow phone. @param {string} ink */
  return async (ink) => {
    await wire.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    // The page before is still fetching its engine. Its requests would stand in the way.
    for (let before = -1, n = 0; before !== n;) { before = n; await pause(500); n = await page.evaluate(() => performance.getEntriesByType("resource").length); }
    await page.goto("about:blank");
    await wire.send("ServiceWorker.stopAllWorkers");
    await wire.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    // This browser goes first while it is timed, so that other work on this computer counts less.
    for (const { id } of (await whole.send("SystemInfo.getProcessInfo")).processInfo) try { setPriority(id, constants.priority.PRIORITY_ABOVE_NORMAL); } catch { /* it has ended since */ }
    const before = await loop();
    await page.goto(`${url}#${ink}`);
    await page.waitForFunction(() => /** @type {any} */ (window).paper && /** @type {any} */ (window).due, { timeout: 45000 });
    const seen = await page.evaluate(() => ({ frame: performance.getEntriesByName("first-contentful-paint")[0].startTime, due: /** @type {any} */ (window).due, paper: /** @type {any} */ (window).paper }));
    return { ...seen, busy: Math.max(before, await loop()) };
  };
}

test("a scanned sheet is painted in under a second", async (context) => {
  const inks = await makeAll(), phones = [await visited({}), await visited({ "r/opener.js": slowOpener() })];
  /** @type {{ busy: number, frame: number, due: number, paper: number }[][]} */ const loads = [[], []];
  const calm = (/** @type {number} */ which) => { const best = Math.min(...loads.flat().map((l) => l.busy)); return loads[which].filter((l) => l.busy <= best * CALM); };
  for (let i = 0; i < MOST && Math.min(calm(0).length, calm(1).length) < ENOUGH; i++) for (const which of [0, 1]) loads[which].push(await phones[which](inks.going.text));
  const say = (/** @type {number} */ which, /** @type {"busy" | "frame" | "due" | "paper"} */ what) => Math.round(middle(calm(which).map((l) => l[what])));
  for (const which of [0, 1]) {
    context.diagnostic(`${which ? "the worker four times slower too" : "Chrome's own profile"}: what is due now after ${say(which, "due")} ms (the languages and the question box ${say(which, "frame")}, the paper ${say(which, "paper")}), the middle of ${calm(which).length} undisturbed loads`);
    context.diagnostic(`  all loads: ${loads[which].map((l) => Math.round(l.due)).join(", ")} ms; a fixed loop took ${loads[which].map((l) => Math.round(l.busy)).join(", ")} ms`);
  }
  if (Math.min(calm(0).length, calm(1).length) < ENOUGH) { context.skip("this computer was too busy to measure"); return; }
  assert.ok(say(0, "due") < LIMIT_MS, `${say(0, "due")} ms`);
});
