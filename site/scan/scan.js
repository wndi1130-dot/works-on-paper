// Pixels to text. The only file other parts import. See README.md.
import { ScanError } from "./errors.js";
import { apply, homography, invert } from "./math.js";
import { isPixels, newCanvas, toPixels } from "./raster.js";

export { Camera } from "./camera.js";
export { apply, homography, invert, ScanError };

/** @typedef {import("./decode.js").Code} Code */
/** @typedef {import("./raster.js").Source} Source */

const START_MS = 8000;  // a worker that has not said hello by then is not coming
const JOB_MS = 20000;   // far more than the largest picture needs

/** @typedef {{ worker: Worker, waiting: Map<number, { resolve: (value: any) => void, reject: (error: Error) => void, timer: ReturnType<typeof setTimeout> }> }} Desk */
/** @type {Promise<Desk | null> | null} */
let desk = null;
let lastId = 0;

/** Start the worker. Null when this place cannot run one: the page then does the work itself. @returns {Promise<Desk | null>} */
function openDesk() {
  desk ??= new Promise((resolve) => {
    if (typeof Worker === "undefined") return resolve(null);
    /** @type {Worker} */ let worker;
    try { worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); } catch { return resolve(null); }
    /** @type {Desk} */ const mine = { worker, waiting: new Map() };
    let ready = false;
    const giveUp = () => { silence(worker); resolve(null); };
    const timer = setTimeout(giveUp, START_MS);
    worker.onmessage = ({ data }) => {
      if (data.ready) { ready = true; clearTimeout(timer); return resolve(mine); }
      const one = mine.waiting.get(data.id);
      if (!one) return;
      mine.waiting.delete(data.id);
      clearTimeout(one.timer);
      if (data.error) one.reject(new ScanError(data.error.code, data.error.message));
      else one.resolve(data.value);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      clearTimeout(timer);
      if (ready) closeDesk(mine, new ScanError("failed", "The code reader stopped.")); else giveUp();
    };
  });
  return desk;
}

/** End a worker for good. What it still had to say may be in the queue already, and must not reach the next one. @param {Worker} worker */
function silence(worker) {
  worker.onmessage = worker.onerror = null;
  worker.terminate();
}

/** Drop a worker that broke or hangs. The next job starts a new one. @param {Desk} mine @param {Error} error */
function closeDesk(mine, error) {
  desk = null; // it is this one: a dropped worker is silenced and its jobs are gone, so nothing calls this for it twice
  silence(mine.worker);
  for (const one of mine.waiting.values()) { clearTimeout(one.timer); one.reject(error); }
  mine.waiting.clear();
}

/** @param {"warm" | "read" | "flatten"} name @param {any} job @param {Transferable[]} [move] */
async function ask(name, job, move = []) {
  const at = await openDesk();
  if (!at) return (await import("./jobs.js")).jobs[name](job);
  return new Promise((resolve, reject) => {
    const id = ++lastId;
    const timer = setTimeout(() => closeDesk(at, new ScanError("too-slow", "The picture took too long to read.")), JOB_MS);
    at.waiting.set(id, { resolve, reject, timer });
    try { at.worker.postMessage({ id, name, job }, move); } catch (error) { at.waiting.delete(id); clearTimeout(timer); reject(error); }
  });
}

/** What can be sent to the worker, and what is moved rather than copied. The caller's own pixels are never moved. @param {Source} source */
async function parcel(source) {
  const workerOpensFiles = typeof OffscreenCanvas !== "undefined";
  if (isPixels(source) || (source instanceof Blob && workerOpensFiles)) return { source, scale: 1, move: [] };
  const { width, height, data, scale } = await toPixels(source);
  return { source: { width, height, data }, scale, move: [/** @type {ArrayBuffer} */ (data.buffer)] };
}

/** Load the reader ahead of the first picture. @param {{ wasmBinary?: ArrayBuffer | Uint8Array }} [options] only for places that cannot fetch the file, such as Node */
export async function warm(options) {
  await ask("warm", options);
}

/**
 * Find and read the QR codes in a picture, the largest first. No code: an empty list. Not a picture: a ScanError.
 * @param {Source} source
 * @param {{ max?: number, budget?: number }} [options] budget: milliseconds after which no new attempt starts, as in decode.js
 * @returns {Promise<Code[]>} corners are top left, top right, bottom right, bottom left of the code itself, in source pixels
 */
export async function readCodes(source, { max = 4, budget } = {}) {
  const { source: sent, scale, move } = await parcel(source);
  /** @type {Code[]} */
  const codes = await ask("read", { source: sent, options: { max, budget } }, move);
  if (scale === 1) return codes;
  return codes.map((c) => ({ ...c, corners: c.corners.map((p) => ({ x: p.x * scale, y: p.y * scale })) }));
}

/**
 * The page seen square-on.
 * @param {Source} source the picture the code was read from
 * @param {Code} code from readCodes
 * @param {import("./marks.js").Geometry} geometry site/paper/geometry.js
 * @param {{ width?: number }} [options] of the flat page in pixels
 * @returns {Promise<{ canvas: HTMLCanvasElement | OffscreenCanvas, quality: { marks: number, found: string[], error: number }, map: number[] }>}
 *   quality.error: likely distance, in printed millimetres, at the worst corner of the page. map: nine numbers, apply(map, point on the canvas) is the point in the source.
 */
export async function flatten(source, code, geometry, { width = 1275 } = {}) {
  if (!(width >= 64 && width <= 4096)) throw new ScanError("bad-size", "The flat page can be 64 to 4096 pixels wide.");
  if (!(code?.corners?.length === 4 && code.corners.every((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)))) throw new ScanError("no-code", "The page can only be laid flat around a code that was read.");
  if (!(geometry?.PAGE && geometry.CODE && geometry.MARKS)) throw new ScanError("no-page", "The page can only be laid flat when its measures are known.");
  const { PAGE, CODE, MARKS, MARK } = geometry; // a module's namespace cannot be sent to a worker
  const plain = { PAGE: { ...PAGE }, CODE: { ...CODE }, MARKS: MARKS.map((m) => ({ ...m })), MARK };
  const { source: sent, scale, move } = await parcel(source);
  const corners = code.corners.map((p) => ({ x: p.x / scale, y: p.y / scale }));
  const { flat, quality, map } = await ask("flatten", { source: sent, code: { version: code.version, corners }, geometry: plain, width: Math.round(width) }, move);
  const canvas = newCanvas(flat.width, flat.height);
  const pen = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext("2d", { willReadFrequently: true }));
  if (!pen) throw new ScanError("too-big", "The flat page is too big for this device.");
  pen.putImageData(new ImageData(flat.data, flat.width, flat.height), 0, 0);
  return { canvas, quality, map: scale === 1 ? map : map.map((/** @type {number} */ v, /** @type {number} */ i) => (i < 6 ? v * scale : v)) };
}
