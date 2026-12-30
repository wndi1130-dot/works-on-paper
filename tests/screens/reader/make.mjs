// Makes what these tests open, into made/, and only when the ink or the samples changed since the last time:
// the three things on the door printed by the real press at 150 dpi, and hand.mjpeg, what a phone sees when a hand holds it
// over the printed sheet. Chrome plays that film as its camera. node tests/screens/reader/make.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { layOut, openPress } from "../../../tools/print.mjs";
import { readSheet } from "../../../site/sheet/sheet.js";
import { endAfter, within } from "./chrome.mjs";
import { MADE, pressAll, stamp } from "./press.mjs";

const PICTURES = ["take_home_sheet", "storm_sheet", "little_oven_pizza"];
/** Where the four corners of the page are in a frame of 1080 x 1920. */
const CORNERS = [{ x: 118, y: 330 }, { x: 935, y: 262 }, { x: 1010, y: 1395 }, { x: 62, y: 1470 }];
const read = (/** @type {string} */ name) => JSON.parse(readFileSync(new URL(`../../../samples/${name}.json`, import.meta.url), "utf8"));

/** The pressed inks, with the pictures and the film of the same inks beside them. */
export async function makeAll() {
  const inks = await pressAll(), file = `${MADE}pictures.stamp`, now = stamp();
  if (existsSync(file) && readFileSync(file, "utf8") === now) return inks;
  const { going, slip, storm, pizza } = inks;
  const jobs = [
    { sheet: readSheet(read("take_home_sheet.network")), ink: going, keyId: going.keyId, slip: { person: "Kim Sun-ho", code: slip.code } },
    { sheet: readSheet(read("storm_sheet.network")), ink: storm, keyId: storm.keyId },
    { network: read("little_oven_pizza.network"), copies: read("little_oven_pizza.copies"), ink: pizza },
  ];
  mkdirSync(MADE, { recursive: true });
  const press = await openPress();
  try {
    for (const [i, job] of jobs.entries()) writeFileSync(`${MADE}${PICTURES[i]}.png`, await press.picture(await layOut(/** @type {any} */ (job)), { dpi: 150 }));
    const jpeg = Buffer.from(await press.page.evaluate(hold, readFileSync(`${MADE}take_home_sheet.png`).toString("base64"), CORNERS), "base64");
    writeFileSync(`${MADE}hand.jpg`, jpeg);
    writeFileSync(`${MADE}hand.mjpeg`, Buffer.concat(Array(6).fill(jpeg)));
    writeFileSync(file, now);
  } finally { await within(press.close(), 4000, "closing").catch(() => {}); } // the browser ends with this process
  return inks;
}

/** The sample pictures as the site will serve them. */
export const samples = () => Object.fromEntries(PICTURES.map((name) => [`samples/${name}.png`, readFileSync(`${MADE}${name}.png`)]));

/** Runs in the browser. The page seen from an angle, in true perspective and uneven light, on a kitchen table. @param {string} png @param {{ x: number, y: number }[]} corners */
async function hold(png, corners) {
  const { apply, homography } = await import(/** @type {string} */ ("/scan/scan.js"));
  const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
  const draw = (/** @type {number} */ w, /** @type {number} */ h) => { const c = new OffscreenCanvas(w, h); return { c, pen: /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true })) }; };
  const { width: pw, height: ph } = image, W = 1080, H = 1920;
  const from = draw(pw, ph), to = draw(W, H);
  from.pen.drawImage(image, 0, 0);
  const paper = from.pen.getImageData(0, 0, pw, ph).data, frame = to.pen.createImageData(W, H), out = frame.data;
  const back = homography(corners, [{ x: 0, y: 0 }, { x: pw, y: 0 }, { x: pw, y: ph }, { x: 0, y: ph }]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = apply(back, { x, y }), at = (y * W + x) * 4, light = 1.04 - 0.3 * (x / W) * (y / H) - 0.1 * (x / W);
    const inside = p.x >= 0 && p.y >= 0 && p.x < pw - 1 && p.y < ph - 1;
    const ix = p.x | 0, iy = p.y | 0, fx = p.x - ix, fy = p.y - iy;
    for (let c = 0; c < 3; c++) {
      let v = [122, 104, 88][c] + 6 * Math.sin(x / 31 + Math.sin(y / 170) * 3);
      if (inside) { const a = (iy * pw + ix) * 4 + c; v = (paper[a] * (1 - fx) + paper[a + 4] * fx) * (1 - fy) + (paper[a + pw * 4] * (1 - fx) + paper[a + pw * 4 + 4] * fx) * fy; }
      out[at + c] = v * light * 0.93 + (Math.random() - 0.5) * 7;
    }
    out[at + 3] = 255;
  }
  to.pen.putImageData(frame, 0, 0);
  const bytes = new Uint8Array(await (await to.c.convertToBlob({ type: "image/jpeg", quality: 0.86 })).arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
}

if (process.argv[1]?.endsWith("make.mjs")) { endAfter(65000); await makeAll(); console.log("made"); process.exit(0); }
