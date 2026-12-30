// Where the reader's action module finds the question it works for.
// The runtime imports /reader/actions.js?ink=<digest> by address, so nothing can be handed to it.
// It looks here instead, in the one copy of this module that the page and it share.

/** @typedef {{ tools: Map<string, import("./tools.js").Tool>, desk: import("./tools.js").Desk }} Bench */

/** @type {Map<string, Bench>} */
const benches = new Map();
/** @type {Map<string, Promise<unknown>>} */
const lines = new Map();

/** @param {string} digest */
export const benchOf = (digest) => benches.get(digest) || null;

/**
 * Put a bench out while the runtime loads a sheet, and take it away again. The same sheet can be
 * open twice, on the door and on the phone, so loads of one sheet wait for each other. Otherwise
 * one question could be checked against what was typed for the other.
 * @template T @param {string} digest @param {Bench} bench @param {() => Promise<T>} load @returns {Promise<T>}
 */
export function withBench(digest, bench, load) {
  const run = async () => {
    benches.set(digest, bench);
    try { return await load(); } finally { benches.delete(digest); }
  };
  const mine = (lines.get(digest) || Promise.resolve()).then(run, run);
  lines.set(digest, mine);
  const tidy = () => { if (lines.get(digest) === mine) lines.delete(digest); };
  mine.then(tidy, tidy);
  return mine;
}
