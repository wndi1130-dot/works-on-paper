// Small helpers for building elements. Text always goes in as text: nothing from a sheet or a model is ever parsed as HTML.

const SVG = "http://www.w3.org/2000/svg";

/**
 * Make an element. Attributes that are false, null or undefined are left out, `on` holds listeners.
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...(Node | string | null | undefined | false)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  setAll(node, attrs);
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false).map((c) => /** @type {Node | string} */ (c)));
  return node;
}

/**
 * Make an SVG element.
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...Node} children
 * @returns {SVGElement}
 */
export function svg(tag, attrs = {}, ...children) {
  const node = /** @type {SVGElement} */ (document.createElementNS(SVG, tag));
  setAll(node, attrs);
  node.append(...children);
  return node;
}

/** @param {Element} node @param {Record<string, any>} attrs */
function setAll(node, attrs) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (name === "on") for (const [type, listener] of Object.entries(value)) node.addEventListener(type, /** @type {EventListener} */ (listener));
    else node.setAttribute(name, value === true ? "" : String(value));
  }
}

let serial = 0;
/** An id nobody else on the page has. @param {string} stem */
export const freshId = (stem) => `${stem}-${++serial}`;

/** The value of `lang` for a piece of text in one of our languages. @param {string} lang */
export const htmlLang = (lang) => (lang === "zh" ? "zh-Hant" : lang);

/** True when the visitor asked for less movement. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Resolves when what was put on the page so far has been painted. A page nobody sees is not painted, so it does not wait for ever. @returns {Promise<void>} */
export const afterPaint = () => new Promise((done) => {
  const late = setTimeout(done, 400);
  requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); done(); }, 0));
});
