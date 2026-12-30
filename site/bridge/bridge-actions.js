// What other agent sites may use when they ask one of our two published sheets: the reads, and
// nothing else. They work out line numbers from two made-up sheets that anyone can download, so
// every site may call them. Calling a phone and pressing paper stay on our own pages.
import { publishedActions } from "../published.js";

/** @param {{ register(definition: any): void }} actions the runtime's registry */
export async function registerActions(actions) {
  for (const action of await publishedActions()) if (action.effect === "read") actions.register({ ...action, availability: "bridge", callerOrigins: ["*"] });
}
