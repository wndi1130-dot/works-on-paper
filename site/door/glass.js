// The phone in the visitor's hand. On a wide screen it is a slab that is dragged over the door.
// On a real phone it is a strip of glass across the page. Both move by transform only, one step per frame.
import { calm } from "../ui/dom.js";
import { ease, pace } from "./place.js";

/** @typedef {import("./place.js").Box} Box */
/** @typedef {import("./place.js").Slab} Slab */

const STARTS = 5; // pixels a pointer travels before it is a drag and not a tap

export class Glass {
  /**
   * @param {HTMLElement} node @param {{ window: HTMLElement, onTake: () => void, onMove: (at: { x: number, y: number }) => void, onDrop: () => void }} parts
   *   onTake: a hand took it. onMove: it is somewhere else, called once per frame. onDrop: the hand let go.
   */
  constructor(node, { window: pane, onTake, onMove, onDrop }) {
    this.node = node;
    this.pane = pane;
    this.onMove = onMove;
    this.onTake = onTake;
    this.onDrop = onDrop;
    this.at = { x: 0, y: 0 };
    this.strip = false;
    /** @type {Slab} */ this.slab = { w: 0, h: 0, glass: { x: 0, y: 0, w: 0, h: 0 } };
    this.frame = 0;
    /** @type {(() => void) | null} */ this.arrive = null;
    this.held = false;
    this.#listen();
  }

  /** Measure once; nothing is measured again while the phone moves. @param {{ w: number, h: number }} room @param {boolean} strip */
  measure(room, strip) {
    this.room = room;
    this.strip = strip;
    const { offsetWidth: w, offsetHeight: h } = this.node;
    this.slab = { w, h, glass: { x: this.pane.offsetLeft, y: this.pane.offsetTop, w: this.pane.offsetWidth, h: this.pane.offsetHeight } };
  }

  /** The window of the glass on the page. @returns {Box} */
  window() {
    const { glass } = this.slab;
    return { x: this.at.x + glass.x, y: this.at.y + glass.y, w: glass.w, h: glass.h };
  }

  /** Put it somewhere at once. @param {{ x: number, y: number }} to */
  put(to) {
    this.at = { x: this.strip ? 0 : to.x, y: to.y };
    this.node.style.transform = `translate3d(${this.at.x}px, ${this.at.y}px, 0)`;
    this.onMove(this.at);
  }

  /** Stop where it is. */
  stop() {
    cancelAnimationFrame(this.frame);
    this.arrive?.();
    this.arrive = null;
  }

  /** Move there as a hand would. Ends early when a hand takes it. @param {{ x: number, y: number }} to @param {number} [ms] @returns {Promise<void>} */
  glide(to, ms) {
    this.stop();
    const from = { ...this.at };
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    if (far < 1 || calm() || document.hidden) { this.put(to); return Promise.resolve(); }
    const takes = ms ?? pace(far);
    return new Promise((resolve) => {
      this.arrive = resolve;
      let start = 0;
      const step = (/** @type {number} */ now) => {
        start ||= now;
        const t = Math.min(1, (now - start) / takes), k = ease(t);
        this.put({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k });
        if (t < 1) this.frame = requestAnimationFrame(step);
        else { this.arrive = null; resolve(); }
      };
      this.frame = requestAnimationFrame(step);
    });
  }

  #listen() {
    const { node } = this;
    /** @type {{ id: number, x: number, y: number, from: { x: number, y: number }, moving: boolean } | null} */ let grip = null;
    let next = { x: 0, y: 0 }, due = 0;
    const draw = () => { due = 0; if (grip) this.put(next); };

    node.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const on = /** @type {Element} */ (event.target);
      // A finger scrolls a long answer; the frame around it still drags. Fields and choices keep their own gestures.
      if (on.closest("input, textarea, select") || (event.pointerType !== "mouse" && on.closest("[data-scrolls]"))) return;
      grip = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...this.at }, moving: false };
    });
    node.addEventListener("pointermove", (event) => {
      if (!grip || event.pointerId !== grip.id) return;
      const dx = event.clientX - grip.x, dy = event.clientY - grip.y;
      if (!grip.moving) {
        if (Math.hypot(dx, dy) < STARTS) return;
        // Only now a hand has taken it. A tap, on a language or on nothing, does not stop what the phone is doing.
        this.stop();
        this.onTake();
        grip.from = { ...this.at }; // it may have gone on by itself since the finger came down
        grip.moving = true;
        this.held = true;
        node.setPointerCapture(event.pointerId);
        node.classList.add("held");
      }
      next = this.#keep({ x: grip.from.x + dx, y: grip.from.y + dy });
      due ||= requestAnimationFrame(draw);
    });
    const end = (/** @type {PointerEvent} */ event) => {
      if (!grip || event.pointerId !== grip.id) return;
      const { moving } = grip;
      if (moving) { cancelAnimationFrame(due); due = 0; this.put(next); }
      grip = null;
      this.held = false;
      node.classList.remove("held");
      if (!moving) return;
      // The click that follows a drag is not a press on what was under the finger.
      node.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => node.removeEventListener("click", swallow, { capture: true }), 60);
      this.onDrop();
    };
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
    node.addEventListener("dragstart", (event) => event.preventDefault());
  }

  /** A hand may push it partly out of the picture, never so far that it is lost. @param {{ x: number, y: number }} at */
  #keep({ x, y }) {
    const { w, h } = this.slab, room = this.room ?? { w: 0, h: 0 };
    const lowest = this.strip ? room.h - h : room.h - h * 0.35;
    return { x: Math.min(Math.max(x, -w * 0.5), room.w - w * 0.5), y: Math.min(Math.max(y, this.strip ? 0 : -h * 0.4), lowest) };
  }

  /** @param {{ x: number, y: number }} by */
  nudge(by) {
    this.stop();
    this.put(this.#keep({ x: this.at.x + by.x, y: this.at.y + by.y }));
  }
}

/** @param {Event} event */
function swallow(event) { event.stopPropagation(); event.preventDefault(); }
