// What the note says and no line on the table says yet. Pure.
//
// Code cannot understand a note. It can see three things: a medicine with a strength that no line names, an
// amount that no line has, and words about taking, watching or coming back that no line stands on. What it
// finds goes to the clerk, who may write a line for it, and stays in front of the person until one is there.
// So it rather names too much than too little.
import { against, isAbout, standsOn } from "./against.js";
import { amountsIn, blank, clocksIn, daysIn, NO_NAME, partsOf, round, SIGNS } from "./words.js";

/** Words that ask something of the family. History, lab values and headings have none of them. */
const ASKS = /\b(?:PO|SC|SQ|INH|PRN|BID|TID|QID|q(?:AM|PM|HS|D|\d+h)|daily|twice|once|every|each|morning|evening|bedtime|nightly|call|notify|contact|report|if|return|F\/?U|follow[- ]?up|appt|appointment|visit|clinic|doctor|PCP|blood test|avoid|hold|stop|no|not|never|max|911|walk|weigh|elevate|lift\w*|driv\w*|breathe|smok\w*|tobacco|alcohol|etoh|baths?|swim\w*|wounds?|incision|food|meals?|finish|feet|bring|sodium|salt|fluids?|FR|questions?)\b|\bor (?:higher|lower|more|less|above|below)\b|[<>≥≤]|^\s*diet\b|\bg Na\b|\b\d{3}[-. ]\d{4}\b/i;
/** What can stand beside a medicine and is not on its line: "with food, finish course". */
const BESIDES = /\b(?:foods?|meals?|finish|complet\w*|course|avoid|no|call|if|until)\b/i;
const KEEPS_OFF = /^\s*(?:pls |please )?d\/c\s+(?!note\b|summary\b|instr|date\b|w(?:eigh)?t\b|dx\b|home\b|to\b|\d)/i; // "D/C ibuprofen" asks something, "D/C NOTE 01/08/2027" does not
/** A row that only says what comes next. */
const HEADING = /^\s*(?:d\/?c\s+(?:note|summary|instructions?|date|\d)\b.*|(?:(?:home|new|discharge|daily|current|changed|continued?|stopped|d\/?c)\s+)*(?:meds?|medications?|medicines?|diet|activity|f\/?u|follow[- ]?up|appts?|appointments?|call(?:\s+(?:if|us|for))?|return(?:\s+if)?|wound(?:\s+care)?|instructions?|questions|precautions?|warning signs?|plan|labs?|other)\s*:?\s*)$/i;
const NAMES = /\b(?:SpO2|O2|A1c|T[12]DM|B12|H[12])\b/gi; // digits that count nothing
const MEDICINE = /(?<![\p{L}\p{N}-])(\p{L}[\p{L}-]{2,}(?:\s+\p{L}[\p{L}-]{3,})?)(?:\s*\([^)]*\))?\s+\d[\d.,/-]*\s*(?:mg|mcg|g|units?|mEq|mL)\b/giu;
const NOT_ONE = new RegExp(`^(?:${NO_NAME})$`, "iu");

/**
 * @param {import("./against.js").Paper} paper
 * @param {{ from: string, line: any }[]} rows the words each line stands on, and the parsed line or null
 * @returns {{ words: string, some: boolean }[]} words of the note, letter for letter, in its order. some: a line stands on them and does not say all of it
 */
export function leftOver(paper, rows) {
  const { note, head } = paper, lines = rows.filter(({ line }) => line), all = parts(note);
  const within = (/** @type {import("./words.js").Place[]} */ places) => all.filter((part) => places.some((place) => place.from < part.to && place.to > part.from));
  /** The parts that a line answers: of those it was given, the ones that bear it out, or all when it takes them together. One that was given nothing answers whatever says the same. */
  const answered = lines.flatMap(({ from, line }) => {
    const given = from ? within(against(line, from, paper).places) : all, alone = line.type === "med" && from ? given : given.filter((part) => isAbout(line, part.text) || !standsOn(line, [part], paper).why);
    return (alone.length || !from ? alone : given).map((part) => ({ part, line }));
  });
  const said = lines.map(({ line }) => line.text.toLowerCase()).join("\n"), urgent = new Set(lines.flatMap(({ line }) => (line.type === "urgent" ? line.signs : [])));
  /** @type {{ from: number, to: number, last: number, some: boolean }[]} */
  const open = [];
  for (const [i, part] of all.entries()) {
    const { row, text } = part;
    // Where the note itself has a question mark, the person is asked about that (gaps.js), and no line should be made of it.
    if (row.text.includes("?") || (HEADING.test(row.text) && !KEEPS_OFF.test(row.text))) continue;
    const here = answered.filter((one) => one.part === part).map(({ line }) => line), asks = ASKS.test(text) || KEEPS_OFF.test(text), names = medicines(text);
    if (!answered.some((one) => one.part.row === row) && !medicines(row.text).length && !ASKS.test(row.text) && !KEEPS_OFF.test(row.text)) continue;
    const unnamed = names.some((words) => !words.some((word) => said.includes(word)));
    const has = here.flatMap(amountsOf), lost = amountsIn(numbersOnly(text, here, head.printed)).some((a) => !has.some((b) => a.kind === b.kind && Math.abs(a.n - b.n) < 1e-6));
    // Of the signs that mean 911, each one has to be on the sheet.
    const silent = /\b911\b/.test(row.text) && Object.entries(SIGNS).some(([sign, re]) => re.test(text) && !urgent.has(sign));
    const beside = here.length > 0 && here.every((line) => line.type === "med") && BESIDES.test(text);
    if (!(unnamed || silent || lost || beside || (!here.length && asks && !(text.includes("911") && urgent.size)))) continue;
    // Neighbours are shown together, the way the note has them.
    const before = open.at(-1);
    const some = here.length > 0;
    if (before?.last === i - 1 && before.some === some && all[before.last].row.from === row.from) Object.assign(before, { to: part.to, last: i });
    else open.push({ from: part.from, to: part.to, last: i, some });
  }
  return [...new Map(open.map(({ from, to, some }) => [note.slice(from, to), { words: note.slice(from, to), some }])).values()];
}

/** Every part of every row, with its place in the note. @param {string} note */
function parts(note) {
  let start = 0;
  return note.split("\n").flatMap((text) => {
    const from = start, row = { from, to: from + text.length, text };
    start += text.length + 1;
    return partsOf(text).map((part) => ({ from: from + part.from, to: from + part.to, text: part.text, row }));
  });
}

/** The names in front of a strength, as words. @param {string} text */
const medicines = (text) => [...text.matchAll(MEDICINE)].map((m) => m[1].toLowerCase().split(/\s+/).filter((word) => word.length > 2 && !NOT_ONE.test(word))).filter((words) => words.length);

/** A part without what counts nothing, and without what its lines say in another form: the ward, the day and the time of a visit. @param {string} text @param {any[]} lines @param {string} printed */
function numbersOnly(text, lines, printed) {
  const out = (/** @type {{ from: number, to: number }[]} */ places) => { for (const { from, to } of places) text = text.slice(0, from) + blank(text.slice(from, to)) + text.slice(to); };
  text = wardless(text, lines).replace(NAMES, blank).replace(/\b24\s?\/\s?7\b/g, blank).replace(/\((?:was|from)[^)]*\)/gi, blank);
  const visits = lines.filter((line) => line.type === "visit").map((line) => line.at.split("T"));
  if (!visits.length) return text;
  out(daysIn(text, printed).filter(({ day }) => visits.some(([one]) => one === day)));
  out(clocksIn(text).filter(({ at }) => visits.some(([, one]) => at.includes(one))));
  return text;
}

/** The ward as a note writes it. The 5 of Ward 5 West is no amount, neither there nor in a line. @param {any} line */
const wardOf = (line) => { const who = line.then?.who ?? line.who ?? ""; return who === "911" ? "" : who.replace(/^ward\s+/i, ""); };
/** @param {string} text @param {any[]} lines */
const wardless = (text, lines) => lines.map(wardOf).filter(Boolean).reduce((rest, ward) => { const at = rest.toLowerCase().indexOf(ward.toLowerCase()); return at < 0 ? rest : rest.slice(0, at) + blank(ward) + rest.slice(at + ward.length); }, text);

/** The amounts of a line. Two pills of 40 mg are the 80 mg of the note, and at most four of them in a day are its 160 mg. @param {any} line */
function amountsOf(line) {
  const said = amountsIn(wardless(line.text, [line])), [strength] = line.type === "med" ? amountsIn(line.strength) : [];
  if (!strength) return said;
  const { need, doses } = line, counts = [...Object.values(doses ?? {}), need?.pills, need?.max].filter(Boolean);
  return [...said, ...counts.map((count) => ({ ...strength, n: round(strength.n * count) })), ...(need ? [{ ...strength, kind: null, n: need.max / need.pills }] : [])];
}
