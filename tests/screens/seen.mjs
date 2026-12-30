// What the seen-*.test.mjs files share. Each of them shows one thing that a first-time visitor saw go wrong.
// Every file has its own server on a free port and one Chrome, and is done within a minute.
import { subscribe } from "node:diagnostics_channel";
import { createServer } from "node:http";
import { serve } from "../../tools/serve.mjs";
import { launch, shut, within } from "./reader/chrome.mjs";

/** The two pages people hold and sit at, and the narrowest phone. */
export const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true }, NARROW = { width: 320, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

/** Every connection to a server of this script. Chrome opens some without a word, and a server that closes waits five minutes for those. @type {Set<import("node:net").Socket>} */
const lines = new Set();
subscribe("net.server.socket", (message) => { lines.add(/** @type {any} */ (message).socket); });

export const rest = (/** @type {number} */ ms) => new Promise((done) => setTimeout(done, ms));

/**
 * The site, or the ward's, and one Chrome, always closed.
 * @param {(tools: { origin: string, open: (path: string, size: any, how?: { dark?: boolean, camera?: boolean }) => Promise<import("puppeteer-core").Page> }) => Promise<void>} work
 * @param {{ folder?: "site" | "ward", args?: string[], model?: ((response: import("node:http").ServerResponse) => void) | null }} [options] model: how the site's own model answers. Without it nobody answers
 */
export async function seen(work, { folder = "site", args = [], model = null } = {}) {
  const upstream = model && createServer((request, response) => { request.resume().on("end", () => model(response)); });
  for (const name of ["UPSTREAM_BASE_URL", "UPSTREAM_KEY", "UPSTREAM_MODEL"]) delete process.env[name];
  if (upstream) {
    await new Promise((done) => upstream.listen(0, "127.0.0.1", () => done(null)));
    Object.assign(process.env, { UPSTREAM_BASE_URL: `http://127.0.0.1:${/** @type {any} */ (upstream.address()).port}/v1`, UPSTREAM_KEY: "test", UPSTREAM_MODEL: "rules", PER_MINUTE: "500" });
  }
  const { origin, close } = await serve({ folder, host: folder === "site" ? "localhost" : "127.0.0.1", port: 0 });
  const browser = await launch(args);
  const open = async (/** @type {string} */ path, /** @type {any} */ size, { dark = false, camera = false } = {}) => {
    const context = await browser.createBrowserContext();
    if (camera) await context.overridePermissions(origin, ["camera"]);
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    await page.setViewport(size);
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
    await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
    return page;
  };
  // Usually far less than a minute; the rest is for a computer that is busy with other work.
  try { await within(work({ origin, open }), 110000, "browser work"); } finally {
    await shut(browser);
    upstream?.closeAllConnections();
    upstream?.close();
    const closed = close();
    for (const line of lines) line.destroy();
    await closed;
  }
}

/** Letters twice as large, as somebody sets them for the whole browser. @param {import("puppeteer-core").Page} page */
export const twice = (page) => page.evaluate(() => new Promise((done) => {
  document.documentElement.style.fontSize = "200%";
  dispatchEvent(new Event("resize"));
  requestAnimationFrame(() => requestAnimationFrame(() => done(null)));
}));

/** How far the page can be pushed sideways, in pixels. @param {import("puppeteer-core").Page} page */
export const sideways = (page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));

/** The things whose words run out of them, or out of the window's sides. @param {import("puppeteer-core").Page} page @param {string} selector */
export const runsOut = (page, selector) => page.$$eval(selector, (all) => all.filter((n) => n.checkVisibility()).flatMap((n) => {
  const box = n.getBoundingClientRect(), range = document.createRange();
  range.selectNodeContents(n);
  const out = Math.max(0, ...[...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.max(box.left - r.left, r.right - box.right, box.top - r.top, r.bottom - box.bottom, -r.left, r.right - document.documentElement.clientWidth)));
  return out > 1.5 ? [`${n.textContent?.trim().slice(0, 40)}: ${Math.round(out)} px`] : [];
}));

/** The first word that stands in two rows, or null. @param {import("puppeteer-core").Page} page @param {string} selector */
export const torn = (page, selector) => page.$$eval(selector, (all) => {
  for (const n of all) {
    const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    for (let text = walk.nextNode(); text; text = walk.nextNode()) {
      for (const { 0: word, index } of (text.textContent ?? "").matchAll(/\p{L}+/gu)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) return word;
      }
    }
  }
  return null;
});
