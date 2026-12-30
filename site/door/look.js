// What the phone's camera sees, and what can be read in it.
// The picture is made from the print file that lies on the door, with everything that lies on top of it drawn on top of it.
// Then the real scanner and the real reader get it. Nothing here knows the answer in advance.
import { unpack } from "../ink/ink.js";
import { open } from "../reader/open.js";
import { readCodes } from "../scan/scan.js";
import { NAME_FOLD, PAGE } from "../paper/geometry.js";
import { meet } from "./place.js";

/** @typedef {import("./place.js").Box} Box */
/** @typedef {{ image: HTMLImageElement, box: Box, folded: boolean }} Print a print file and where it lies */
/** @typedef {{ box: Box, turn: number, color: string, image?: HTMLImageElement | null, imageBox?: Box }} Cover something that lies on the paper; turn in degrees around its middle */

const WIDEST = 1500; // pixels: more than any phone camera gives the square, and quick to read

/**
 * The part of the door inside the window, at the sharpness of the print file.
 * @param {Box} window @param {Print} print @param {Cover[]} covers @param {string} ground the colour of the door
 * @returns {{ canvas: HTMLCanvasElement, scale: number }} scale: picture pixels for one page pixel
 */
export function lookAt(window, print, covers, ground) {
  const { image, box } = print;
  const scale = Math.min(image.naturalWidth / box.w, WIDEST / window.w);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(window.w * scale);
  canvas.height = Math.round(window.h * scale);
  const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { willReadFrequently: true }));
  pen.fillStyle = ground;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.scale(scale, scale);
  pen.translate(-window.x, -window.y);
  pen.save();
  if (print.folded) {
    // The corner is behind the page, so the door shows there.
    const cut = (NAME_FOLD / PAGE.w) * box.w;
    pen.beginPath();
    pen.moveTo(box.x, box.y);
    pen.lineTo(box.x + box.w - cut, box.y);
    pen.lineTo(box.x + box.w, box.y + cut);
    pen.lineTo(box.x + box.w, box.y + box.h);
    pen.lineTo(box.x, box.y + box.h);
    pen.closePath();
    pen.clip();
  }
  pen.drawImage(image, box.x, box.y, box.w, box.h);
  pen.restore();
  for (const cover of covers) if (meet(window, cover.box)) drawCover(pen, cover);
  pen.getImageData(0, 0, 1, 1); // the picture is finished here, so that making it is not counted as reading it
  return { canvas, scale };
}

/** @param {CanvasRenderingContext2D} pen @param {Cover} cover */
function drawCover(pen, { box, turn, color, image, imageBox }) {
  pen.save();
  pen.translate(box.x + box.w / 2, box.y + box.h / 2);
  pen.rotate((turn * Math.PI) / 180);
  if (image?.complete && image.naturalWidth && imageBox) pen.drawImage(image, imageBox.x, imageBox.y, imageBox.w, imageBox.h);
  else { pen.fillStyle = color; pen.fillRect(-box.w / 2, -box.h / 2, box.w, box.h); }
  pen.restore();
}

/**
 * @typedef {{ kind: "opened", opened: any, text: string, corners: { x: number, y: number }[], version: number, ms: { scan: number, open: number }, others: Seen[] }
 *   | { kind: "slip", person: string, digest: string, text: string, corners: { x: number, y: number }[], ms: { scan: number, open: number } }
 *   | { kind: "refused", error: any, corners: { x: number, y: number }[], ms: { scan: number, open: number } }
 *   | { kind: "nothing", ms: { scan: number, open: number } }} Seen
 */

/** The text after the # of a scanned address. @param {string} text */
const inkOf = (text) => text.slice(text.indexOf("#") + 1);

/** The name on the corner is a code of its own. @param {{ text: string, corners: { x: number, y: number }[] }} code @param {{ scan: number, open: number }} ms @returns {Promise<Seen | null>} */
async function slipIn({ text, corners }, ms) {
  try {
    const slip = await unpack(text);
    return slip.kind === "slip" ? { kind: "slip", person: slip.person, digest: slip.digest, text: inkOf(text), corners, ms } : null;
  } catch { return null; }
}

/**
 * Read a picture. Corners come back in the picture's own pixels. A sheet comes before a name slip when both are in it.
 * @param {HTMLCanvasElement | ImageBitmap | Blob} picture
 * @returns {Promise<Seen>}
 */
export async function readPicture(picture) {
  const start = performance.now();
  const codes = await readCodes(/** @type {any} */ (picture), { max: 2 });
  const scan = performance.now() - start;
  // A sheet comes before a name, also when it is refused: the name of a sheet that was changed is no news. Somebody else's code comes last, it may just lie in the picture.
  const rank = (/** @type {Seen} */ one) => (one.kind === "opened" ? 3 : one.kind === "slip" ? 1 : one.kind === "refused" && one.error?.code !== "not-ink" ? 2 : 0);
  /** @type {Seen | null} */ let first = null;
  /** @type {Seen[]} */ const others = [];
  for (const code of codes) {
    const at = performance.now();
    /** @type {Seen} */ let seen;
    try {
      const opened = await open(code.text);
      seen = { kind: "opened", opened, text: inkOf(code.text), corners: code.corners, version: code.version, ms: { scan, open: performance.now() - at }, others };
    } catch (error) {
      const ms = { scan, open: performance.now() - at };
      seen = await slipIn(code, ms) ?? { kind: "refused", error, corners: code.corners, ms };
    }
    if (!first || rank(seen) > rank(first)) { if (first) others.push(first); first = seen; } else others.push(seen);
  }
  return first ?? { kind: "nothing", ms: { scan, open: 0 } };
}
