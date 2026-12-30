// Any picture the browser knows, as plain pixels. The only file here that touches a canvas for reading.
import { ScanError } from "./errors.js";

// Safari's largest canvas is 4096 x 4096. More than this adds nothing: a whole page is then still about 300 dots an inch.
export const MOST_PIXELS = 16_000_000;

/** @typedef {ImageData | ImageBitmap | HTMLCanvasElement | OffscreenCanvas | HTMLVideoElement | HTMLImageElement | Blob} Source */
/** @typedef {import("./pixels.js").Pixels & { scale: number }} Raster scale: source pixels to one of these */

/** @param {number} width @param {number} height @returns {HTMLCanvasElement | OffscreenCanvas} */
export function newCanvas(width, height) {
  if (typeof document === "undefined") {
    if (typeof OffscreenCanvas === "undefined") throw new ScanError("not-a-picture", "Only plain pixels can be read here.");
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** @param {any} source @returns {[number, number]} */
function sizeOf(source) {
  if (typeof source?.videoWidth === "number") return [source.videoWidth, source.videoHeight];
  if (typeof source?.naturalWidth === "number") return [source.naturalWidth, source.naturalHeight];
  return [Number(source?.width), Number(source?.height)];
}

/** Four bytes for every pixel of a whole, positive size. @param {any} source */
export const isPixels = (source) => (source?.data instanceof Uint8ClampedArray || source?.data instanceof Uint8Array)
  && Number.isInteger(source.width) && Number.isInteger(source.height) && source.width > 0 && source.height > 0 && source.data.length === source.width * source.height * 4;

/** @param {Source} source @returns {Promise<Raster>} */
export async function toPixels(source) {
  if (isPixels(source)) {
    const { width, height, data } = /** @type {ImageData} */ (source);
    return { width, height, data: /** @type {Uint8ClampedArray} */ (data), scale: 1 };
  }
  if (ArrayBuffer.isView(/** @type {any} */ (source)?.data)) throw new ScanError("not-a-picture", "These pixels do not fit their size.");
  if (source instanceof Blob) {
    /** @type {ImageBitmap} */ let bitmap;
    try { bitmap = await createImageBitmap(source); } catch { throw new ScanError("not-a-picture", "This file could not be opened as a picture."); }
    try { return draw(bitmap); } finally { bitmap.close(); }
  }
  return draw(/** @type {CanvasImageSource} */ (source));
}

/** @param {CanvasImageSource} image @returns {Raster} */
function draw(image) {
  const [w, h] = sizeOf(image);
  if (!(w > 0 && h > 0)) throw new ScanError("not-a-picture", "There is no picture here yet.");
  const scale = Math.max(1, Math.sqrt((w * h) / MOST_PIXELS));
  const width = Math.max(1, Math.floor(w / scale)), height = Math.max(1, Math.floor(h / scale));
  const canvas = newCanvas(width, height);
  const pen = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext("2d", { willReadFrequently: true }));
  if (!pen) throw new ScanError("too-big", "The picture is too big for this device.");
  try {
    pen.fillStyle = "#fff"; // under see-through pictures
    pen.fillRect(0, 0, width, height);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, width, height);
    return { width, height, data: pen.getImageData(0, 0, width, height).data, scale };
  } catch (error) {
    const { name } = /** @type {Error} */ (error);
    if (name === "SecurityError") throw new ScanError("not-ours", "This picture belongs to another site and cannot be read.");
    if (name === "TypeError" || name === "InvalidStateError") throw new ScanError("not-a-picture", "This could not be opened as a picture.");
    throw new ScanError("too-big", "The picture is too big for this device.");
  } finally {
    canvas.width = canvas.height = 0; // Safari frees canvas memory only this way
  }
}
