// Numbers and limits that the lower door states. tests/screens/door/door.test.mjs compares the numbers with bench/ink/results.json.

/** Public agent networks pressed into ink and read back (bench/ink). */
export const PUBLIC = { tried: 269, back: 269, oneSquare: 265 };

/** docs/DESIGN.md §9, in full. */
export const CANNOT = [
  "It cannot be recalled. Once it is on a fridge, it stays there.",
  "It can be copied, and whoever holds it can read it.",
  "It goes out of date, so it carries a “good until” date and can ask the ward.",
  "The first scan needs a connection to load the reader. After that, it works offline.",
  "A signature shows who printed it, not whether the advice is right.",
  "Our own translations were drafted by machine and cross-checked. No professional has reviewed them yet.",
  "It is not for real patients.",
];

export const SOURCES = [
  ["8% of patients who prefer another language received discharge instructions in that language", "BMC Health Services Research, 2025", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11844009/"],
  ["Patients immediately forget 40 to 80% of the medical information they are given", "Kessels, 2003", "https://pmc.ncbi.nlm.nih.gov/articles/PMC539473/"],
  ["Health programs that take federal money must have a qualified human translator review machine translation of critical text", "45 CFR 92.201(c)(3)", "https://www.ecfr.gov/current/title-45/part-92/section-92.201"],
];
