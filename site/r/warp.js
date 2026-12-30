// The photograph falls into place: from the angle the hand held the phone at to a page seen square-on.
// The browser draws a true perspective when it is given a homography as a matrix3d, so no pixel is computed here.
import { homography } from "../scan/scan.js";
import { calm } from "../ui/dom.js";

/** @typedef {{ x: number, y: number }} Point */

/** Nine numbers of a homography, row by row, as the sixteen of a CSS matrix3d, column by column. Pure. @param {readonly number[]} h */
export function toMatrix3d([a, b, c, d, e, f, g, h, i]) {
  return `matrix3d(${[a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, i].map((v) => Number((v / i).toFixed(9))).join(",")})`;
}

/** Points on the way from one place to another. Pure. @param {readonly Point[]} from @param {readonly Point[]} to @param {number} k 0 to 1 */
export function between(from, to, k) {
  return from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * k, y: p.y + (to[i].y - p.y) * k }));
}

/** Quick at first, then settling. Pure. @param {number} k */
export const settle = (k) => 1 - (1 - k) ** 3;

/** The corners of a box, from the top left, clockwise. @param {{ left: number, top: number, width: number, height: number }} box */
export const cornersOf = ({ left, top, width, height }) => [{ x: left, y: top }, { x: left + width, y: top }, { x: left + width, y: top + height }, { x: left, y: top + height }];

/**
 * Move a picture so that the page in it lands on a box of the screen, and cut away what is not the page on the way.
 * @param {HTMLElement} picture lies at 0,0 of the screen with its own size in CSS pixels and transform-origin 0 0
 * @param {{ page: Point[], start: Point[], size: { w: number, h: number }, land: () => { left: number, top: number, width: number, height: number } }} plan
 *   page: the four corners of the page in the picture; start: where those corners are on the screen now
 * @param {number} [ms]
 */
export function fall(picture, { page, start, size, land }, ms = 420) {
  const frame = cornersOf({ left: 0, top: 0, width: size.w, height: size.h });
  const put = (/** @type {number} */ k) => {
    const eased = settle(k);
    picture.style.transform = toMatrix3d(homography(page, between(start, cornersOf(land()), eased)));
    picture.style.clipPath = `polygon(${between(frame, page, Math.min(1, eased * 1.4)).map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(",")})`;
  };
  if (calm()) { put(1); return Promise.resolve(); }
  return new Promise((resolve) => {
    const from = performance.now();
    const tick = (/** @type {number} */ now) => {
      const k = Math.min(1, Math.max(0, (now - from) / ms));
      put(k);
      if (k < 1) requestAnimationFrame(tick); else resolve(undefined);
    };
    put(0);
    requestAnimationFrame(tick);
  });
}
