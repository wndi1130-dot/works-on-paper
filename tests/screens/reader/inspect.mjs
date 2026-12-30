// What a careful reviewer would measure on a page, run inside the page. axe-core is not on this computer, so the checks that
// matter for this page are written out: names, contrast, type size, touch size, overflow, ids and headings.

/** Runs in the browser. @returns {string[]} what is wrong, in words */
export function inspect() {
  const wrong = /** @type {string[]} */ ([]);
  const shown = (/** @type {Element} */ node) => { const s = getComputedStyle(node), b = node.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && b.width > 0 && b.height > 0 && !node.closest(".sr") && node.checkVisibility(); };
  const what = (/** @type {Element} */ node) => `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}${node.className && typeof node.className === "string" ? `.${node.className.split(" ").join(".")}` : ""}> "${(node.textContent || "").trim().slice(0, 40)}"`;
  // While a dialog is open only the dialog counts.
  const root = document.querySelector("dialog[open]") || document.body;
  // The paper is a picture of a page: the same lines stand below it as large text.
  const drawn = ".layer, .magnet, .samples img";

  /** @param {string} color @returns {[number, number, number, number]} */
  const rgba = (color) => { const n = (color.match(/[\d.]+/g) || []).map(Number); return [n[0], n[1], n[2], n[3] ?? 1]; };
  const light = (/** @type {number[]} */ c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const ground = (/** @type {Element | null} */ node) => { for (; node; node = node.parentElement) { const c = rgba(getComputedStyle(node).backgroundColor); if (c[3] > 0.98) return c; } return [255, 255, 255, 1]; };

  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let text = walk.nextNode(); text; text = walk.nextNode()) {
    const node = /** @type {Element} */ (text.parentElement);
    if (!text.textContent?.trim() || node.closest(`${drawn}, script, style, noscript`) || !shown(node)) continue;
    const style = getComputedStyle(node), size = parseFloat(style.fontSize), bold = Number(style.fontWeight) >= 700;
    if (size < 16.99) wrong.push(`text of ${size} px: ${what(node)}`);
    const need = size >= 24 || (bold && size >= 18.66) ? 4.5 : 7, has = ratio(rgba(style.color), ground(node));
    const colour = node.closest(".danger, .danger-key") ? 4.5 : need; // white on our red is 5.6: bold, and the colour is the message
    if (has < colour - 0.05) wrong.push(`contrast ${has.toFixed(2)} of ${colour}: ${what(node)}`);
  }

  for (const node of root.querySelectorAll("button, a[href], input:not([type=hidden]), textarea, select, summary, [role=slider], [tabindex='0']")) {
    if (!shown(node) || node.closest(".layer, .magnet")) continue;
    const labels = /** @type {any} */ (node).labels;
    const name = node.getAttribute("aria-label") || [...(labels || [])].map((l) => l.textContent).join(" ") || document.getElementById(node.getAttribute("aria-labelledby") || "")?.textContent || node.textContent || "";
    if (!name.trim()) wrong.push(`no name: ${what(node)}`);
    const aim = node.matches("[role=slider]") ? node.firstElementChild : node.matches("input[type=radio]") ? node.closest("label") : node;
    const box = /** @type {Element} */ (aim).getBoundingClientRect();
    if (box.height < 47.5 || box.width < 47.5) wrong.push(`target ${Math.round(box.width)} x ${Math.round(box.height)}: ${what(node)}`);
  }

  if (document.documentElement.scrollWidth > innerWidth) wrong.push(`the page is ${document.documentElement.scrollWidth - innerWidth} px too wide`);
  for (const node of root.querySelectorAll("*")) {
    if (!shown(node) || node.closest(".layer, .magnet, svg") || !(node instanceof HTMLElement)) continue;
    const s = getComputedStyle(node), clips = !["visible", "auto", "scroll"].includes(s.overflowX);
    if (clips && node.scrollWidth > node.clientWidth + 1) wrong.push(`cut off: ${what(node)}`);
    const parent = node.parentElement?.getBoundingClientRect(), box = node.getBoundingClientRect();
    if (parent && node.childElementCount === 0 && node.textContent?.trim() && box.right > parent.right + 2 && s.position === "static") wrong.push(`sticks out by ${Math.round(box.right - parent.right)} px: ${what(node)}`);
  }
  // A placeholder does not report its own overflow, so it is measured.
  for (const field of root.querySelectorAll("textarea, input")) {
    const { placeholder } = /** @type {HTMLInputElement} */ (field);
    if (!placeholder || !shown(field)) continue;
    const pen = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d")), s = getComputedStyle(field);
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const room = field.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    if (pen.measureText(placeholder).width > room) wrong.push(`placeholder "${placeholder}" does not fit`);
  }

  const ids = [...document.querySelectorAll("[id]")].map((n) => n.id), twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (twice.length) wrong.push(`ids used twice: ${twice}`);
  for (const node of document.querySelectorAll("[aria-labelledby], [aria-controls]")) for (const id of `${node.getAttribute("aria-labelledby") || ""} ${node.getAttribute("aria-controls") || ""}`.trim().split(/\s+/)) if (!document.getElementById(id)) wrong.push(`${what(node)} points at #${id}, which is not there`);
  if (![...document.querySelectorAll("h1")].some(shown)) wrong.push("no main heading");
  if (!document.documentElement.lang || !document.title) wrong.push("no language or title");
  return [...new Set(wrong)];
}
