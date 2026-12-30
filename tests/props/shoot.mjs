// Photographs tests/props/compose.html with the Chrome on this computer.
//   node tests/props/shoot.mjs            compose.png, compose-dim.png, compose-long.png
//   node tests/props/shoot.mjs out.png "?dim" [scale]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const HERE = join(ROOT, "tests/props");
const TYPES = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".webp": "image/webp" };
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const server = createServer(async (request, response) => {
  try {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname)));
    if (!file.startsWith(ROOT)) throw new Error("outside");
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const [out, query = "", scale = "1"] = process.argv.slice(2);
const jobs = out ? [[resolve(out), query, Number(scale)]]
  : [[join(HERE, "compose.png"), "", 1], [join(HERE, "compose-dim.png"), "?dim", 1], [join(HERE, "compose-long.png"), "?long", 1]];
let browser;
try {
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-first-run", "--disable-extensions"] });
  const page = await browser.newPage();
  page.on("pageerror", (error) => { console.error(error); process.exitCode = 1; });
  for (const [path, search, deviceScaleFactor] of jobs) {
    await page.setViewport({ width: 1440, height: search.includes("long") ? 1800 : 900, deviceScaleFactor });
    await page.goto(`http://127.0.0.1:${server.address().port}/tests/props/compose.html${search}`);
    await page.waitForSelector("html[data-ready]", { timeout: 20000 });
    await page.screenshot({ path });
    console.log(path);
  }
} finally {
  await browser?.close();
  server.close();
}
