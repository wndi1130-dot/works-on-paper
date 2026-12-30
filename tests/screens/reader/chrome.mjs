// One headless Chrome for the screen tests, always closed.
import puppeteer from "puppeteer-core";

export const SIZES = {
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  small: { width: 360, height: 640, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  tablet: { width: 820, height: 1180, hasTouch: true, deviceScaleFactor: 1 },
  desk: { width: 1440, height: 900, deviceScaleFactor: 1 },
};

// Nothing a test does may leave this computer, so no other host has an address in this browser.
const SHUT = "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1";

/** The value, or an error after so many milliseconds. @template T @param {Promise<T>} work @param {number} ms @param {string} what @returns {Promise<T>} */
export function within(work, ms, what) {
  /** @type {any} */ let timer;
  return Promise.race([work, new Promise((_, no) => { timer = setTimeout(() => no(new Error(`${what}: not done after ${ms} ms`)), ms); })]).finally(() => clearTimeout(timer));
}

/** End this script, and the browser with it, when it takes longer than it ever should: three times the usual, for a computer that is busy with other work. @param {number} ms */
export const endAfter = (ms) => setTimeout(() => { console.error(`Ended after ${3 * ms} ms.`); process.exit(2); }, 3 * ms).unref();

/**
 * Another server answers for an address, and the page does not notice: a printed sheet names the ward by a fixed address, and in a test it stands wherever a port is free.
 * Everything outside stays shut. Of two rules of this kind Chrome takes the last.
 * @param {string} printed host and port as the page knows them @param {string} real where that server is @returns {string}
 */
export const standIn = (printed, real) => `--host-resolver-rules=MAP ${printed} ${real} , MAP localhost localhost , MAP 127.0.0.1 127.0.0.1 , MAP * ~NOTFOUND`;

/** @param {string[]} [args] */
export function launch(args = []) {
  // Over a pipe the browser ends by itself when this script does.
  return puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, pipe: true, protocolTimeout: 90000, args: ["--no-first-run", "--lang=en-US", SHUT, ...args] });
}

/** Closing can hang on Windows. After four seconds the process we started is ended, and only that one. @param {import("puppeteer-core").Browser | undefined} browser */
export async function shut(browser) {
  if (!browser) return;
  const child = browser.process();
  await Promise.race([browser.close().catch(() => {}), new Promise((done) => setTimeout(done, 4000))]);
  if (child && child.exitCode === null) child.kill();
}

/** @param {(browser: import("puppeteer-core").Browser) => Promise<void>} work @param {{ args?: string[], most?: number }} [options] most: milliseconds for all of the work */
export async function withChrome(work, { args = [], most = 165000 } = {}) {
  const browser = await launch(args);
  try { await within(work(browser), most, "browser work"); } finally { await shut(browser); }
}

/** Messages that say nothing about the page: this computer has no built-in model, and the tests have no site model and no outside. */
const QUIET = /on-device model is not available|Unable to create a text session because the service is not running|\/api\/llm\/|ERR_NAME_NOT_RESOLVED|favicon\.ico/;

/**
 * A page of its own, with its own storage, at a fixed clock.
 * @param {import("puppeteer-core").Browser} browser
 * @param {{ size?: keyof typeof SIZES, lang?: string, at?: string, dark?: boolean, calm?: boolean, allow?: ("camera")[], origin?: string }} [options] at: local time such as 2027-01-10T20:05
 */
export async function freshPage(browser, { size = "phone", lang = "en", at = "", dark = false, calm = false, allow = [], origin = "" } = {}) {
  const context = await browser.createBrowserContext();
  if (allow.length) await context.overridePermissions(origin, allow);
  const page = await context.newPage();
  const problems = /** @type {string[]} */ ([]);
  page.on("pageerror", (error) => problems.push(`error: ${/** @type {Error} */ (error).message}`));
  page.on("console", (message) => { const text = `${message.type()}: ${message.text()} ${message.location().url || ""}`; if (["error", "warn"].includes(message.type()) && !QUIET.test(text)) problems.push(text); });
  await page.setViewport(SIZES[size]);
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }]);
  await page.evaluateOnNewDocument((language, time) => {
    Object.defineProperty(navigator, "languages", { get: () => [language, "en-US"] });
    if (!time) return;
    // The clock starts at the given time and keeps running.
    const Real = Date, shift = new Real(time).getTime() - Real.now();
    globalThis.Date = /** @type {any} */ (class extends Real {
      constructor(/** @type {any[]} */ ...a) { a.length ? super(.../** @type {[any]} */ (a)) : super(Real.now() + shift); }
      static now() { return Real.now() + shift; }
    });
  }, lang, at);
  return { page, problems, close: () => within(context.close(), 3000, "closing a page").catch(() => {}) };
}

/** Wait until an answer is complete. @param {import("puppeteer-core").Page} page @param {number} [timeout] */
export async function answered(page, timeout = 9000) {
  await page.waitForFunction(() => !document.querySelector(".working, .thinking") && document.querySelector("#rise .answer-more, .thread-answer p"), { timeout });
}
