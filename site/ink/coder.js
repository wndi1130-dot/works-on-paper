// The coder: text in, few bytes out, and back again.
// A guesser says how likely the next bit is a 1, and an arithmetic coder spends few bits on good
// guesses. The guesser has read the primer first, so it already knows how such networks are written.
import { Guesser } from "./guesser.js";

/** @typedef {{ encode(bytes: Uint8Array): Uint8Array, decode(stream: Uint8Array, length: number): Uint8Array | null }} Coder */

/** Read a primer once, and code any number of texts after it. @param {string} primer @returns {Coder} */
export function makeCoder(primer) {
  const primed = new Guesser();
  for (const c of new TextEncoder().encode(primer)) for (let i = 7; i >= 0; i--) primed.update((c >> i) & 1);
  const working = new Guesser();
  return {
    encode: (bytes) => encode(working.copy(primed), bytes),
    decode: (stream, length) => decode(working.copy(primed), stream, length),
  };
}

// Both sides keep low and high, 32 bits each: the numbers that still fit all bits so far. Every bit
// cuts that range in two, in proportion to the guess. Leading bytes that low and high share are done.

/** Where the range is cut: a 1 keeps `p` parts of 65536, from low up to this number. @param {number} low @param {number} high @param {number} p */
function cut(low, high, p) {
  const range = (high - low) >>> 0;
  return (low + Math.imul(range >>> 16, p) + (Math.imul(range & 0xffff, p) >>> 16)) >>> 0;
}

/** @param {Guesser} guesser @param {Uint8Array} bytes */
function encode(guesser, bytes) {
  /** @type {number[]} */
  const out = [];
  let low = 0, high = 0xffffffff;
  for (const c of bytes)
    for (let i = 7; i >= 0; i--) {
      const bit = (c >> i) & 1, middle = cut(low, high, guesser.p);
      if (bit) high = middle;
      else low = middle + 1;
      while (((low ^ high) & 0xff000000) === 0) {
        out.push(high >>> 24);
        low = (low << 8) >>> 0;
        high = ((high << 8) | 255) >>> 0;
      }
      guesser.update(bit);
    }
  const end = ending(low, high);
  for (let i = 0; i < end.size; i++) out.push((end.value >>> (24 - 8 * i)) & 255);
  return Uint8Array.from(out);
}

/** The fewest bytes that stay in range, given that the reader puts zeros after them. @param {number} low @param {number} high */
function ending(low, high) {
  let size = 0, value = 0;
  while (value < low || value > high) {
    size++;
    const unit = 2 ** (32 - 8 * size);
    value = Math.ceil(low / unit) * unit;
  }
  return { size, value };
}

/**
 * @param {Guesser} guesser @param {Uint8Array} stream
 * @param {number} length how many bytes to give back; the caller has checked it
 * @returns {Uint8Array | null} null when no text was ever written as this stream
 */
function decode(guesser, stream, length) {
  const out = new Uint8Array(length);
  let low = 0, high = 0xffffffff, value = 0, at = 0;
  const next = () => (at < stream.length ? stream[at++] : (at++, 0));
  for (let i = 0; i < 4; i++) value = ((value << 8) | next()) >>> 0;
  for (let n = 0; n < length; n++) {
    let c = 0;
    for (let i = 0; i < 8; i++) {
      const middle = cut(low, high, guesser.p), bit = value <= middle ? 1 : 0;
      if (bit) high = middle;
      else low = middle + 1;
      while (((low ^ high) & 0xff000000) === 0) {
        low = (low << 8) >>> 0;
        high = ((high << 8) | 255) >>> 0;
        value = ((value << 8) | next()) >>> 0;
      }
      guesser.update(bit);
      c = c * 2 + bit;
    }
    out[n] = c;
    // Rows are text. No row holds a control character, and no UTF-8 holds a byte above F4: a damaged
    // stream soon does, so there is no need to go on to the end.
    if ((c < 32 && c !== 10) || c > 0xf4) return null;
    // The first four bytes were read ahead, so an honest stream never needs more zeros than that.
    if (at > stream.length + 4) return null;
  }
  // Four bytes were read ahead. They must be the ending the writer would have chosen, and nothing more.
  const end = ending(low, high);
  return value === end.value && stream.length === at - 4 + end.size ? out : null;
}
