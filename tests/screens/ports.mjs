// A port for each server of a test, so that any two test files can run at the same time.
// Most servers listen on port 0 and take what is free. A page that asks the ward cannot: the ward compares whole origins,
// and on a developer's computer it lists 8810 to 8890 (ward/bridge/bridge-actions.js). Such a page takes a free one of those.
import { callersOf } from "../../ward/bridge/bridge-actions.js";

/** Ports in that range that other scripts name outright: tests/reader/chrome-kit.mjs and tools/pictures.mjs. Taking one would break them. */
const NAMED = [8831, 8832, 8835, 8836, 8871];
/** 8787 is where a person runs the site by hand. */
export const ALLOWED = callersOf("127.0.0.1").map((origin) => new URL(origin)).filter(({ hostname, port }) => hostname === "localhost" && port !== "8787" && !NAMED.includes(Number(port))).map(({ port }) => Number(port));

/**
 * Start a server on a port the ward answers. The server itself tries the port, so nobody can take it between a look and the start.
 * @template T @param {(port: number) => Promise<T>} start rejects when the port is taken @param {number[]} [ports] @returns {Promise<T>}
 */
export async function onAllowed(start, ports = ALLOWED) {
  const first = Math.floor(Math.random() * ports.length); // two files that start together seldom try the same one
  for (let i = 0; i < ports.length; i += 1) {
    try { return await start(ports[(first + i) % ports.length]); }
    catch (error) { if (!["EADDRINUSE", "EACCES"].includes(/** @type {any} */ (error).code)) throw error; } // EACCES: Windows keeps some ports for itself
  }
  throw new Error(`None of the ${ports.length} ports that the ward answers is free.`);
}
