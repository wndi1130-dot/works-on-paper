// Ink 1: a network pressed into a square, and back. See README.md for the format.
import { drawCode, makeCode } from "./code.js";
import { makeCoder } from "./coder.js";
import { InkError } from "./errors.js";
import { PRIMER } from "./primer.js";
import { hex, keyId, verify, warmSeal } from "./seal.js";
import { fromText, MAX_TEXT, toText } from "./text.js";

export { drawCode, InkError };

/** @typedef {import("./code.js").Code} Code */
/** @typedef {{ rows: number, ink: number, seal: number, stream: number }} Sizes in bytes; ink is all of it */
/** @typedef {{ bytes: Uint8Array, text: string, url: string, digest: string, code: Code, sizes: Sizes }} Pressed code is null only when it was not asked for */
/** @typedef {{ publicKey: Uint8Array, sign(bytes: Uint8Array): Promise<Uint8Array> }} Sealer from seal.js */
/** @typedef {Record<string, { as_of: string, result: unknown }>} Copies */
/** @typedef {{ state: "good", key: string, keyId: string } | { state: "none", key: null, keyId: null }} Seal */
/** @typedef {{ kind: "network", name: string, network: any, networkText: string, copies: Copies | null, digest: string, seal: Seal, sizes: Sizes }} UnpackedNetwork */
/** @typedef {{ kind: "slip", digest: string, person: string }} UnpackedSlip */

const VERSION = 0x10;
const SEALED = 1, SLIP = 2;
const SEAL_SIZE = 96, CHECK_SIZE = 2;
const MAX_ROWS = 65536, MAX_STREAM = 4000, MAX_DEPTH = 32, MAX_AGENTS = 64, MAX_PERSON = 80;
const MAX_ADDRESS = 2048; // what may stand before the # of a scanned address

const utf8 = new TextEncoder();
const strictUtf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const SEAL_START = utf8.encode("ink1\n");

/** @type {import("./coder.js").Coder | null} */
let primed = null;
/** The coder that has read the primer. Reading it takes about a tenth of a second, so once. */
const coder = () => (primed ??= makeCoder(PRIMER));

/** Get everything ready ahead of time, so that the first sheet opens at once. */
export async function warm() {
  coder();
  await warmSeal();
}

/**
 * Press a network. Throws an InkError when it is not a network or does not fit.
 * @param {object | string} network the network, or its JSON
 * @param {{ name: string, copies?: Copies | null, seal?: Sealer | null, home?: string, maxVersion?: number, draw?: boolean }} options
 *   draw false makes the bytes and the text only, for networks too long for one square
 * @returns {Promise<Pressed>}
 */
export async function press(network, { name, copies = null, seal = null, home = "", maxVersion = 40, draw = true }) {
  checkName(name);
  const networkText = minify(network);
  checkNetwork(readJson(networkText, "The network"));
  const rows = [name, networkText];
  if (copies && Object.keys(copies).length > 0) {
    const copiesText = minify(copies);
    checkCopies(readJson(copiesText, "The dated copies"));
    rows.push(copiesText);
  }
  return frame(rows.join("\n"), seal ? SEALED : 0, seal, home, draw ? maxVersion : 0);
}

/**
 * Press the name slip of a sheet: the name of a person, in a code of its own.
 * @param {string} personName @param {string} digest of the sheet it belongs to
 * @param {{ home?: string }} [options] @returns {Promise<Pressed>}
 */
export async function pressSlip(personName, digest, { home = "" } = {}) {
  const person = typeof personName === "string" ? personName.normalize("NFC").trim() : "";
  checkSlip(digest, person);
  return frame(`slip\n${digest}\n${person}`, SLIP, null, home, 40);
}

/**
 * Open ink. Anything that is not exactly what was pressed throws an InkError.
 * @param {Uint8Array | string} input the bytes, the text form, or any address with the text form after its #
 * @returns {Promise<UnpackedNetwork | UnpackedSlip>}
 */
export async function unpack(input) {
  const bytes = typeof input === "string" ? fromText(textIn(input)) : input;
  if (!(bytes instanceof Uint8Array)) throw new InkError("not-ink", "This is not a Works on Paper code.");
  const { flags, length, sealBytes, stream } = readFrame(bytes);

  const rows = coder().decode(stream, length);
  if (!rows) throw damaged();
  const hash = await sha256(rows);
  /** @type {Seal} */
  let seal = { state: "none", key: null, keyId: null };
  if (flags & SEALED) {
    const key = sealBytes.subarray(0, 32);
    if (!(await verify(key, sealBytes.subarray(32), join(SEAL_START, rows))))
      throw new InkError("broken-seal", "This sheet was changed after it was signed, or its code was read wrong.");
    seal = { state: "good", key: hex(key), keyId: await keyId(key) };
  } else if (sealBytes[0] !== hash[0] || sealBytes[1] !== hash[1]) throw damaged();

  const parts = toString(rows).split("\n");
  if (flags & SLIP) {
    if (parts.length !== 3 || parts[0] !== "slip") throw damaged();
    checkSlip(parts[1], parts[2]);
    return { kind: "slip", digest: parts[1], person: parts[2] };
  }
  if (parts.length < 2 || parts.length > 3) throw damaged();
  const [name, networkText, copiesText] = parts;
  checkName(name);
  const network = checkNetwork(readJson(networkText, "The network"));
  const copies = copiesText === undefined ? null : checkCopies(readJson(copiesText, "The dated copies"));
  const sizes = { rows: rows.length, ink: bytes.length, seal: flags & SEALED ? SEAL_SIZE : 0, stream: stream.length };
  return { kind: "network", name, network, networkText, copies, digest: digestOf(hash), seal, sizes };
}

// ---------------------------------------------------------------------------------------------
// The frame

/** @param {string} text @param {number} flags @param {Sealer | null} seal @param {string} home @param {number} maxVersion @returns {Promise<Pressed>} */
async function frame(text, flags, seal, home, maxVersion) {
  const rows = utf8.encode(text);
  if (rows.length > MAX_ROWS) throw new InkError("too-big", `This network is ${rows.length} bytes of text. The most a sheet may hold is ${MAX_ROWS}.`);
  const hash = await sha256(rows);
  const sealBytes = seal ? join(seal.publicKey, await seal.sign(join(SEAL_START, rows))) : hash.slice(0, CHECK_SIZE);
  if (seal && sealBytes.length !== SEAL_SIZE) throw new RangeError("A seal is a 32 byte key and a 64 byte signature.");
  const stream = coder().encode(rows);
  const bytes = join(Uint8Array.of(VERSION | flags, ...lengthBytes(rows.length)), sealBytes, stream);
  const sizes = { rows: rows.length, ink: bytes.length, seal: seal ? SEAL_SIZE : 0, stream: stream.length };

  const inkText = toText(bytes);
  const address = `${home}/r/#`;
  const story = `${sizes.rows} bytes of text became ${sizes.ink} bytes of ink${seal ? `, ${SEAL_SIZE} of them the seal` : ""}`;
  if (stream.length > MAX_STREAM || inkText.length > MAX_TEXT) throw new InkError("too-big", `This network is more than a sheet may hold: ${story}.`);
  const code = maxVersion ? makeCode(address, inkText, maxVersion) : null;
  if (maxVersion && !code) throw new InkError("too-big", `This network does not fit in a code of version ${maxVersion}: ${story}.`);
  return { bytes, text: inkText, url: address + inkText, digest: digestOf(hash), code: /** @type {Code} */ (code), sizes };
}

/** Take the frame apart. Every limit is checked here, before any work. @param {Uint8Array} bytes */
function readFrame(bytes) {
  if (bytes.length === 0) throw new InkError("not-ink", "This is not a Works on Paper code.");
  const flags = bytes[0] ^ VERSION;
  if (flags > SLIP) throw new InkError("version", "This code was made for a newer reader, or it is not a sheet.");
  let length = 0, at = 1;
  for (let shift = 0; ; shift += 7) {
    const b = bytes[at++];
    if (b === undefined || shift > 14) throw damaged();
    length |= (b & 127) << shift;
    if (b < 128) {
      if (b === 0) throw damaged(); // empty, or longer than it needs to be
      break;
    }
  }
  if (length > MAX_ROWS) throw new InkError("too-big", `This code claims ${length} bytes of text. The most a sheet may hold is ${MAX_ROWS}.`);
  const start = at + (flags & SEALED ? SEAL_SIZE : CHECK_SIZE);
  if (bytes.length < start) throw damaged();
  if (bytes.length - start > MAX_STREAM) throw new InkError("too-big", `This code holds ${bytes.length - start} bytes. The most a sheet may hold is ${MAX_STREAM}.`);
  return { flags, length, sealBytes: bytes.subarray(at, start), stream: bytes.subarray(start) };
}

/** LEB128: seven bits at a time, lowest first, the top bit says that more follow. @param {number} n */
function lengthBytes(n) {
  const out = [];
  for (; n > 127; n >>>= 7) out.push((n & 127) | 128);
  out.push(n);
  return out;
}

/** The text form in whatever was scanned or pasted. @param {string} input */
function textIn(input) {
  if (input.length > MAX_ADDRESS + MAX_TEXT) throw new InkError("too-big", `This code holds ${input.length} characters. The most a sheet may hold is ${MAX_TEXT}.`);
  return input.slice(input.indexOf("#") + 1).trim();
}

// ---------------------------------------------------------------------------------------------
// The rows

/** @param {unknown} value an object, or JSON text @returns {string} */
function minify(value) {
  let text;
  try {
    text = typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    // a loop, or a number too big for JSON: falls through
  }
  if (typeof text !== "string") throw new InkError("not-json", "This cannot be written as JSON.");
  checkDepth(text, "This");
  try {
    return JSON.stringify(JSON.parse(text));
  } catch {
    throw new InkError("not-json", "This is not JSON.");
  }
}

/**
 * Read a row. It must be the one way of writing what it says, so that two readers can never
 * understand one sheet differently (a key given twice, for example).
 * @param {string} text @param {string} what
 */
function readJson(text, what) {
  checkDepth(text, what);
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new InkError("not-json", `${what} is not JSON.`);
  }
  if (JSON.stringify(value) !== text) throw new InkError("not-json", `${what} is not in its shortest form.`);
  return value;
}

/** Counts brackets before anything is parsed. @param {string} text @param {string} what */
function checkDepth(text, what) {
  let depth = 0, inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{" || c === "[") {
      if (++depth > MAX_DEPTH) throw new InkError("too-big", `${what} is nested more than ${MAX_DEPTH} deep.`);
    } else if (c === "}" || c === "]") depth--;
  }
}

/** @param {string} name */
function checkName(name) {
  if (typeof name !== "string" || !/^[A-Za-z0-9_.-]{1,64}$/.test(name))
    throw new InkError("bad-name", "A network name is 1 to 64 letters, digits, dots, dashes or underscores.");
}

/** @param {any} network */
function checkNetwork(network) {
  if (!isObject(network) || !Array.isArray(network.tools)) throw new InkError("not-json", "The network is not an object with a list of tools.");
  if (network.tools.length > MAX_AGENTS) throw new InkError("too-big", `The network has ${network.tools.length} agents. The most a sheet may hold is ${MAX_AGENTS}.`);
  return network;
}

/** @param {any} copies @returns {Copies} */
function checkCopies(copies) {
  const good = isObject(copies) && Object.keys(copies).length > 0 && Object.values(copies).every((copy) =>
    isObject(copy) && Object.keys(copy).length === 2 && "result" in copy && typeof copy.as_of === "string" && /^\d{4}-\d{2}-\d{2}$/.test(copy.as_of));
  if (!good) throw new InkError("not-json", 'A dated copy is written {"<action>": {"as_of": "YYYY-MM-DD", "result": ...}}.');
  return copies;
}

/** @param {string} digest @param {string} person */
function checkSlip(digest, person) {
  if (!/^[a-z2-7]{16}$/.test(digest)) throw new InkError("bad-name", "A name slip needs the 16 characters that name its sheet.");
  if (!person || person !== person.normalize("NFC").trim() || Array.from(person).length > MAX_PERSON || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(person))
    throw new InkError("bad-name", `A name on a slip is 1 to ${MAX_PERSON} characters on one line.`);
}

const isObject = (/** @type {unknown} */ value) => typeof value === "object" && value !== null && !Array.isArray(value);

// ---------------------------------------------------------------------------------------------
// Bytes

const damaged = () => new InkError("damaged", "Part of this code is missing or was read wrong. Try again with the whole square in view.");

/** @param {Uint8Array} bytes */
function toString(bytes) {
  try {
    return strictUtf8.decode(bytes);
  } catch {
    throw damaged();
  }
}

/** @param {...Uint8Array} parts */
function join(...parts) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

/** @param {Uint8Array} bytes */
const sha256 = async (bytes) => new Uint8Array(await crypto.subtle.digest("SHA-256", Uint8Array.from(bytes)));

/** The name of a sheet: 16 characters of base32, 80 bits. @param {Uint8Array} hash */
function digestOf(hash) {
  let bits = 0n;
  for (const b of hash.subarray(0, 10)) bits = (bits << 8n) | BigInt(b);
  let text = "";
  for (let shift = 75n; shift >= 0n; shift -= 5n) text += "abcdefghijklmnopqrstuvwxyz234567"[Number((bits >> shift) & 31n)];
  return text;
}
