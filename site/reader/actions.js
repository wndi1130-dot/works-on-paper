// The action module of every sheet, loaded by the runtime from the address in the manifest
// that house.js writes. It is the reader's own code. A sheet cannot name another one.
import { benchOf } from "./desks.js";

const digest = new URL(import.meta.url).searchParams.get("ink") || "";

/** @param {{ register: (definition: any) => string }} actions */
export function registerActions(actions) {
  const bench = benchOf(digest);
  if (!bench) throw new Error("This sheet is not open here. Scan it with the reader first.");
  // The tools are tied to the question that is being answered now, not to a later one.
  const { tools, desk } = bench;
  for (const { name, description, effect, inputSchema, execute } of tools.values()) {
    actions.register({ name, description, effect, availability: "local-only", inputSchema, execute: (/** @type {any} */ args) => execute(args, desk) });
  }
}
