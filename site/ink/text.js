// The text form: bytes written with the 43 characters that a QR code packs tightly and that may
// stand after the # of an address.
import { InkError } from "./errors.js";

export const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-./:";
export const MAX_TEXT = 6000;

const VALUE = new Int8Array(128).fill(-1);
for (let i = 0; i < 43; i++) VALUE[LETTERS.charCodeAt(i)] = i;

/** Two bytes become three characters, lowest first. One last byte becomes two. @param {Uint8Array} bytes */
export function toText(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 2) {
    const pair = i + 1 < bytes.length;
    let value = pair ? bytes[i] * 256 + bytes[i + 1] : bytes[i];
    for (let k = pair ? 3 : 2; k > 0; k--) {
      text += LETTERS[value % 43];
      value = Math.floor(value / 43);
    }
  }
  return `${text}0`; // scanners trim a dot or a colon at the end, never a zero
}

/** @param {string} text @returns {Uint8Array} */
export function fromText(text) {
  if (text.length > MAX_TEXT) throw new InkError("too-big", `This code holds ${text.length} characters. The most a sheet may hold is ${MAX_TEXT}.`);
  const length = text.length - 1;
  if (length < 2 || text[length] !== "0" || length % 3 === 1) throw notInk();
  const bytes = new Uint8Array(Math.floor(length / 3) * 2 + (length % 3 ? 1 : 0));
  for (let i = 0, at = 0; i < length; i += 3) {
    const size = Math.min(3, length - i);
    let value = 0;
    for (let k = size - 1; k >= 0; k--) {
      const code = text.charCodeAt(i + k), digit = code < 128 ? VALUE[code] : -1;
      if (digit < 0) throw notInk();
      value = value * 43 + digit;
    }
    if (value >= (size === 3 ? 65536 : 256)) throw notInk();
    if (size === 3) bytes[at++] = value >> 8;
    bytes[at++] = value & 255;
  }
  return bytes;
}

/** Is this the name on a corner and not a sheet? The first byte says what a code holds, so nothing has to be opened. @param {string} text */
export function isSlip(text) {
  try { return fromText(`${text.slice(0, 3)}0`)[0] === 0x12; } catch { return false; }
}

const notInk = () => new InkError("not-ink", "This is not a Works on Paper code.");
