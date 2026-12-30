// What the agents published at this address may call. agent-manifest.json names this file.
import { registerActions as registerPress } from "./press/actions.js";
import { publishedActions } from "./published.js";

/** @param {{ register(definition: any): void }} actions the runtime's registry */
export async function registerActions(actions) {
  for (const action of await publishedActions()) actions.register({ ...action, availability: "local-only" });
  registerPress(actions);
}
