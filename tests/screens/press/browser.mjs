// One headless Chrome for the screen tests, always closed.
import puppeteer from "puppeteer-core";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { manifestFor } from "./server.mjs";

export const SIZES = { wide: [1440, 900], middle: [1024, 768], phone: [390, 844] };
/** What every page here says that is not about the page: no icon yet, no model on a local server, no model in a headless browser. */
const KNOWN = [/favicon\.ico/, /Unable to create a text session because the service is not running/, /\/api\/llm\/chat\/completions/, /on-device model/, /^Failed to load resource/];
/** A run that takes longer than this is stuck. It ends with an error and a closed browser. */
const DEADLINE = 55_000;
const PROFILES = "press-screens-chrome-";

/**
 * Clear away what earlier runs of these tests left. A run that was cut off leaves its Chrome behind, and the address of that Chrome is in its profile.
 * Only our own profiles are looked at, and only those older than any run can be.
 * @returns {Promise<number>} how many were still running
 */
export async function clearOld() {
  const old = readdirSync(tmpdir()).filter((name) => name.startsWith(PROFILES)).map((name) => join(tmpdir(), name)).filter((folder) => {
    try { return Date.now() - statSync(folder).birthtimeMs > DEADLINE * 2; } catch { return false; } // a test that runs beside this one has just cleared it away
  });
  const closed = await Promise.all(old.map(async (folder) => {
    let running = false;
    try {
      const [port, path] = readFileSync(join(folder, "DevToolsActivePort"), "utf8").split("\n");
      running = await close(`ws://127.0.0.1:${port}${path}`);
    } catch { /* it was closed properly */ }
    try { rmSync(folder, { recursive: true, force: true }); } catch { /* Windows still holds it, the next run gets it */ }
    return running;
  }));
  return closed.filter(Boolean).length;
}

/** @param {string} address @returns {Promise<boolean>} was there a browser to close? */
const close = (address) => new Promise((done) => {
  const line = new WebSocket(address);
  const end = (/** @type {boolean} */ was) => { clearTimeout(late); line.close(); done(was); };
  const late = setTimeout(end, 3000, false);
  line.onopen = () => line.send('{"id":1,"method":"Browser.close"}');
  line.onmessage = () => end(true);
  line.onerror = () => end(false);
});

/**
 * Close Chrome and see that it is gone. Windows then takes up to a minute to clear away the dead process, and nobody needs to wait for that.
 * @param {import("puppeteer-core").Browser} browser @param {Function[]} watchers what puppeteer added to this process, to be undone
 */
async function shut(browser, watchers) {
  const child = /** @type {import("node:child_process").ChildProcess} */ (browser.process());
  const gone = new Promise((done) => (browser.connected ? browser.once("disconnected", () => done(true)) : done(true)));
  const late = new Promise((done) => setTimeout(done, 4000, false).unref());
  (await browser.target().createCDPSession()).send("Browser.close").catch(() => {});
  if (!(await Promise.race([gone, late]))) child.kill();
  for (const watcher of watchers) process.off("exit", /** @type {any} */ (watcher));
  child.stderr?.destroy();
  child.stdout?.destroy();
  child.unref();
}

/**
 * @param {string} origin
 * @param {(tools: { open(path: string, size?: number[], options?: { calm?: boolean, dark?: boolean, before?: (arg: any) => void, arg?: any }): Promise<any>, browser: any }) => Promise<void>} work
 */
export async function withBrowser(origin, work) {
  await clearOld();
  const before = process.listeners("exit");
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, userDataDir: mkdtempSync(join(tmpdir(), PROFILES)), args: ["--no-first-run", "--hide-scrollbars", "--lang=en-US"] });
  const watchers = process.listeners("exit").filter((l) => !before.includes(l));
  let timer;
  try {
    /** A page with an empty storage of its own. It is open when it says so itself, with data-ready on its root. */
    const open = async (path, [width, height] = SIZES.wide, { calm = true, dark = false, before: first, arg } = {}) => {
      const page = await (await browser.createBrowserContext()).newPage();
      page.said = [];
      const say = (/** @type {string} */ text) => { if (!KNOWN.some((k) => k.test(text))) page.said.push(text); };
      page.on("console", (m) => { if (["error", "warn"].includes(m.type())) say(m.text()); });
      page.on("pageerror", (e) => say(`page error: ${e.message}`));
      page.on("requestfailed", (r) => say(`failed: ${r.url()} ${r.failure()?.errorText}`));
      page.on("response", (r) => { if (r.status() >= 400) say(`${r.status()}: ${r.url()}`); });
      if (first) await page.evaluateOnNewDocument(first, arg);
      await manifestFor(page, origin);
      await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
      await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }, { name: "prefers-color-scheme", value: dark ? "dark" : "light" }]);
      await page.goto(origin + path, { waitUntil: "load", timeout: 20000 });
      await page.waitForFunction(() => "ready" in document.documentElement.dataset && document.fonts.status === "loaded", { timeout: 15000 });
      return page;
    };
    const late = new Promise((_, fail) => { timer = setTimeout(() => fail(new Error(`Stuck after ${DEADLINE / 1000} seconds.`)), DEADLINE); });
    await Promise.race([work({ open, browser }), late]);
  } finally {
    clearTimeout(timer);
    await shut(browser, watchers);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`${await clearOld()} left-over browsers closed`);
