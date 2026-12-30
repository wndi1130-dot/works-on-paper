// The scanner in a real Chrome, under the policy of the real host.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { drawPage, geometry, makeCode, shoot } from "../../bench/scan/world.mjs";

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", ROOT = fileURLToPath(new URL("../../", import.meta.url));
const POLICY = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self' blob:; media-src 'self' blob:";
const TYPES = { ".js": "text/javascript", ".wasm": "application/wasm" };
const skip = !existsSync(CHROME) && "Chrome is not installed here";

const geo = await geometry(), code = makeCode(17), print = drawPage(geo, code);
const still = shoot(geo, print, { width: 1500, height: 2000, tilt: 35, axis: 60, roll: 5, blur: 0.8, noise: 6, light: 0.5 }, 11);
/** @type {import("node:http").Server} */ let server;
/** @type {import("puppeteer-core").Browser} */ let browser;
let origin = "", folder = "";
const outside = []; // requests to anywhere else

/** A film for the fake camera: grey frames, most of them shaken, one sharp. */
async function film(file) {
  const W = 1920, H = 1080, out = await open(file, "w");
  await out.write(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420mpeg2\n`);
  const [shaken, sharp] = [4, 0.8].map((blur) => shoot(geo, print, { width: W, height: H, aim: "code", fill: 0.6, tilt: 20, axis: 30, blur, noise: 5 }, 12).gray);
  for (const gray of [shaken, shaken, sharp, shaken, shaken, sharp]) {
    await out.write("FRAME\n");
    await out.write(gray.data.map((v) => 16 + (v * 219) / 255));
    await out.write(new Uint8Array((W * H) / 2).fill(128));
  }
  await out.close();
}

before(async () => {
  if (skip) return;
  folder = await mkdtemp(join(tmpdir(), "scan-"));
  await film(join(folder, "camera.y4m"));
  server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, "http://x");
    response.setHeader("content-security-policy", POLICY);
    if (pathname === "/") { response.setHeader("content-type", "text/html"); return response.end("<!doctype html><title>scan</title><video id=v></video><script type=module src=/tests/scan/page.js></script>"); }
    if (pathname === "/still") { response.setHeader("content-type", "application/octet-stream"); return response.end(still.gray.data); }
    const file = join(ROOT, normalize(pathname));
    try { const body = await readFile(file); response.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream"); response.end(body); } catch { response.statusCode = 404; response.end(); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${join(folder, "camera.y4m")}`] });
});

after(async () => {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  if (folder) await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** A fresh page with the scanner loaded. @param {() => void} [first] runs before anything else */
async function open_(first) {
  const page = await browser.newPage(), complaints = [];
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) complaints.push(m.text()); });
  page.on("pageerror", (e) => complaints.push(String(e)));
  page.on("request", (r) => { const u = r.url(); if (!u.startsWith(origin) && !/^(blob|data):/.test(u)) outside.push(u); });
  if (first) await page.evaluateOnNewDocument(first);
  await page.goto(origin);
  await page.waitForFunction("window.scan");
  return { page, complaints };
}

test("a still picture: as a file, a canvas, a bitmap and an image; then flat", { skip, timeout: 60000 }, async () => {
  const { page, complaints } = await open_();
  const seen = await page.evaluate(async (geo) => {
    const { scan, picture, blobOf } = window, canvas = await picture(), out = {};
    const blob = await blobOf(canvas), bitmap = await createImageBitmap(canvas);
    const image = new Image(); image.src = URL.createObjectURL(blob); await image.decode();
    let start = performance.now();
    await scan.warm(); out.warm = performance.now() - start;
    for (const [name, source] of Object.entries({ blob, canvas, bitmap, image })) { start = performance.now(); const codes = await scan.readCodes(source); out[name] = { text: codes[0]?.text, corners: codes[0]?.corners, ms: performance.now() - start }; }
    start = performance.now();
    const flat = await scan.flatten(blob, (await scan.readCodes(blob))[0], geo);
    out.flat = { ms: performance.now() - start, width: flat.canvas.width, height: flat.canvas.height, quality: flat.quality, again: (await scan.readCodes(flat.canvas))[0]?.text, spot: scan.apply(flat.map, { x: 0, y: 0 }) };
    out.bitmapStillOpen = bitmap.width > 0;
    return out;
  }, { PAGE: geo.PAGE, CODE: geo.CODE, MARKS: geo.MARKS, MARK: 0.2 });
  for (const name of ["blob", "canvas", "bitmap", "image"]) assert.equal(seen[name].text, code.text, name);
  assert.equal(seen.flat.width, 1275);
  assert.equal(seen.flat.height, 1650);
  assert.equal(seen.flat.quality.marks, 4);
  assert.equal(seen.flat.again, code.text);
  const corner = still.truth({ x: 0, y: 0 });
  assert.ok(Math.hypot(seen.flat.spot.x - corner.x, seen.flat.spot.y - corner.y) < 6);
  assert.ok(seen.bitmapStillOpen);
  assert.deepEqual(complaints, []);
  console.log(`warm ${seen.warm.toFixed(0)} ms, file ${seen.blob.ms.toFixed(0)} ms, canvas ${seen.canvas.ms.toFixed(0)} ms, read and flatten ${seen.flat.ms.toFixed(0)} ms`);
  await page.close();
});

test("the camera: a sharp frame decodes, stop() gives the camera back", { skip, timeout: 60000 }, async () => {
  const { page, complaints } = await open_();
  const seen = await page.evaluate(async () => {
    const { scan } = window, video = document.querySelector("video"), camera = new scan.Camera(), out = { frames: [] };
    await camera.start(video);
    out.inline = video.playsInline && video.muted;
    const track = video.srcObject.getVideoTracks()[0];
    for (let i = 0; i < 4; i++) { const frame = await camera.next(); const codes = await scan.readCodes(frame); out.frames.push({ size: [frame.width, frame.height], text: codes[0]?.text }); }
    out.torch = [camera.hasTorch, await camera.setTorch(true)];
    await camera.next(); // right after one was handed out there cannot be three new ones yet, so the next has to wait
    const late = camera.next().then(() => "frame", (e) => e.code);
    camera.stop();
    out.late = await late;
    out.after = [camera.running, track.readyState, video.srcObject === null, await camera.next().catch((e) => e.code)];
    const quick = camera.start(video).then(() => "started", (e) => e.code); // stopped while the browser still asks
    camera.stop();
    out.quick = await quick;
    await camera.start(video); // and it can be started again
    out.again = (await camera.next()).width;
    camera.stop();
    return out;
  });
  assert.ok(seen.inline);
  assert.ok(seen.frames.filter((f) => f.text === code.text).length >= 3, JSON.stringify(seen.frames.map((f) => [f.size, Boolean(f.text)])));
  assert.deepEqual(seen.torch, [false, false]);
  assert.equal(seen.late, "camera-stopped");
  assert.deepEqual(seen.after, [false, "ended", true, "camera-stopped"]);
  assert.equal(seen.quick, "camera-stopped");
  assert.ok(seen.again > 0);
  assert.deepEqual(complaints, []);
  await page.close();
});

test("a camera that is refused says so", { skip, timeout: 30000 }, async () => {
  const { page } = await open_(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("no", "NotAllowedError"); }; });
  assert.equal(await page.evaluate(() => new window.scan.Camera().start(document.querySelector("video")).catch((e) => e.code)), "camera-denied");
  await page.close();
});

for (const [name, first] of Object.entries({
  "there is no Worker": () => { delete window.Worker; },
  "the worker file does not load": () => { const Real = window.Worker; window.Worker = function () { return new Real("/nowhere.js", { type: "module" }); }; },
})) test(`it still reads when ${name}`, { skip, timeout: 60000 }, async () => {
  const { page } = await open_(first);
  assert.equal(await page.evaluate(async () => { const c = await window.picture(); return (await window.scan.readCodes(await window.blobOf(c)))[0]?.text; }), code.text);
  await page.close();
});

test("a page without a code, 40 megapixels, and files that are no pictures all end politely", { skip, timeout: 60000 }, async () => {
  const { page, complaints } = await open_();
  const seen = await page.evaluate(async () => {
    const { scan, picture, blobOf } = window, out = {};
    const said = (source) => scan.readCodes(source).then((c) => c.length, (e) => [e.name, e.code, e.message]);
    const blank = new OffscreenCanvas(1200, 1600); blank.getContext("2d").fillRect(0, 0, 10, 10);
    out.none = await said(await blobOf(blank));
    const small = await picture(), big = new OffscreenCanvas(5478, 7304), pen = big.getContext("2d");
    pen.drawImage(small, 0, 0, big.width, big.height);
    const file = await blobOf(big, "image/jpeg"); big.width = big.height = 0;
    const start = performance.now(), codes = await scan.readCodes(file);
    out.huge = { ms: performance.now() - start, text: codes[0]?.text, corner: codes[0]?.corners[0] };
    out.garbage = await said(new Blob([new Uint8Array(5000).map((_, i) => i * 37)], { type: "image/png" }));
    out.empty = await said(new Blob([]));
    out.text = await said(new Blob(["hello"], { type: "text/plain" }));
    out.torn = await said((await blobOf(small)).slice(0, 4000));
    out.video = await said(document.createElement("video"));
    out.after = (await scan.readCodes(small))[0]?.text; // and the reader is still well
    return out;
  });
  assert.equal(seen.none, 0);
  assert.equal(seen.huge.text, code.text);
  const m = geo.CODE.size / (code.size + 8), corner = still.truth({ x: geo.CODE.x + 4 * m, y: geo.CODE.y + 4 * m }), k = 5478 / 1500;
  assert.ok(Math.hypot(seen.huge.corner.x - corner.x * k, seen.huge.corner.y - corner.y * k) < 8);
  for (const name of ["garbage", "empty", "text", "video"]) assert.deepEqual(seen[name].slice(0, 2), ["ScanError", "not-a-picture"], name);
  assert.ok(seen.torn === 0 || seen.torn[1] === "not-a-picture", String(seen.torn));
  assert.equal(seen.after, code.text);
  assert.deepEqual(complaints, []);
  console.log(`40 megapixels ${seen.huge.ms.toFixed(0)} ms`);
  await page.close();
});

test("nothing was asked of any other address", { skip }, () => assert.deepEqual(outside, []));
