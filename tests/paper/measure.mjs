// What the tests of the paper measure in a real Chrome, and what must be true of every page.
import assert from "node:assert/strict";

/** Runs in the page: every box, and every rectangle of words with its size and colours, in inches. */
export function measure() {
  const paper = document.querySelector(".paper"), origin = paper.getBoundingClientRect(), inch = 96;
  const rect = (r) => ({ x: (r.left - origin.left) / inch, y: (r.top - origin.top) / inch, w: r.width / inch, h: r.height / inch });
  const boxes = [...paper.querySelectorAll(".box")].filter((b) => !b.matches(".stroke")).map((b) => ({ name: b.getAttribute("class").replace(/ (box|fit)/g, "") + (b.dataset.n ?? ""), ...rect(b.getBoundingClientRect()) }));
  const words = [], range = document.createRange(), walk = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, el = node.parentElement;
    if (!node.nodeValue.trim() || el.closest(".hidden, .hint")) continue;
    range.selectNodeContents(node);
    const style = getComputedStyle(el);
    let back = el;
    while (back && getComputedStyle(back).backgroundColor === "rgba(0, 0, 0, 0)") back = back.parentElement;
    const owner = el.closest(".box"), size = parseFloat(style.fontSize);
    for (const r of range.getClientRects()) {
      // A text rectangle is as high as the font's metrics. The letters fill about one em of it, figures only the height of a capital.
      const air = (r.height - size * (el.closest(".n") ? 0.7 : 1)) / 2;
      words.push({ text: node.nodeValue, owner: boxes.findIndex((b) => b.name === owner.getAttribute("class").replace(/ (box|fit)/g, "") + (owner.dataset.n ?? "")), part: el.closest(".n") ? "n" : el.closest(".slot")?.textContent ?? "", pt: size * 0.75, colour: style.color, back: getComputedStyle(back).backgroundColor, ...rect({ left: r.left, top: r.top + air, width: r.width, height: r.height - 2 * air }), box: rect(owner.getBoundingClientRect()) });
    }
  }
  const lines = [...paper.querySelectorAll("li[data-n]")].map((l) => ({ n: Number(l.dataset.n), text: l.querySelector(".said").textContent, pills: [...l.querySelectorAll(".pills .slot")].map((c) => c.querySelectorAll(".pill").length) }));
  return { boxes, words, lines, order: paper.textContent };
}
const luminance = (rgb) => { const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => { const c = (rgb.startsWith("color(") ? Number(v) : v / 255); return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const cross = (a, b, slack = 0.005) => a.x + a.w > b.x + slack && b.x + b.w > a.x + slack && a.y + a.h > b.y + slack && b.y + b.h > a.y + slack;

export function checkWords({ words }, page, name) {
  for (const w of words) {
    const at = `${name}: "${w.text}"`;
    assert.ok(w.pt >= 9.49, `${at} is ${w.pt.toFixed(2)} pt`);
    assert.ok(contrast(w.colour, w.back) >= 7, `${at} has contrast ${contrast(w.colour, w.back).toFixed(1)}`);
    const lean = 0.02 + w.pt * 0.0014; // typefaces do not centre their letters in quite the same place
    assert.ok(w.x >= w.box.x - 0.09 && w.x + w.w <= w.box.x + w.box.w + 0.01 && w.y >= w.box.y - lean && w.y + w.h <= w.box.y + w.box.h + lean, `${at} leaves its box: ${JSON.stringify([w.x, w.y, w.w, w.h, w.box])}`);
    assert.ok(w.x > 0.15 && w.y > 0.15 && w.x + w.w < page.w - 0.2 && w.y + w.h < page.h - 0.15, `${at} is too near the edge`);
  }
  words.forEach((a, i) => words.slice(i + 1).forEach((b) => assert.ok(!cross(a, b), `${name}: "${a.text}" touches "${b.text}"`)));
}
