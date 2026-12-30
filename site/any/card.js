// From a network to a magnet card: pressed, read back from its own dots, opened by the reader's own first step, drawn.
import { HOME } from "../config.js";
import { makeCode } from "../ink/code.js";
import { InkError, press } from "../ink/ink.js";
import { PRIMER } from "../ink/primer.js";
import { toText } from "../ink/text.js";
import { cardOf } from "../paper/card.js";
import { renderCard } from "../paper/paper.js";
import { readBack } from "../press/readback.js";
import { open } from "../reader/open.js";
import { toolsFor } from "../reader/tools.js";
import { asksOf, firstTicks, printed } from "./asks.js";
import { cut, known, reportOf } from "./report.js";

/** A network that no square can hold, with its size. */
export class TooLarge extends Error {
  /** @param {string} message what it came to @param {number} most what the largest square holds, in bytes */
  constructor(message, most) {
    super(message);
    this.name = "TooLarge";
    this.most = most;
  }
}

/** How many bytes the largest square holds, found by asking the code maker. */
function mostBytes() {
  let fits = 1, not = 8000;
  while (not - fits > 1) {
    const middle = (fits + not) >> 1;
    if (makeCode(`${HOME}/r/#`, "A".repeat(middle), 40)) fits = middle;
    else not = middle;
  }
  return Math.floor((fits * 1000) / toText(new Uint8Array(1000)).length);
}

/**
 * @param {import("./read.js").Found} found @param {import("../ink/ink.js").Copies | null} [copies]
 * @returns {Promise<{ draw(ticks: boolean[]): HTMLElement, asks: import("./asks.js").Ask[], ticks: boolean[], report: import("./report.js").Report, title: string, text: string, digest: string, sizes: import("../ink/ink.js").Sizes, dots: number, known: number }>} draw: the card with the ticked questions on it, the square stays the same. known: the share of the network that every reader already carries, 0 to 1
 *   throws TooLarge, InkError, PressError or OpenError
 */
export async function makeCard({ name, text, site }, copies = null) {
  let pressed;
  try {
    pressed = await press(text, { name, copies, home: HOME });
  } catch (error) {
    if (!(error instanceof InkError) || error.code !== "too-big") throw error;
    throw new TooLarge(error.message, mostBytes());
  }
  await readBack(pressed, { name, network: JSON.parse(text) });
  const opened = await open(pressed.text);
  const { title, description } = opened.card;
  const report = reportOf(opened, toolsFor(opened));
  const asks = asksOf(opened.network, opened.card.asks, report.home);
  const facts = { ...cardOf(name, opened.network, opened.copies, site), title: cut(title, 60), description: cut(description, 150) };
  const draw = (/** @type {boolean[]} */ ticks) => renderCard({ ...facts, asks: printed(asks, ticks) }, { code: pressed.code, sizes: pressed.sizes });
  return { draw, asks, ticks: firstTicks(asks), report, title, text: pressed.text, digest: pressed.digest, sizes: pressed.sizes, dots: pressed.code.size, known: known(opened.networkText, PRIMER) / opened.networkText.length };
}
