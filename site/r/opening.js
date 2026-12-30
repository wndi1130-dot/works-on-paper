// Opens squares in a worker (opener.js). Imported before anything else, so that the worker starts while the page is still on its way.

/** @typedef {{ input: string | string[], done: (opened: any) => void, failed: (error: any) => void }} Waiting */
/** @type {Map<number, Waiting>} */
const waiting = new Map();
let serial = 0;
let worker = start();

function start() {
  try {
    const made = new Worker(new URL("opener.js", import.meta.url), { type: "module" });
    made.addEventListener("message", ({ data: { id, opened, error } }) => {
      const asked = waiting.get(id);
      waiting.delete(id);
      if (error) asked?.failed(Object.assign(new Error(error.message), { name: error.name, code: error.code })); else asked?.done(opened);
    });
    made.addEventListener("error", withoutWorker);
    return made;
  } catch { return null; }
}

/** An old browser has no such worker. The page then opens the squares itself, a little later. */
function withoutWorker() {
  worker = null;
  const all = [...waiting.values()];
  waiting.clear();
  for (const { input, done, failed } of all) open(input).then(done, failed);
}

/**
 * The same as `open` of site/reader/open.js.
 * @param {string | string[]} input the text form of the sheet, or of the sheet and its name slip
 * @returns {Promise<any>} throws an error with the same name, code and words
 */
export function open(input) {
  if (!worker) return import("../reader/open.js").then((module) => module.open(input));
  return new Promise((done, failed) => {
    waiting.set(++serial, { input, done, failed });
    worker?.postMessage({ id: serial, input });
  });
}
