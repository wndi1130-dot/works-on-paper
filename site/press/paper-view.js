// The sheet on the table. It is the printed element itself, live from the first line. Lines stay in pencil until a person ticks them.
import { lineBox, renderSheet, settled } from "../paper/paper.js";
import { calm } from "../ui/dom.js";
import { setSheet } from "./draft.js";

/** A finished animation, or at once when the visitor asked for less movement. @param {HTMLElement} node @param {string} name */
const played = (node, name) => new Promise((done) => {
  node.classList.add(name);
  node.addEventListener("animationend", () => done(undefined), { once: true });
  setTimeout(done, 700); // a hidden tab plays nothing
});

export class PaperView {
  /** @param {{ bed: HTMLElement, host: HTMLElement, place: HTMLElement, block: HTMLElement }} parts */
  constructor({ bed, host, place, block }) {
    this.bed = bed;
    this.host = host;
    this.place = place;
    this.block = block;
    this.said = "";
  }
  /** @type {HTMLElement | null} */ paper = null;

  /**
   * Show a draft. Only a change of words lays the page out again; a tick only turns pencil into ink.
   * @param {import("./draft.js").Draft} draft
   * @returns {{ numbers: Map<number, number>, sheet: any, trouble: string | null }}
   */
  show(draft) {
    const { sheet, numbers } = setSheet(draft);
    if (!sheet) throw new Error("The draft has a head and cannot be read as a sheet.");
    const said = JSON.stringify([draft.head, sheet.lines.map((/** @type {any} */ l) => l.text)]);
    let trouble = null;
    if (said !== this.said) {
      try {
        this.#put(renderSheet(sheet));
        this.said = said;
      } catch (error) {
        if (/** @type {any} */ (error)?.code !== "too-long") throw error;
        trouble = /** @type {Error} */ (error).message;
      }
    }
    this.place.hidden = false;
    if (!trouble) for (const row of draft.rows) {
      const n = numbers.get(row.key);
      if (n) lineBox(/** @type {HTMLElement} */ (this.paper), n)?.classList.toggle("pencil", !row.ticked);
    }
    return { numbers, sheet, trouble };
  }

  /** The block comes down on the paper and rests there while the square is made. */
  async down() {
    if (calm()) return;
    this.block.hidden = false;
    this.block.className = "block";
    await played(this.block, "down");
  }

  /** The block lifts. With a pressed sheet the square is under it, without one the paper is as it was. @param {Awaited<ReturnType<typeof import("./readback.js").pressDraft>> | null} pressed */
  async up(pressed) {
    if (pressed) {
      const paper = renderSheet(pressed.sheet, { code: pressed.code, sizes: pressed.sizes, keyId: pressed.keyId });
      this.#put(paper);
      this.said = "";
      this.place.hidden = true;
      await settled(paper);
    }
    if (this.block.hidden) return;
    this.block.classList.remove("down");
    await played(this.block, "up");
    this.block.hidden = true;
  }

  /** @param {HTMLElement} paper */
  #put(paper) {
    this.paper = paper;
    this.host.replaceChildren(paper);
  }
}
