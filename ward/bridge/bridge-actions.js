// What this site shares with other agent sites, through its action bridge. The build names
// this file in bridge/agent-manifest.json. The reads run in a hidden frame and the write in
// the ward's own window, both on this origin, with the code the ward's page uses.
import { ASK_FOR_CALL, CALLBACK_SLOTS, CHECK_SHEET } from "../js/shared-actions.js";
import { askInWindow } from "./call-window.js";

const HOME = "https://works-on-paper.vercel.app";
/** Where the home site runs on a developer's computer: 8787, and 8810 to 8890 in tests. The runtime compares whole origins, so each port is listed. */
const LOCAL_PORTS = [8787, ...Array.from({ length: 81 }, (_, i) => 8810 + i)];

/** The sites that may call. Local ones may call only a ward that runs on that same computer. @param {string} hostname the ward's own */
export const callersOf = (hostname) => [HOME, ...(["localhost", "127.0.0.1"].includes(hostname) ? LOCAL_PORTS.map((port) => `http://localhost:${port}`) : [])];

export function registerActions(actions) {
  const shared = { availability: "bridge", callerOrigins: callersOf(globalThis.location?.hostname ?? "") };
  actions.register({ ...CHECK_SHEET, ...shared });
  actions.register({ ...CALLBACK_SLOTS, ...shared });
  actions.register({
    ...ASK_FOR_CALL,
    ...shared,
    // The ward's form is the confirmation, in place of the runtime's list of raw arguments.
    confirmsInWindow: true,
    // The name printed on the folding corner. It comes beside the request, past every model.
    slyData: { reads: ["patient_name"] },
    execute: askInWindow,
  });
}
