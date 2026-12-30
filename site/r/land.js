// From a picture to a page: which code is the sheet, which is the name on its corner, and how the photograph is laid flat.
import { isSlip } from "../ink/text.js";
import { CARD, CARD_CODE, CODE, MARK, MARKS, PAGE } from "../paper/geometry.js";
import { apply, flatten, readCodes } from "../scan/scan.js";
import { calm } from "../ui/dom.js";
import { inkIn } from "./state.js";
import { cornersOf, fall } from "./warp.js";

const TICK_MS = 180; // the brackets are seen to settle before the picture moves

/** @typedef {import("./camera.js").Code} Code */
/** @typedef {{ canvas: HTMLCanvasElement, map: number[] }} Flat */
/** @typedef {(ink: string, options: { photo: (opened: any) => Promise<HTMLCanvasElement | null>, slip: string | null }) => Promise<boolean>} OpenInk */

/**
 * Of the codes in a picture, the sheet is the one with the most modules; the name slip beside it says itself what it is. Pure.
 * A slip by itself is handed on as the sheet, so that the page can say what it is.
 * @param {Code[]} codes
 */
export function sortCodes(codes) {
  const ours = codes.map((code) => ({ code, ink: inkIn(code.text) || "" })).filter((c) => c.ink).sort((a, b) => b.code.version - a.code.version);
  const slip = ours.find((c) => isSlip(c.ink)) ?? null, sheet = ours.find((c) => !isSlip(c.ink)) ?? slip;
  return { sheet, slip: slip === sheet ? null : slip && slip.ink };
}

/**
 * The page seen square-on. A magnet is smaller than a sheet and has no marks at its corners.
 * A sheet that cannot be flattened is still a sheet: it is drawn instead.
 * @param {any} source @param {Code} code @param {any} opened @returns {Promise<Flat | null>}
 */
async function flat(source, code, opened) {
  const geometry = opened.sheet ? { PAGE, CODE, MARKS, MARK } : { PAGE: CARD, CODE: CARD_CODE, MARKS: [], MARK };
  try { return /** @type {Flat} */ (await flatten(source, /** @type {any} */ (code), /** @type {any} */ (geometry))); } catch (error) { console.warn("The photograph could not be laid flat.", error); return null; }
}

/** @param {Blob} blob @param {OpenInk} openInk @returns {Promise<"open" | "noSquare" | "notOurs">} */
export async function openBlob(blob, openInk) {
  const codes = /** @type {Code[]} */ (await readCodes(blob, { max: 4 }));
  const { sheet, slip } = sortCodes(codes);
  if (!sheet) return codes.length ? "notOurs" : "noSquare";
  await openInk(/** @type {string} */ (sheet.ink), { slip, photo: async (opened) => (await flat(blob, sheet.code, opened))?.canvas || null });
  return "open";
}

/**
 * The frame the camera caught falls into the page.
 * @param {{ frame: any, codes: Code[], view: import("./camera.js").CameraView }} seen from CameraView.look
 * @param {{ openInk: OpenInk, view: () => any }} page
 */
export async function land({ frame, codes, view: camera }, { openInk, view }) {
  const { sheet, slip } = sortCodes(codes), still = camera.still;
  if (!sheet || !still) { camera.remove(); return; }
  const { size, scale, at } = camera.toScreen(frame);
  const tick = new Promise((done) => setTimeout(done, calm() ? 0 : TICK_MS));
  /** @type {Flat | null} */ let page = null;
  try {
    const ok = await openInk(/** @type {string} */ (sheet.ink), { slip, photo: async (opened) => {
      page = await flat(frame, sheet.code, opened);
      await tick;
      document.body.append(still); // the camera goes, its last picture stays until it has landed
      camera.remove();
      return page?.canvas || null;
    } });
    const target = view();
    if (!ok || !page || !target?.landing) return;
    const { map, canvas } = /** @type {Flat} */ (page);
    const corners = cornersOf({ left: 0, top: 0, width: canvas.width, height: canvas.height }).map((p) => apply(map, p));
    await fall(still, { page: corners.map((p) => ({ x: p.x * scale, y: p.y * scale })), start: corners.map(at), size: { w: size.w * scale, h: size.h * scale }, land: () => target.landing() });
  } finally {
    camera.remove();
    still.remove();
    view()?.wipe?.();
  }
}
