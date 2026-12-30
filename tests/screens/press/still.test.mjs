// The pages stand still while they open. What is always there is in the markup, so the code finds everything in its place.
import assert from "node:assert/strict";
import test from "node:test";
import { SIZES, withBrowser } from "./browser.mjs";
import { start } from "./server.mjs";

/** What the markup says before the code does, and the code then says again. A field answers with its value. */
const SAME = {
  "/press/": ["#notes", "#note", "#marks", "#head-said"],
  "/any/": ["#examples", "#snippet"],
  "/spec/": ["#line", "#said", "#parsed", "#points", "#told"],
};
const said = (/** @type {string[]} */ ids) => Object.fromEntries(ids.map((id) => { const node = /** @type {any} */ (document.querySelector(id)); return [id, "value" in node ? node.value : node.innerHTML]; }));

test("the words in the markup are the words of the code", { timeout: 58000 }, async () => {
  const server = await start();
  try {
    await withBrowser(server.origin, async ({ open, browser }) => {
      for (const [path, ids] of Object.entries(SAME)) {
        const bare = await browser.newPage();
        await bare.setJavaScriptEnabled(false);
        await bare.goto(server.origin + path);
        const before = await bare.evaluate(said, ids);
        await bare.close();
        for (const id of ids) assert.ok(before[id].trim(), `${path} ${id} is not empty`);
        assert.deepEqual(await (await open(path)).evaluate(said, ids), before, path);
      }
    });
  } finally { await server.close(); }
});

test("nothing is pushed aside while a page opens on a slow line", { timeout: 58000 }, async () => {
  const server = await start();
  try {
    await withBrowser(server.origin, async ({ browser }) => {
      /** @type {string[]} */ const moved = [];
      await Promise.all(["/", "/r/", "/press/", "/any/", "/spec/"].map(async (path) => {
        for (const [width, height] of [SIZES.phone, SIZES.wide]) {
          const page = await (await browser.createBrowserContext()).newPage(), wire = await page.createCDPSession();
          await wire.send("Network.enable");
          await wire.send("Network.emulateNetworkConditions", { offline: false, latency: 60, downloadThroughput: 500_000, uploadThroughput: 250_000 });
          await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
          await page.evaluateOnNewDocument(() => {
            const seen = /** @type {{ by: number, what: string }[]} */ ([]);
            Object.assign(window, { seen });
            new PerformanceObserver((list) => { for (const e of /** @type {any[]} */ (list.getEntries())) if (!e.hadRecentInput) seen.push({ by: e.value, what: e.sources.map((/** @type {any} */ s) => s.node?.id || s.node?.className || s.node?.nodeName).join(", ") }); }).observe({ type: "layout-shift", buffered: true });
          });
          await page.goto(server.origin + path, { waitUntil: "load", timeout: 30000 });
          await new Promise((r) => setTimeout(r, 2500));
          const seen = await page.evaluate(() => /** @type {any} */ (window).seen), sum = seen.reduce((/** @type {number} */ all, /** @type {any} */ s) => all + s.by, 0);
          if (sum > 0.02) moved.push(`${path} at ${width}: ${sum.toFixed(3)} by ${seen.map((/** @type {any} */ s) => s.what).join("; ")}`);
          await page.close();
        }
      }));
      assert.deepEqual(moved, []);
    });
  } finally { await server.close(); }
});
