// Prints a sheet or a card to PNG (300 dpi), PDF (one page, text and code as vectors) and WebP (for the site),
// all from the same HTML element that the site shows.
//   node tools/print.mjs <file> [--out folder/name] [--lang en|ko|es|zh|vi|ru] [--formats png,pdf,webp]
//                        [--url <text of a pressed code>] [--slip "Name"] [--copies <file>] [--site <address>] [--a4]
// <file> is a network file. A network that is a sheet gives a page, any other gives a magnet card.
// Other scripts import print(jobs).
// Without --url the network is pressed here, unsealed. With it the page carries exactly that code, seal and all.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";
import { HOME } from "../site/config.js";
import { makeCode } from "../site/ink/code.js";
import { press, pressSlip, unpack } from "../site/ink/ink.js";
import { cardOf } from "../site/paper/card.js";
import { readSheet } from "../site/sheet/sheet.js";

const ROOT = resolve(fileURLToPath(new URL("../", import.meta.url)));
const SITE = join(ROOT, "site");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TYPES = { ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json" };
const SIZE = { sheet: { w: 8.5, h: 11 }, card: { w: 3.5, h: 5 } };
export const PRESS_PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Works on Paper</title>
<link rel="stylesheet" href="/ui/fonts.css"><link rel="stylesheet" href="/ui/tokens.css"><link rel="stylesheet" href="/paper/paper.css">
<style>body { margin: 0 }</style><body></body></html>`;

/** A small file server for site/, under a policy as strict as the real one. */
function shelf() {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname);
    if (path === "/") return void response.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:" }).end(PRESS_PAGE);
    const file = join(SITE, path);
    if (!file.startsWith(SITE + sep) || !existsSync(file)) return void response.writeHead(404).end();
    response.writeHead(200, { "content-type": `${TYPES[/** @type {".js"} */ (extname(file))] || "application/octet-stream"}; charset=utf-8` }).end(await readFile(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done({ origin: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`, close: () => server.close() })));
}

/**
 * Opens Chrome once for any number of prints. Close it in `finally`.
 * job: { kind: "sheet" | "card", data, options: { lang, code, slip, sizes, keyId } }
 */
export async function openPress() {
  const files = await shelf();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--font-render-hinting=none"] }).catch((error) => { files.close(); throw error; });
  const close = async () => { try { await browser.close(); } finally { files.close(); } };
  try {
    const page = await browser.newPage();
    page.on("pageerror", (error) => { console.error(`page: ${/** @type {Error} */ (error).message}`); });
    page.on("response", (r) => { if (r.status() === 404 && !r.url().endsWith("favicon.ico")) console.error(`page: no ${new URL(r.url()).pathname}`); });
    page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load")) console.error(`page: ${m.text()}`); });
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]); // paper is white, whatever this computer prefers
    await page.goto(files.origin);

    /** Put one paper on the empty page and wait until it is final. */
    const lay = async (job, scale = 1) => {
      const { w, h } = SIZE[/** @type {"sheet"} */ (job.kind)];
      await page.setViewport({ width: w * 96, height: h * 96, deviceScaleFactor: scale });
      await page.evaluate(async (given) => {
        const { renderSheet, renderCard, settled } = await import(/** @type {string} */ ("/paper/paper.js"));
        const plain = (c) => c && { ...c, modules: Uint8Array.from(c.modules) };
        const o = { ...given.options, code: plain(given.options.code) };
        if (o.slip) o.slip = { ...o.slip, code: plain(o.slip.code) };
        const paper = given.kind === "card" ? renderCard(given.data, o) : renderSheet(given.data, o);
        document.documentElement.lang = paper.lang || "en";
        document.title = given.title || paper.getAttribute("aria-label") || "";
        document.body.replaceChildren(paper);
        await settled(paper);
        await document.fonts.ready;
      }, { ...job, options: flat(job.options ?? {}) });
    };
    const picture = async (job, { dpi = 300, type = "png", quality } = {}) => {
      await lay(job, dpi / 96);
      return page.screenshot({ type: /** @type {"png"} */ (type), ...(quality ? { quality } : {}) });
    };
    const pdf = async (job, { a4 = false } = {}) => {
      await lay(job);
      const { w, h } = SIZE[/** @type {"sheet"} */ (job.kind)];
      return page.pdf({ ...(a4 ? { format: "A4" } : { width: `${w}in`, height: `${h}in` }), printBackground: true, tagged: true });
    };
    return { page, lay, picture, pdf, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/** Codes travel into the page as plain arrays. */
function flat(options) {
  const plain = (c) => c && { ...c, modules: Array.from(c.modules) };
  return { ...options, code: plain(options.code), ...(options.slip ? { slip: { ...options.slip, code: plain(options.slip.code) } } : {}) };
}

/**
 * One thing to print. `ink` is what press() gives: { code, sizes, digest, url }.
 * job: { sheet, ink, slip?: { person, code }, keyId?, lang? } or { network, copies?, asks?, ink, site? } for the card of a plain agent.
 * asks: the questions on the card. Without them it is the first three that the network suggests.
 */
export async function layOut({ sheet, network, copies, asks, ink, slip = null, keyId = null, lang = "en", site = "" }) {
  const { code, sizes, url } = ink;
  // A copy that was changed after it was signed does not open. It is printed all the same.
  const opened = url ? await unpack(url).catch(() => null) : null, inside = opened?.kind === "network" ? opened : null;
  if (sheet) return { kind: "sheet", data: sheet, options: { lang, code, slip, sizes, keyId } };
  return { kind: "card", data: { ...cardOf(inside?.name ?? "agent", network, copies ?? inside?.copies, site), ...(asks && { asks }) }, options: { code, sizes, keyId } };
}

/**
 * Prints a list of jobs with one browser. Each names its `file` without an extension and gets file.png (300 dpi)
 * and file.webp (200 dpi: 1,700 pixels wide for a sheet), and with `pdf` also file.pdf and file.small.webp,
 * the one that the reader's first screen shows.
 */
export async function print(jobs) {
  const press = await openPress();
  try {
    for (const job of jobs) await write(press, await layOut(job), job.file, ["png", "webp", ...(job.pdf ? ["small.webp", "pdf"] : [])]);
  } finally { await press.close(); }
}

async function write(press, laid, file, formats, a4 = false) {
  await mkdir(dirname(resolve(file)), { recursive: true });
  /** @type {Record<string, { dpi: number, type?: string, quality?: number }>} */
  const looks = { png: { dpi: 300 }, webp: { dpi: 200, type: "webp", quality: 90 }, "small.webp": { dpi: laid.kind === "card" ? 112 : 48, type: "webp", quality: 82 } };
  for (const format of formats) {
    const bytes = format === "pdf" ? await press.pdf(laid, { a4 }) : await press.picture(laid, looks[format]);
    await writeFile(`${file}.${format}`, bytes);
    console.log(`${file}.${format}  ${(bytes.length / 1000).toFixed(0)} KB`);
  }
}

async function main(args) {
  const value = (flag, other = "") => (args.includes(flag) ? args[args.indexOf(flag) + 1] : other);
  const file = args.find((a, i) => !a.startsWith("--") && (i === 0 || !args[i - 1].startsWith("--") || args[i - 1] === "--a4"));
  if (!file) throw new Error("Say which network to print: node tools/print.mjs samples/take_home_sheet.network.json");
  const name = basename(file).replace(/(\.network)?\.json$/, "");
  const network = JSON.parse(await readFile(file, "utf8"));
  const copies = value("--copies") ? JSON.parse(await readFile(value("--copies"), "utf8")) : null;
  const formats = value("--formats", "png,pdf,webp").split(",").map((one) => one.trim().toLowerCase()), unknown = formats.find((one) => !["png", "pdf", "webp"].includes(one));
  if (unknown !== undefined) throw new Error(`--formats takes png, pdf and webp, not "${unknown}".`);
  const url = value("--url"), person = value("--slip"), lang = value("--lang", "en");
  const ink = url ? await codeOf(url) : await press(network, { name, copies, home: HOME });
  const sheet = readSheet(network);
  const slip = sheet && person ? { person, code: (await pressSlip(person, ink.digest, { home: url ? new URL(url).origin : HOME })).code } : null;
  const laid = await layOut({ sheet, network, copies, ink, slip, keyId: ink.keyId ?? null, lang, site: value("--site") });
  const open = await openPress();
  try {
    await write(open, laid, resolve(value("--out", join(ROOT, ".dev", "print", `${name}.${lang}`))), formats, args.includes("--a4"));
  } finally { await open.close(); }
}

/** The same square again, from the text it holds. */
export async function codeOf(url) {
  const at = url.indexOf("#") + 1;
  if (!at) throw new Error("--url wants the whole address of a pressed code, with its #.");
  const { kind, sizes, digest, seal } = await unpack(url);
  if (kind !== "network") throw new Error("That address holds a name, not a sheet or a card.");
  return { code: makeCode(url.slice(0, at), url.slice(at), 40), sizes, digest, url, keyId: seal?.keyId ?? null };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main(process.argv.slice(2));
