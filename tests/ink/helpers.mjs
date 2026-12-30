// What the ink tests share.
import { readFileSync } from "node:fs";
import { makeCoder } from "../../site/ink/coder.js";
import { PRIMER } from "../../site/ink/primer.js";
import { unpack } from "../../site/ink/ink.js";
import { sealer } from "../../site/ink/seal.js";

export const ROOT = new URL("../../", import.meta.url);
export const read = (/** @type {string} */ path) => readFileSync(new URL(path, ROOT), "utf8");
export const utf8 = new TextEncoder();
export const hex = (/** @type {Uint8Array} */ bytes) => Buffer.from(bytes).toString("hex");

/** A key only for tests, so that the same seal comes out every time. */
export const TEST_SEED = new Uint8Array(32).fill(7);
export const testSealer = () => sealer(TEST_SEED);

/** The three things on the door. The restaurant's is not sealed: it is somebody else's network. */
export const SAMPLES = [
  { name: "take_home_sheet", sealed: true, copies: null },
  { name: "storm_sheet", sealed: true, copies: null },
  { name: "little_oven_pizza", sealed: false, copies: "samples/little_oven_pizza.copies.json" },
].map((sample) => ({
  ...sample,
  text: read(`samples/${sample.name}.network.json`),
  copies: sample.copies ? JSON.parse(read(sample.copies)) : null,
}));

/** The code of the InkError that unpacking ends in, or null when it opens. */
export async function refusal(/** @type {any} */ input) {
  try {
    await unpack(input);
    return null;
  } catch (error) {
    if (/** @type {Error} */ (error).name !== "InkError") throw error;
    return /** @type {any} */ (error).code;
  }
}

/** Repeatable chance. */
export function chance(/** @type {number} */ seed) {
  let state = seed >>> 0;
  return (/** @type {number} */ below) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * below);
  };
}

/**
 * How long work takes on this machine when nothing else holds it up: the best of a few tries,
 * stopping at the first that is within the limit. Other programs can only make it slower.
 */
export async function quickest(/** @type {() => unknown} */ work, /** @type {number} */ limit, tries = 8) {
  let best = Infinity;
  for (let i = 0; i < tries && best > limit; i++) {
    if (i) await new Promise((later) => setTimeout(later, i * 200)); // let the crowd pass
    const start = performance.now();
    await work();
    best = Math.min(best, performance.now() - start);
  }
  return best;
}

const CALM = 110; // milliseconds a laptop with nothing else to do takes to build the coder

/** How much slower than a calm laptop this machine is at the moment, never less than 1. A limit in milliseconds is multiplied by it, so that other programs cannot fail a test. */
export async function crowded() {
  return Math.max(1, (await quickest(() => makeCoder(PRIMER), CALM, 4)) / CALM);
}
