// What an assistant may call, described once. The page (site-actions.js) and the bridge for
// other sites (bridge/bridge-actions.js) register the same names with the same input, so the
// network's instructions fit both.
import { LANGUAGES } from "../data/calls.js";
import { LIMITS, callbackSlots } from "./call-requests.js";
import { checkSheet } from "./sheet-registry.js";

const SHEET = { type: "string", minLength: 1, maxLength: 40, description: "The sheet number the visitor gave, such as 5W-0108-07." };

export const CHECK_SHEET = Object.freeze({
  name: "check_sheet",
  description: "Say whether a take-home sheet from Ward 5 West is still current. Call it with the number the visitor gave. Returns known, current, replaced_by when a newer sheet took its place, and a note. known false means the ward has no such number: never call that sheet current or out of date. It says nothing about whether the advice suits the patient today. Changes nothing.",
  effect: "read",
  inputSchema: { type: "object", additionalProperties: false, required: ["sheet"], properties: { sheet: SHEET } },
  execute: ({ sheet }) => checkSheet(sheet),
});

export const CALLBACK_SLOTS = Object.freeze({
  name: "callback_slots",
  description: "List today's date and the next times Ward 5 West can call back. Call it when the visitor asks when the ward could call, and again in each turn that needs it. The visitor picks the time in the ward's form, so asking for a call does not need it first. Changes nothing.",
  effect: "read",
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
  execute: () => callbackSlots(),
});

/** No name, no phone number, no time: those are the visitor's to give, in the ward's form. */
export const ASK_FOR_CALL = Object.freeze({
  name: "ask_for_call",
  description: "Ask Ward 5 West to call back about a sheet. Call it only when the visitor asks for a call and has given the sheet number. It opens the ward's own form, where the visitor checks the request, gives the patient's name and picks a time, so never ask for a name, a phone number or a time. It returns once they have confirmed or declined: ok true with the slot and a reference, or ok false with the ward's reason. A slot is what the ward aims for, not a promise.",
  effect: "irreversible",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["sheet", "about", "language"],
    properties: {
      sheet: SHEET,
      about: { type: "string", minLength: 1, maxLength: LIMITS.about, description: "What the call is about, in a few of the visitor's own words. No names." },
      language: { type: "string", enum: LANGUAGES.map((language) => language.id), description: "The language to call in: the one the visitor writes in, unless they ask for another." },
    },
  },
});
