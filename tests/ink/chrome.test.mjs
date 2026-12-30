// The same bytes in Chrome as in Node, and the speed that CONTRACTS.md asks for, measured in Chrome.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import puppeteer from "puppeteer-core";
import { read, ROOT, SAMPLES, TEST_SEED } from "./helpers.mjs";

const golden = JSON.parse(read("tests/ink/golden.json"));
/** @type {import("puppeteer-core").Browser} */ let browser;
/** @type {import("node:http").Server} */ let server;
let base = "";

before(async () => {
  server = createServer(async (request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    if (!/^\/ink\/[\w./-]+\.js$/.test(path) || path.includes("..")) return response.writeHead(path === "/" ? 200 : 404, { "content-type": "text/html" }).end("<!doctype html><title>ink</title>");
    response.writeHead(200, { "content-type": "text/javascript" }).end(await readFile(new URL(`site${path}`, ROOT)));
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", () => ready(null)));
  base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}/`;
  browser = await puppeteer.launch({ executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
});
after(async () => {
  await browser?.close();
  server?.close();
});

/** In a fresh page, so that nothing is compiled or primed yet. */
async function inPage() {
  const page = await browser.newPage();
  try {
    await page.goto(base);
    return await page.evaluate(async (samples, seed, address) => {
      const hex = (/** @type {Uint8Array} */ bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      const ink = await import(`${address}ink/ink.js`), { sealer } = await import(`${address}ink/seal.js`);
      const start = performance.now();
      await ink.warm();
      const warm = performance.now() - start, unpack = [], made = [];
      for (const { bytes } of samples) {
        const before = performance.now();
        await ink.unpack(Uint8Array.from(bytes.match(/../g) ?? [], (pair) => parseInt(pair, 16)));
        unpack.push(performance.now() - before);
      }
      const seal = await sealer(Uint8Array.from(seed));
      for (const { name, text, copies, sealed } of samples) made.push(hex((await ink.press(text, { name, copies, seal: sealed ? seal : null })).bytes));
      return { warm, unpack, made };
    }, SAMPLES.map((sample, i) => ({ ...sample, bytes: golden.samples[i].bytes })), [...TEST_SEED], base);
  } finally {
    await page.close();
  }
}

test("Chrome makes the golden bytes, and is quick enough", { timeout: 55000 }, async (t) => {
  // Other programs can only slow a page down, so the best of a few fresh pages is this machine's speed.
  let warm = Infinity;
  const unpack = SAMPLES.map(() => Infinity);
  for (let i = 0; i < 12 && (i < 3 || warm > 150 || Math.max(...unpack) > 40); i++) {
    const page = await inPage();
    assert.deepEqual(page.made, golden.samples.map((/** @type {any} */ sample) => sample.bytes));
    warm = Math.min(warm, page.warm);
    page.unpack.forEach((time, k) => { unpack[k] = Math.min(unpack[k], time); });
  }
  t.diagnostic(`${await browser.version()}: warm ${warm.toFixed(0)} ms, then unpack ${unpack.map((time) => time.toFixed(1)).join(", ")} ms`);
  assert.ok(warm <= 150, `warm ${warm} ms`);
  for (const time of unpack) assert.ok(time <= 40, `unpack ${time} ms`);
});
