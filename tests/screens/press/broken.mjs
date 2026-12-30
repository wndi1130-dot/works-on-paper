/**
 * Runs in the page. What is wrong with the text on the card: words outside the card or their box, words over other words, words too small to read.
 * @returns {string[]}
 */
export function broken() {
  const card = /** @type {HTMLElement} */ (document.querySelector("#card .paper"));
  const inch = card.getBoundingClientRect().width / 3.5;
  const edge = card.getBoundingClientRect();
  const slack = inch * 0.02;
  /** @type {string[]} */
  const out = [];
  /** @type {{ box: Element, text: string, r: DOMRect }[]} */
  const words = [];
  const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent?.trim();
    const parent = /** @type {HTMLElement} */ (n.parentElement);
    if (!text || !parent.checkVisibility() || parent.closest(".hidden, .sr")) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const points = (parseFloat(getComputedStyle(parent).fontSize) / inch) * 72;
    if (points < 6) out.push(`too small, ${points.toFixed(1)} points: ${text.slice(0, 50)}`);
    if (/^(undefined|null|NaN)$|\[object|[\u0000-\u0008\u202A-\u202E]/.test(text)) out.push(`odd text: ${text.slice(0, 50)}`);
    const box = /** @type {Element} */ (parent.closest(".box") ?? card);
    const room = box.getBoundingClientRect();
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue;
      if (r.left < edge.left - 0.5 || r.right > edge.right + 0.5 || r.top < edge.top - 0.5 || r.bottom > edge.bottom + 0.5) out.push(`off the card: ${text.slice(0, 50)}`);
      else if (r.right > room.right + slack || r.bottom > room.bottom + slack * 2) out.push(`out of its box: ${text.slice(0, 50)}`);
      words.push({ box, text, r });
    }
  }
  const code = card.querySelector(".code")?.getBoundingClientRect();
  for (const [i, a] of words.entries()) {
    const over = (/** @type {DOMRect} */ b) => Math.min(a.r.right, b.right) - Math.max(a.r.left, b.left) > slack && Math.min(a.r.bottom, b.bottom) - Math.max(a.r.top, b.top) > slack * 2;
    if (code && over(code)) out.push(`over the square: ${a.text.slice(0, 50)}`);
    for (const b of words.slice(i + 1)) if (a.box !== b.box && over(b.r)) out.push(`${a.text.slice(0, 30)} over ${b.text.slice(0, 30)}`);
  }
  return [...new Set(out)];
}
