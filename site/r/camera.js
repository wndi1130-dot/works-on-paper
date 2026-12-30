// The camera, full screen: the picture, four brackets that settle on the square, and nothing to read.
import { isSlip } from "../ink/text.js";
import { Camera, readCodes, warm } from "../scan/scan.js";
import { el, svg } from "../ui/dom.js";
import { t } from "../ui/words.js";
import { cover, inkIn } from "./state.js";

const STRANGER_MS = 1600; // how long a code that is not ours may be in view before we say so: another code may just be nearby
const SLIP_MS = 2600;     // how long the name on the corner may be all we see of a sheet: its large square is the harder one to read
const LOOK_MS = 700;      // no new attempt on a frame starts after this: the next frame may be better

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ text: string, corners: Point[], version: number, level: string }} Code */
/** @typedef {HTMLCanvasElement | OffscreenCanvas} Frame */
/** @typedef {{ frame: Frame, codes: Code[], view: CameraView, stranger?: false } | { stranger: true, view: CameraView } | null} Seen */

export class CameraView {
  /** @param {string} lang */
  constructor(lang) {
    this.camera = new Camera();
    this.video = /** @type {HTMLVideoElement} */ (el("video", { playsinline: true, muted: true, "aria-hidden": "true" }));
    this.brackets = svg("svg", { class: "brackets", "aria-hidden": "true", focusable: "false" }, ...[0, 1, 2, 3].map(() => svg("path")));
    this.live = el("p", { class: "sr", role: "status" }, t("looking", lang));
    this.closeButton = el("button", { type: "button", class: "camera-key", "aria-label": t("close", lang), on: { click: () => this.remove() } }, svg("svg", { viewBox: "0 0 24 24", width: 28, height: 28, "aria-hidden": "true" }, svg("path", { d: "M5 5l14 14M19 5L5 19" })));
    this.light = el("button", { type: "button", class: "camera-key light", "aria-label": t("light", lang), "aria-pressed": "false", hidden: true, on: { click: () => this.#torch() } }, svg("svg", { viewBox: "0 0 24 24", width: 28, height: 28, "aria-hidden": "true" }, svg("path", { d: "M8 3h8l-1 7h-6zM9 10v11h6V10M12 13v3" })));
    this.node = /** @type {HTMLDialogElement} */ (el("dialog", { class: "camera", "aria-label": t("looking", lang) }, this.video, this.brackets, this.live, this.closeButton, this.light));
    this.node.addEventListener("cancel", (event) => { event.preventDefault(); this.remove(); });
    this.lang = lang;
    this.open = true;
  }

  /** Start and look until one of our squares is seen. Null when the person closed it. @returns {Promise<Seen>} */
  async look() {
    this.before = /** @type {HTMLElement | null} */ (document.activeElement);
    document.body.append(this.node);
    this.node.showModal();
    this.#rest();
    this.resized = () => this.#rest();
    addEventListener("resize", this.resized);
    warm().catch(() => {}); // the reader loads while the person is asked for the camera; readCodes says so if it cannot
    try {
      await this.camera.start(this.video);
      this.light.hidden = !this.camera.hasTorch;
      return await this.#watch();
    } catch (error) {
      const closed = !this.open; // closing stops the camera, and whatever was waiting for it says so
      this.remove();
      if (closed) return null;
      throw error;
    }
  }

  /** @returns {Promise<Seen>} */
  async #watch() {
    let strangerSince = 0, slipSince = 0, slipSeen = -Infinity;
    while (this.open) {
      const frame = await this.camera.next();
      const codes = /** @type {Code[]} */ (await readCodes(frame, { max: 4, budget: LOOK_MS }));
      if (!this.open) break;
      const ours = codes.filter((code) => inkIn(code.text)), sheets = ours.filter((code) => !isSlip(inkIn(code.text) ?? "")), now = performance.now();
      if (ours.length) { if (now - slipSeen > STRANGER_MS) slipSince = now; slipSeen = now; }
      if (sheets.length || (ours.length && now - slipSince > SLIP_MS)) {
        this.#freeze(frame);
        this.#settle((sheets.length ? sheets : ours).reduce((a, b) => (b.version > a.version ? b : a)).corners, frame);
        this.live.textContent = t("found", this.lang);
        return { frame, codes: ours, view: this };
      }
      if (ours.length) { strangerSince = 0; this.#rest(); } else if (codes.length) {
        strangerSince ||= now;
        this.#settle(codes[0].corners, frame);
        if (now - strangerSince > STRANGER_MS) return { stranger: true, view: this };
      } else { strangerSince = 0; this.#rest(); }
    }
    return null;
  }

  /** The frame that was read is the one that stays on the screen. @param {Frame} frame */
  #freeze(frame) {
    const { size, scale, at } = this.toScreen(frame);
    const still = /** @type {HTMLCanvasElement} */ (el("canvas", { class: "still", "aria-hidden": "true", width: size.w, height: size.h }));
    still.getContext("2d", { willReadFrequently: true })?.drawImage(frame, 0, 0);
    still.style.width = `${size.w * scale}px`;
    still.style.height = `${size.h * scale}px`;
    const { x, y } = at({ x: 0, y: 0 });
    still.style.transform = `translate(${x}px, ${y}px)`;
    this.still = still;
    this.brackets.before(still);
  }

  async #torch() {
    const on = await this.camera.setTorch(this.light.getAttribute("aria-pressed") !== "true");
    this.light.setAttribute("aria-pressed", String(on));
  }

  /** Where a point of the frame is on the screen. @param {Frame} frame */
  toScreen(frame) {
    const size = { w: frame.width, h: frame.height };
    const { scale, x, y } = cover(size, { w: innerWidth, h: innerHeight });
    return { size, scale, at: (/** @type {Point} */ p) => ({ x: p.x * scale + x, y: p.y * scale + y }) };
  }

  /** Brackets waiting in the middle. */
  #rest() {
    const w = Math.min(innerWidth, innerHeight) * 0.62, x = (innerWidth - w) / 2, y = (innerHeight - w) / 2 - innerHeight * 0.04;
    this.node.classList.remove("tick");
    this.#brackets([{ x, y }, { x: x + w, y }, { x: x + w, y: y + w }, { x, y: y + w }]);
  }

  /** Brackets on the square. @param {Point[]} corners @param {Frame} frame */
  #settle(corners, frame) {
    const { at } = this.toScreen(frame);
    this.#brackets(corners.map(at), 1.09);
    this.node.classList.add("tick");
  }

  /** @param {Point[]} c @param {number} [grow] */
  #brackets(c, grow = 1) {
    const mid = { x: c.reduce((s, p) => s + p.x, 0) / 4, y: c.reduce((s, p) => s + p.y, 0) / 4 };
    const p = c.map((q) => ({ x: mid.x + (q.x - mid.x) * grow, y: mid.y + (q.y - mid.y) * grow }));
    this.brackets.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
    [...this.brackets.children].forEach((path, i) => {
      const at = p[i], a = p[(i + 1) % 4], b = p[(i + 3) % 4];
      const arm = (/** @type {Point} */ to) => `${(at.x + (to.x - at.x) * 0.2).toFixed(1)} ${(at.y + (to.y - at.y) * 0.2).toFixed(1)}`;
      const d = `M${arm(a)}L${at.x.toFixed(1)} ${at.y.toFixed(1)}L${arm(b)}`;
      path.setAttribute("d", d);
      /** @type {SVGPathElement} */ (path).style.setProperty("d", `path("${d}")`); // as a style it moves there instead of jumping
    });
  }

  /** Stop the camera and leave the screen. */
  remove() {
    if (!this.node.isConnected) return;
    this.open = false;
    this.camera.stop();
    if (this.resized) removeEventListener("resize", this.resized);
    if (this.node.open) this.node.close();
    this.node.remove();
    this.before?.focus?.({ preventScroll: true });
  }
}
