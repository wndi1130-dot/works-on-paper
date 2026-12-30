// What the assistant on this page may call. agent-manifest.json names this file, and only
// the actions its "agentTools" list reach an agent, as website_<name>.
import { ASK_FOR_CALL, CALLBACK_SLOTS, CHECK_SHEET } from "./js/shared-actions.js";
import { WardPage } from "./js/ward-page.js";

/** The page's own facts. Other sites do not get this one: they ask about sheets and calls. */
const WARD_FACTS = {
  name: "ward_facts",
  description: "Read what this page says about the ward: visiting hours and rules, the way here, the ward desk's phone, what to do in an emergency, and that the hospital is made up. Changes nothing. Call it before answering about any of these.",
  effect: "read",
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
  execute: () => WardPage.page.facts(),
};

export function registerActions(actions) {
  actions.register(WARD_FACTS);
  actions.register(CHECK_SHEET);
  actions.register({ ...CALLBACK_SLOTS, execute: () => WardPage.page.slots() });
  // The runtime opens the dialog in site.js first. The name and time typed there reach the
  // page directly, so what comes through here is only what the assistant knew.
  actions.register({ ...ASK_FOR_CALL, execute: (ask) => WardPage.page.askFromAssistant(ask) });
}
