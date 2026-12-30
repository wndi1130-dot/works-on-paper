// Pressing, and reading back what was pressed. Nobody sees "Ready" before the real scanner and the real unpacker have read the square again.
import { HOME } from "../config.js";
import { drawCode, press, unpack } from "../ink/ink.js";
import { hex } from "../ink/seal.js";
import { readCodes } from "../scan/scan.js";
import { ready, setSheet } from "./draft.js";

export class PressError extends Error {
  /** @param {string} code @param {string} message */
  constructor(code, message) {
    super(message);
    this.name = "PressError";
    this.code = code;
  }
}

/** Draw a code the way a printer would and hand the pixels over. @param {import("../ink/code.js").Code} code */
function pixels(code, dot = 4) {
  const { size, path } = drawCode(code);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * dot;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { willReadFrequently: true }));
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(dot, dot);
  ctx.fillStyle = "#000";
  ctx.fill(new Path2D(path));
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/**
 * Read a pressed code from its own pixels and compare every byte. Throws when anything differs.
 * @param {import("../ink/ink.js").Pressed} pressed @param {{ name: string, network: any, key?: Uint8Array | null }} meant
 */
export async function readBack(pressed, { name, network, key = null }) {
  const [seen] = await readCodes(pixels(pressed.code), { max: 1 });
  if (!seen) throw new PressError("not-read", "The square did not read back, so it was not used. Nothing was pressed.");
  const back = await unpack(seen.text);
  const same = back.kind === "network" && back.name === name && back.digest === pressed.digest
    && back.networkText === JSON.stringify(network) && back.seal.key === (key ? hex(key) : null);
  if (!same) throw new PressError("not-same", "The square read back as something else, so it was not used. Nothing was pressed.");
  return /** @type {import("../ink/ink.js").UnpackedNetwork} */ (back);
}

/**
 * Press a draft that is ready, and read it back.
 * @param {import("./draft.js").Draft} draft @param {import("../ink/ink.js").Sealer} seal
 */
export async function pressDraft(draft, seal) {
  const state = ready(draft);
  if (!state.ok) throw new PressError(`not-ready`, state.say);
  const { name, network, sheet } = setSheet(draft, { ticked: true });
  const pressed = await press(network, { name, seal, home: HOME });
  const back = await readBack(pressed, { name, network, key: seal.publicKey });
  return { sheet, text: pressed.text, digest: pressed.digest, code: pressed.code, sizes: back.sizes, key: back.seal.key, keyId: back.seal.keyId, version: draft.version };
}
