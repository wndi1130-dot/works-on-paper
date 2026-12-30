// The rear camera, one sharp frame at a time.
// Frames are judged as they come in; next() hands out the sharpest of the last few, so a shaking hand costs a moment and not the scan.
import { ScanError } from "./errors.js";
import { newCanvas } from "./raster.js";

const KEEP = 3;         // frames to choose from
const EVERY_MS = 90;    // about eleven a second: enough choice, little heat
const WAIT_MS = 6000;   // a camera that shows nothing for this long is not going to
const PATCH = 384;      // side of the piece whose sharpness is measured, in camera pixels

/** @type {Record<string, [string, string]>} */
const REFUSALS = {
  NotAllowedError: ["camera-denied", "The camera is not allowed for this page. You can open a picture instead."],
  SecurityError: ["camera-denied", "The camera is not allowed for this page. You can open a picture instead."],
  NotFoundError: ["no-camera", "No camera was found. You can open a picture instead."],
  OverconstrainedError: ["no-camera", "No camera was found. You can open a picture instead."],
  NotReadableError: ["camera-busy", "The camera is in use by another app. Close it and try again."],
  AbortError: ["camera-busy", "The camera could not be started. Try again."],
};

/**
 * How sharp a grey patch is: the energy of its fine detail against its contrast, so that a darker frame is not a worse one.
 * @param {Uint8ClampedArray | Uint8Array} rgba @param {number} width @param {number} height
 */
export function sharpness(rgba, width, height) {
  let fine = 0, sum = 0, squares = 0, n = 0;
  /** @param {number} x @param {number} y green stands for all: it is the least noisy */
  const at = (x, y) => rgba[(y * width + x) * 4 + 1];
  for (let y = 2; y < height - 2; y += 2) for (let x = 2; x < width - 2; x += 2) {
    const v = at(x, y), d = 4 * v - at(x - 2, y) - at(x + 2, y) - at(x, y - 2) - at(x, y + 2); // two pixels apart, so grain counts less than edges
    fine += d * d; sum += v; squares += v * v; n++;
  }
  if (!n) return 0;
  return fine / n / (squares / n - (sum / n) ** 2 + 60);
}

/** @typedef {{ canvas: HTMLCanvasElement | OffscreenCanvas, sharp: number, at: number }} Frame */

export class Camera {
  /** @type {HTMLVideoElement | null} */ #video = null;
  /** @type {MediaStream | null} */ #stream = null;
  /** @type {Frame[]} */ #frames = [];
  /** @type {(HTMLCanvasElement | OffscreenCanvas)[]} */ #spare = [];
  /** @type {HTMLCanvasElement | OffscreenCanvas | null} */ #lent = null;
  /** @type {{ resolve: (canvas: HTMLCanvasElement | OffscreenCanvas) => void, reject: (error: Error) => void, timer: ReturnType<typeof setTimeout> }[]} */ #waiting = [];
  #patch = newCanvasLater();
  #run = 0;      // every start and stop is a new run; whatever belongs to an old one gives up by itself
  #seen = 0;     // frames since the last one handed out
  #last = 0;
  #torch = false;

  /** True while frames are coming in. */
  get running() { return this.#stream !== null; }
  /** Is there a lamp that can be switched on? Known only after start(). */
  get hasTorch() { return /** @type {any} */ (this.#track()?.getCapabilities?.())?.torch === true; }
  get torch() { return this.#torch; }

  /** Start the rear camera and show it. Asks for permission the first time. @param {HTMLVideoElement} video */
  async start(video) {
    this.stop();
    const run = ++this.#run;
    if (typeof video?.play !== "function") throw new ScanError("no-camera", "There is no place on this page to show the camera picture.");
    if (!navigator.mediaDevices?.getUserMedia) throw new ScanError("no-camera", "This browser gives no camera to this page. You can open a picture instead.");
    /** @type {MediaStream} */ let stream;
    try {
      // A page across the short side of 1440 pixels gives four pixels to a module of a version 17 code.
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1440 } } });
    } catch (error) {
      if (run !== this.#run) throw stopped();
      const [code, message] = REFUSALS[/** @type {Error} */ (error)?.name] ?? ["camera-busy", "The camera could not be started. Try again."];
      throw new ScanError(code, message);
    }
    if (run !== this.#run) { release(stream); throw stopped(); } // stop() came while the person was still being asked
    this.#stream = stream;
    this.#video = video;
    const track = stream.getVideoTracks()[0];
    if (!track) { this.#end(stopped()); throw new ScanError("no-camera", "No camera was found. You can open a picture instead."); }
    track.addEventListener("ended", () => { if (run === this.#run) this.#end(new ScanError("camera-lost", "The camera was switched off.")); });
    await tune(track);
    if (run !== this.#run) throw stopped();
    // Safari plays inline and without a tap only when all three are set before the stream.
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.srcObject = stream;
    try { await video.play(); } catch (error) {
      if (run !== this.#run) throw stopped();
      this.#end(stopped());
      throw new ScanError("camera-busy", "The camera picture could not be shown. Tap to try again.");
    }
    if (run !== this.#run) throw stopped();
    this.#watch(run);
  }

  /** Switch everything off and give the camera back. Safe to call at any time. */
  stop() { this.#end(stopped()); }

  /**
   * The sharpest of the last few frames, as a canvas readCodes and flatten take. It stays as it is until next() is called again;
   * then its memory is used for new frames.
   * @returns {Promise<HTMLCanvasElement | OffscreenCanvas>}
   */
  next() {
    if (!this.#stream) return Promise.reject(stopped());
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#waiting = this.#waiting.filter((w) => w.timer !== timer);
        reject(new ScanError("camera-lost", "The camera shows no picture."));
      }, WAIT_MS);
      this.#waiting.push({ resolve, reject, timer });
      this.#serve();
    });
  }

  /** @param {boolean} on @returns {Promise<boolean>} whether the lamp is on now */
  async setTorch(on) {
    const track = this.#track(), run = this.#run;
    if (!track || !this.hasTorch) return false;
    let done = true;
    try { await track.applyConstraints(/** @type {any} */ ({ advanced: [{ torch: on }] })); } catch { done = false; } // the lamp may be taken; it stays as it was
    if (run !== this.#run) return false; // stopped meanwhile, and the lamp with it
    if (done) this.#torch = on;
    return this.#torch;
  }

  #track() { return this.#stream?.getVideoTracks()[0]; }

  /** @param {number} run */
  #watch(run) {
    const video = /** @type {HTMLVideoElement} */ (this.#video);
    const again = () => {
      if (run !== this.#run) return;
      if (typeof video.requestVideoFrameCallback === "function") video.requestVideoFrameCallback(look); else setTimeout(look, EVERY_MS);
    };
    const look = () => {
      if (run !== this.#run) return;
      const now = performance.now();
      if (now - this.#last >= EVERY_MS && video.videoWidth > 0 && video.readyState >= 2) { this.#last = now; this.#take(video, now); }
      again();
    };
    again();
  }

  /** @param {HTMLVideoElement} video @param {number} now */
  #take(video, now) {
    const { videoWidth: w, videoHeight: h } = video, side = Math.min(PATCH, w, h);
    const canvas = this.#spare.pop() ?? newCanvas(w, h);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } // the phone was turned
    const pen = /** @type {CanvasRenderingContext2D | null} */ (canvas.getContext("2d", { willReadFrequently: true }));
    const patch = this.#patch(side), close = /** @type {CanvasRenderingContext2D | null} */ (patch.getContext("2d", { willReadFrequently: true }));
    if (!pen || !close) return this.#end(new ScanError("too-big", "This device has no memory left for the camera picture."));
    pen.drawImage(video, 0, 0, w, h);
    close.drawImage(canvas, (w - side) / 2, (h - side) / 2, side, side, 0, 0, side, side);
    this.#frames.push({ canvas, sharp: sharpness(close.getImageData(0, 0, side, side).data, side, side), at: now });
    if (this.#frames.length > KEEP) this.#spare.push(/** @type {Frame} */ (this.#frames.shift()).canvas);
    this.#seen++;
    this.#serve();
  }

  #serve() {
    if (!this.#waiting.length || this.#seen < KEEP || !this.#frames.length) return;
    const best = this.#frames.reduce((a, b) => (b.sharp > a.sharp ? b : a));
    this.#frames = this.#frames.filter((f) => f !== best);
    if (this.#lent) this.#spare.push(this.#lent);
    this.#lent = best.canvas;
    this.#seen = this.#frames.filter((f) => f.at > best.at).length; // only frames newer than this one count for the next choice
    const old = this.#frames.filter((f) => f.at <= best.at);
    this.#frames = this.#frames.filter((f) => f.at > best.at);
    this.#spare.push(...old.map((f) => f.canvas));
    for (const one of this.#waiting.splice(0)) { clearTimeout(one.timer); one.resolve(best.canvas); }
  }

  /** @param {ScanError} why told to everyone still waiting for a frame */
  #end(why) {
    this.#run++;
    if (this.#stream) release(this.#stream);
    if (this.#video && this.#video.srcObject === this.#stream) { this.#video.pause(); this.#video.srcObject = null; }
    this.#stream = null;
    this.#video = null;
    this.#torch = false;
    this.#seen = 0;
    for (const canvas of [...this.#spare, ...this.#frames.map((f) => f.canvas)]) canvas.width = canvas.height = 0; // Safari frees canvas memory only this way
    this.#spare = [];
    this.#frames = [];
    this.#lent = null; // the last frame handed out stays readable: it may still be on its way through readCodes
    for (const one of this.#waiting.splice(0)) { clearTimeout(one.timer); one.reject(why); }
  }
}

const stopped = () => new ScanError("camera-stopped", "The camera was stopped.");

/** @param {MediaStream} stream */
const release = (stream) => stream.getTracks().forEach((track) => track.stop());

/** One small canvas, made when it is first needed. */
function newCanvasLater() {
  /** @type {HTMLCanvasElement | OffscreenCanvas | null} */ let canvas = null;
  return (/** @type {number} */ side) => { if (!canvas || canvas.width !== side) canvas = newCanvas(side, side); return canvas; };
}

/** Keep focusing by itself, and use more pixels when the camera gave few but has more. @param {MediaStreamTrack} track */
async function tune(track) {
  const can = /** @type {any} */ (track.getCapabilities?.() ?? {}), is = track.getSettings?.() ?? {};
  const longest = Math.max(is.width ?? 0, is.height ?? 0), most = Math.max(can.width?.max ?? 0, can.height?.max ?? 0);
  if (longest && longest < 1900 && most > longest) try { await track.applyConstraints({ facingMode: { ideal: "environment" }, width: { ideal: Math.min(most, 3840) } }); } catch { /* it stays as it was */ }
  if (can.focusMode?.includes?.("continuous")) try { await track.applyConstraints(/** @type {any} */ ({ advanced: [{ focusMode: "continuous" }] })); } catch { /* it focuses its own way */ }
}
