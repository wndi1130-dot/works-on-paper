// The square: which size it needs, and how to draw it.
import { encodeSegments, fits, makeAlphanumeric, makeBytes } from "./vendor/qrcode.js";

/** @typedef {{ version: number, level: "L" | "M", size: number, modules: Uint8Array }} Code */

// M can lose 15% of itself. Past version 26 its squares get too small to see, so L with 7% must do.
// The stronger Q was tried: printed at the same width its squares are smaller, and fewer pictures of
// it could be read (bench/scan/results.json, level_choice).
/** @type {{ level: Code["level"], last: number }[]} */
const LEVELS = [{ level: "M", last: 26 }, { level: "L", last: 40 }];

/**
 * The code for an address and the text after it, or null when none is large enough.
 * The address goes in as bytes and the text as alphanumeric characters, 5.5 bits each.
 * @param {string} address @param {string} text @param {number} maxVersion @returns {Code | null}
 */
export function makeCode(address, text, maxVersion) {
  const parts = [makeAlphanumeric(text)];
  if (address) parts.unshift(makeBytes(new TextEncoder().encode(address)));
  for (const { level, last } of LEVELS)
    for (let version = 1; version <= Math.min(last, maxVersion); version++) {
      if (!fits(parts, level, version)) continue;
      const { size, modules } = encodeSegments(parts, level, version);
      return { version, level, size, modules };
    }
  return null;
}

/**
 * An SVG path for the dark squares, one unit to a square. `size` includes the quiet zone on both sides.
 * @param {Code} code @param {{ quiet?: number }} [options]
 */
export function drawCode(code, { quiet = 4 } = {}) {
  const { size, modules } = code;
  let path = "";
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; ) {
      const from = x;
      while (x < size && modules[y * size + x]) x++;
      if (x > from) path += `M${from + quiet} ${y + quiet}h${x - from}v1h${from - x}z`;
      else x++;
    }
  return { size: size + 2 * quiet, path };
}
