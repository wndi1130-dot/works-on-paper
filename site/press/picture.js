// A paper element as a picture, made in this browser. The same styles and the same fonts draw it, at the resolution of a printer.
// The element is laid into an SVG picture with everything it needs inside, because a picture may not load anything from outside.

const SHEETS = ["../ui/tokens.css", "../ui/fonts.css", "../paper/paper.css"];

/** @param {string | URL} address */
async function read(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`Could not load ${new URL(address).pathname} for the picture.`);
  return answer;
}

/** @param {ArrayBuffer} buffer */
function base64(buffer) {
  const bytes = new Uint8Array(buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

/** Does this @font-face hold any character of the text? No range means every character. @param {string} rule @param {Set<number>} points */
function wanted(rule, points) {
  const range = /unicode-range:\s*([^;}]+)/.exec(rule)?.[1];
  if (!range) return false; // the receipt's typewriter face is never on paper
  return range.split(",").some((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, "").split("-");
    for (const point of points) if (point >= parseInt(from, 16) && point <= parseInt(to, 16)) return true;
    return false;
  });
}

/** The style sheets as one text, with the fonts this text needs inside. @param {string} text */
async function styles(text) {
  const points = new Set([...text].map((c) => /** @type {number} */ (c.codePointAt(0))));
  const parts = await Promise.all(SHEETS.map(async (path) => {
    const address = new URL(path, import.meta.url);
    let css = await (await read(address)).text();
    const faces = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
    for (const face of faces) {
      const file = /url\("?([^")]+)"?\)/.exec(face)?.[1];
      const inside = file && wanted(face, points) ? face.replace(/url\("?[^")]+"?\)/, `url(data:font/woff2;base64,${base64(await (await read(new URL(file, address))).arrayBuffer())})`) : "";
      css = css.replace(face, () => inside);
    }
    return css;
  }));
  // White paper and black ink, whatever the screen of the visitor looks like.
  return `${parts.join("\n")}\n.paper{--paper:#fff;--ink:#000;margin:0}`;
}

/**
 * @param {HTMLElement} paper an element from paper/paper.js @param {{ dpi?: number }} [options]
 * @returns {Promise<{ canvas: HTMLCanvasElement, blob: Blob }>}
 */
export async function pictureOf(paper, { dpi = 300 } = {}) {
  const shown = paper.getBoundingClientRect();
  const inches = Number.parseFloat(getComputedStyle(paper).getPropertyValue("--in"));
  const width = Math.round((shown.width / inches) * dpi);
  const height = Math.round((shown.height / inches) * dpi);
  const copy = /** @type {HTMLElement} */ (paper.cloneNode(true));
  copy.style.setProperty("--in", `${dpi}px`);
  const style = document.createElement("style");
  style.textContent = await styles(paper.textContent ?? "");
  const inside = new XMLSerializer().serializeToString(style) + new XMLSerializer().serializeToString(copy);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${inside}</div></foreignObject></svg>`;
  const image = new Image(width, height);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { willReadFrequently: true }));
  ctx.fillStyle = "#fff";
  // Safari draws the first time without the fonts and the second time with them.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    if (i === 0) await new Promise((done) => setTimeout(done, 60));
  }
  const blob = await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("This browser could not make the picture."))), "image/png"));
  return { canvas, blob };
}

/** Hand a file to the visitor. @param {Blob} blob @param {string} name */
export function save(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
