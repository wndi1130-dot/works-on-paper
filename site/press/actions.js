// The two actions of the network paper_press. The site's manifest names this module, and the runtime loads it.
// put_lines writes to the draft on the page and to nothing else. press_sheet cannot be undone, so the runtime asks the person first.
import { desk } from "./table.js";

const ELSEWHERE = { ok: false, reason: "This works only on the page of the press, at /press/." };

const DEFINITIONS = [
  {
    name: "put_lines",
    description: "Put lines on the table as a draft, unticked, for a person to check. Call it first with every line you made from the note. The result names not_a_line (lines that could not be printed, with the reason and the closest sentence) and no_line_yet (words of the note that no line stands on): call it again with only the mended and the missing lines. Lines already on the table stay as they are, and nothing is printed.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["lines"],
      properties: {
        lines: {
          type: "array",
          minItems: 1,
          maxItems: 24,
          description: "The lines, in any order. The page puts them in the order of the sheet and numbers them.",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["from", "text"],
            properties: {
              from: { type: "string", maxLength: 300, description: "First the few words of the note this line stands on, copied letter for letter. Join two places with \"...\"." },
              text: { type: "string", minLength: 1, maxLength: 300, description: "Then the line: one of the sentences, its blanks filled from those words. No number in front." },
            },
          },
        },
      },
    },
    execute: (/** @type {any} */ args) => (desk.table ? desk.table.putLines(args) : ELSEWHERE),
  },
  {
    name: "press_sheet",
    description: "Press the draft on the table into a signed square on paper. Paper cannot be recalled. Call it only when the person asks to press or print. Every line must have a person's tick, which you cannot give. The browser asks the person before anything happens. Returns the number of the square, or ok false with a reason.",
    effect: "irreversible",
    inputSchema: { type: "object", additionalProperties: false, properties: {} },
    execute: () => (desk.table ? desk.table.press(desk.agreed) : ELSEWHERE),
  },
];

/** @param {{ register(definition: any): void }} actions the runtime's registry */
export function registerActions(actions) {
  for (const definition of DEFINITIONS) actions.register(definition);
}
