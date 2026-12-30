// The papers on the door: which one is in front, where its lines are, what is marked on it.
import { CARD, CARD_CODE, CODE, NAME_FOLD, PAGE, SLIP } from "../paper/geometry.js";
import { renderSheet } from "../paper/paper.js";
import { readSheet } from "../sheet/sheet.js";
import { lineBoxes } from "./lens.js";

/** @typedef {import("./place.js").Box} Box */
/** @typedef {import("./place.js").Laid} Laid */

export class Paper {
  /** @param {HTMLElement} node */
  constructor(node) {
    this.node = node;
    this.name = /** @type {string} */ (node.dataset.paper);
    this.isCard = node.classList.contains("card");
    this.image = /** @type {HTMLImageElement} */ (node.querySelector(".print"));
    this.size = this.isCard ? CARD : PAGE;
    /** @type {Box} */ this.code = this.isCard ? square(CARD_CODE) : square(CODE);
    /** @type {HTMLElement | null} */ this.text = null;
    /** @type {Map<number, Box>} */ this.boxes = new Map();
    /** What the reader got out of the square, null until it was read. @type {any} */ this.opened = null;
    /** The sheet's own text, as scanned. */ this.ink = "";
    /** The sheet that `text` shows, as JSON. */ this.written = "";
    this.folded = false;
  }

  get front() { return this.node.dataset.place === "front"; }

  /** The same sheet as text, for screen readers and for the places of the lines. @param {any} sheet */
  write(sheet) {
    const same = JSON.stringify(sheet);
    if (this.text && same === this.written) return; // the square says what the published file said
    this.written = same;
    this.text = renderSheet(sheet, { lang: "en" });
    this.text.classList.add("words-only");
    this.node.querySelector(".as-text")?.replaceChildren(this.text);
    this.boxes = lineBoxes(this.text);
  }

  /** The published network file says the same as the square; it is there before anything is read. */
  async writeFromFile() {
    if (this.isCard || this.text) return;
    const reply = await fetch(`${this.name}.network.json`);
    if (!reply.ok || this.text) return;
    const sheet = readSheet(await reply.json());
    if (sheet && !this.text) this.write(sheet);
  }

  /** Where it lies when it is in front. Worked out, not measured, so it holds while the paper is still sliding there. @param {{ unit: number, x: number, y: number, zoom: number, cardX: number, cardY: number }} place @returns {Laid} */
  laid({ unit, x, y, zoom, cardX, cardY }) {
    return this.isCard ? { unit: unit * zoom, x: x + cardX * unit, y: y + cardY * unit } : { unit, x, y };
  }

  /** @param {number[]} lines the deciding one first */
  mark(lines) {
    const marks = this.node.querySelector(".marks");
    if (!marks || !this.text) return;
    marks.classList.remove("on");
    marks.replaceChildren();
    for (const n of lines) {
      const item = this.text.querySelector(`li[data-n="${n}"]`), box = this.boxes.get(n);
      if (!item || !box) continue;
      const urgent = item.classList.contains("urgent");
      for (const stroke of item.querySelectorAll(".stroke")) {
        const copy = /** @type {SVGElement} */ (stroke.cloneNode(true));
        const at = (/** @type {string} */ name) => Number(/** @type {SVGElement} */ (stroke).style.getPropertyValue(name));
        copy.setAttribute("class", urgent ? "on-black" : "");
        copy.style.setProperty("--x", String(box.x + at("--x")));
        copy.style.setProperty("--y", String(box.y + at("--y")));
        marks.append(copy);
      }
    }
    void marks.getBoundingClientRect(); // so that the stroke starts from nothing
    marks.classList.add("on");
  }

  unmark() { this.mark([]); }

  /** @param {boolean} folded */
  fold(folded) {
    this.folded = folded;
    this.node.classList.toggle("folded", folded);
    const corner = this.node.querySelector(".corner");
    corner?.setAttribute("aria-pressed", String(folded));
  }
}

/** @param {{ x: number, y: number, size: number }} code @returns {Box} */
const square = ({ x, y, size }) => ({ x, y, w: size, h: size });

/** The name code, in inches, and how far the fold cuts into the page. */
export const NAME_CODE = square(SLIP);
export const FOLD = NAME_FOLD;
