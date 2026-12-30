/**
 * The take-home sheets the ward has given out, as its registry keeps them.
 * Everything here is made up. A real ward would read its own server instead.
 *
 * @typedef {{ sheet: string, replacedBy?: string }} SheetRecord
 * @type {readonly SheetRecord[]}
 */
export const SHEETS = Object.freeze([
  { sheet: "5W-0108-07" },
  { sheet: "5W-0106-02", replacedBy: "5W-0109-01" },
  { sheet: "5W-0109-01" },
]);

/** The number this demo tells people to try, printed on the sample sheet. */
export const DEMO_SHEET = "5W-0108-07";
