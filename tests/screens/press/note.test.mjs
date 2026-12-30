// What code holds against the note before a line of the clerk's comes on the table, what it finds that no line says, and
// the questions of the family. All of these mistakes were made by a live model on these notes.
import assert from "node:assert/strict";
import test from "node:test";
import { newDraft, notYet, propose, tick } from "../../../site/press/draft.js";
import { judged, readAsks } from "../../../site/press/family.js";
import { findGaps } from "../../../site/press/gaps.js";
import { leftOver } from "../../../site/press/left.js";
import { NOTES } from "../../../site/press/notes.js";
import { parseLine } from "../../../site/sheet/lines.js";

const [heart, lungs] = NOTES;
const unit = "Ward 4 South", head = { ...heart.head, unit, id: "4S-0113-05", printed: "2027-01-13" };
const sugar = `MARROW POINT GENERAL, 4 SOUTH
D/C 1/13/2027

56F DKA resolved. A1c 11.2. New to insulin, teaching done.

insulin glargine (Lantus) 20 units SC qHS
metformin 1000 mg PO BID w/ meals (AM, PM)
lisinopril 5 mg PO qAM

Call 4 South if BG >300 or <70
walk 10 min 2x/d
911: CP, trouble breathing
f/u endocrine clinic Wed Jan 20 2027 9:15 AM, Rm 305
24/7 line 4 South 555-0171`;
/** @param {string} text @param {string} from @param {string} [note] */
const put = (text, from, note = sugar) => { const { draft, result } = propose(newDraft(head, note), [{ text, from }]); return { rows: draft.rows.map((r) => r.text), why: result.ok ? result.not_a_line[0]?.why ?? null : result.reason }; };

test("what is not in the note does not come on the table", () => {
  const refused = [
    ["Questions, day or night: Ward 5 West, 555-0142.", "24/7 line 4 South 555-0171", /does not name Ward 5 West.*Ward 4 South/],
    ["Questions, day or night: Ward 4 South, 555-0142.", "24/7 line 4 South 555-0171", /555-0142 is not in the note/],
    ["Blood sugar 300 mg/dL or higher: call Ward 5 West.", "Call 4 South if BG >300", /does not name Ward 5 West/],
    ["Furosemide 40 mg, for extra water: take 1 pill in the morning.", "lisinopril 5 mg PO qAM", /does not name Furosemide/],
    ["Blood sugar 60 mg/dL or lower: call Ward 4 South.", "<70", /60 is not in these words/],
    ["Blood sugar 300 mg/dL or lower: call Ward 4 South.", "BG >300", /do not say that it is too low/],
    ["Weight down 3 lb or more in 1 day: call Ward 5 West.", "Call if ≥3 lb/24h", /do not say that it goes down/, heart.text],
    ["Take all of your antibiotic, even when you feel better.", "56F DKA resolved.", /do not say that/],
    ["Seizure or fainting: call 911.", "911: CP, trouble breathing", /./],
    ["<medicine> 5 mg, for blood pressure: take 1 pill in the morning.", "lisinopril 5 mg PO qAM", /blank/],
  ];
  for (const [text, from, why, note] of refused) {
    const got = put(/** @type {string} */ (text), /** @type {string} */ (from), /** @type {string | undefined} */ (note));
    assert.deepEqual(got.rows, [], String(text));
    assert.match(String(got.why), /** @type {RegExp} */ (why), String(text));
  }
});

test("a dose stays the dose of the note: how much, how often, when, and only for pills", () => {
  const from = "metformin 1000 mg PO BID";
  assert.match(String(put("Metformin 1,000 mg, for blood sugar: take 2 pills in the morning and 2 pills in the evening.", from).why), /comes to 2000 mg at a time. The note says 1000 mg/);
  assert.match(String(put("Metformin 1000 mg, for blood sugar: take 1 pill in the morning.", from).why), /in the morning and in the evening/);
  // The clerk quoted "BID" and left out "(AM, PM)". The row still says it.
  assert.match(String(put("Metformin 1000 mg, for blood sugar: take 1 pill in the morning and 1 pill at bedtime.", from).why), /in the morning and in the evening/);
  assert.deepEqual(put("metformin 1000 mg, for blood sugar: take 1 pills in the morning and 1 pills in the evening.", from).rows, ["Metformin 1,000 mg, for blood sugar: take 1 pill in the morning and 1 pill in the evening."]);
  assert.match(String(put("Lisinopril 5 mg, for blood pressure: take 1 pill at bedtime.", "lisinopril 5 mg PO qAM").why), /in the morning/);
  assert.match(String(put("Insulin glargine 20 units, for blood sugar: take 1 pill at bedtime.", "insulin glargine (Lantus) 20 units SC qHS").why), /not taken as a pill/);
  assert.match(String(put("Metformin 500 mg, for blood sugar: take 1 pill in the morning and 1 pill at bedtime.", "metformin 500 (1000?) mg PO BID", lungs.text).why), /question mark/);
});

test("code finishes what a model leaves rough", () => {
  assert.deepEqual(put("questions, day or night: 4 South, 555-0171.", "24/7 line 4 South 555-0171").rows, ["Questions, day or night: Ward 4 South, 555-0171."]);
  assert.deepEqual(put("Endocrine clinic: Wednesday, January 20, 2027, 9:15 am, Rm 305.", "endocrine clinic Wed Jan 20 2027 9:15 AM, Rm 305").rows, ["Endocrine clinic: Wednesday, January 20, 2027, 9:15 am, Room 305."]);
  assert.deepEqual(put("Chest pain, trouble breathing, fainting: call 911.", "911: CP, trouble breathing").rows, ["Chest pain or trouble breathing: call 911."], "a sign the note does not have is left out");
  assert.deepEqual(put("Do not take ibuprofen or naproxen.", "no NSAIDs: ibuprofen, naproxen", heart.text).rows, ["Do not take ibuprofen (Advil, Motrin) or naproxen (Aleve, Naprosyn)."]);
  for (const who of ["4 South Ward", "4 South", "Marrow Point General Ward 4 South"]) assert.deepEqual(put(`Blood sugar 300 mg/dL or higher: call ${who}.`, "BG >300").rows, ["Blood sugar 300 mg/dL or higher: call Ward 4 South."], who);
  assert.deepEqual(put("Put your feet up when sit.", "feet up when sitting", "feet up when sitting").rows, ["Put your feet up when you sit."], "a sentence of the book with a word gone");
  assert.deepEqual(put("Put your feet up when sit.", "walk 10 min 2x/d").rows, [], "and only where the note says so");
  // "Day or night" and 911 are what usually stands there. Where the note says less, or something else, code puts that.
  assert.deepEqual(put("Questions, day or night: Ward 4 South, 555-0171.", "Questions: 4 South 555-0171", "Questions: 4 South 555-0171").rows, ["Questions: Ward 4 South, 555-0171."]);
  assert.deepEqual(put("Chest pain: call 911.", "Return to ED for CP", "Return to ED for CP").rows, ["Chest pain: go to the emergency room."]);
  const { draft } = propose(newDraft(head, sugar), [{ text: "Trouble breathing: call 911.", from: "trouble breathing" }, { text: "Chest pain: call 911.", from: "CP" }]);
  assert.deepEqual(draft.rows.map((r) => [r.text, r.from]), [["Trouble breathing or chest pain: call 911.", "trouble breathing ... CP"]], "one alarm, one line");
  // What the sheet cannot print never comes on the table. Its words stay open until a good line stands on them.
  const rough = { text: "Acetaminophen (Tylenol): no more than 3000 mg a day, only when you need it.", from: "APAP prn, max 3 g/d" }, good = { text: "Acetaminophen (Tylenol): no more than 3 g a day.", from: "APAP prn, max 3 g/d" };
  const first = propose(newDraft(lungs.head, lungs.text), [rough]);
  assert.ok(first.result.ok);
  assert.deepEqual([first.draft.rows.length, first.result.not_a_line.length, first.result.no_line_yet.some((words) => words.includes("max 3 g/d"))], [0, 1, true]);
  const second = propose(first.draft, [good, rough]);
  assert.ok(second.result.ok);
  assert.deepEqual([second.draft.rows.length, second.result.no_line_yet.some((words) => words.includes("max 3 g/d"))], [1, false]);
});

test("the clerk's lines stand in the order of the note, and a line in a person's hands stays", () => {
  const [furosemide, metoprolol, lisinopril] = heart.byHand;
  let { draft } = propose(newDraft(heart.head, heart.text), [lisinopril]);
  ({ draft } = propose(draft, [metoprolol, furosemide]));
  assert.deepEqual(draft.rows.map((r) => r.text), [furosemide, metoprolol, lisinopril].map((l) => l.text));
  ({ draft } = propose(newDraft(heart.head, heart.text), [lisinopril]));
  draft = tick(draft, draft.rows[0].key, true);
  ({ draft } = propose(draft, [metoprolol, furosemide]));
  assert.deepEqual(draft.rows.map((r) => r.text), [lisinopril, furosemide, metoprolol].map((l) => l.text));
});

test("a person may write what they like", () => {
  const { draft } = propose(newDraft(head, sugar), [{ text: "Questions, day or night: Ward 5 West, 555-0142.", from: "" }], "hand");
  assert.equal(draft.rows.length, 1);
  assert.ok(tick(draft, draft.rows[0].key, true).rows[0].ticked);
});

test("the words that no line stands on yet are named, letter for letter", () => {
  const all = (/** @type {any} */ note) => note.byHand.map((/** @type {any} */ l) => ({ from: l.from, line: parseLine(l.text) }));
  const left = (/** @type {string} */ note, /** @type {any[]} */ rows) => leftOver({ note, head: heart.head }, rows).map(({ words }) => words);
  assert.deepEqual(left(heart.text, all(heart)), []);
  assert.deepEqual(leftOver({ note: lungs.text, head: lungs.head }, all(lungs)), [{ words: "F/U  CXR in 4-6 wk, PCP to arrange", some: false }]);
  // One line gone: its words are named, also when another line quotes the same row.
  for (const [i, line] of heart.byHand.entries()) {
    const rest = left(heart.text, all(heart).filter((/** @type {any} */ _, /** @type {number} */ at) => at !== i));
    assert.ok(rest.length >= 1 && rest.some((words) => line.from.includes(words.replace(/^.*?(?=\w+ clinic)/, "").slice(0, 9)) || words.includes(line.from.slice(0, 9))), `${line.text} -> ${rest}`);
  }
  // The whole row quoted by every line: the numbers tell. The 5 of 5 West is not the 5 of 5 lb.
  const row = "Daily wt qAM. Call if >3 lb/24h or 5 lb/wk";
  assert.deepEqual(left(row, [{ from: row, line: parseLine("Weight up 3 lb or more in 1 day: call Ward 5 West.") }]), ["Daily wt qAM", "5 lb/wk"]);
  assert.deepEqual(left("911: CP, SOB, syncope", [{ from: "911: CP, SOB, syncope", line: parseLine("Chest pain: call 911.") }]), ["SOB, syncope"]);
  // Another line's number in the same row is no answer, and neither is 2 pills to 2 liters.
  const line = (/** @type {string} */ from, /** @type {string} */ text) => ({ from, line: parseLine(text) });
  assert.deepEqual(left("IS 10x/h while awake. Walk 10 min TID", [line("Walk 10 min TID", "Walk for 10 minutes, 3 times a day.")]), ["IS 10x/h while awake"]);
  assert.deepEqual(left("furosemide 40 mg tab, 80 mg PO qAM, FR 2 L/d", [line("furosemide 40 mg tab, 80 mg PO qAM", "Furosemide 40 mg, for extra water: take 2 pills in the morning.")]), ["FR 2 L/d"]);
  assert.deepEqual(left("amoxicillin 500 mg PO TID x 7 days, w/ food", [line("amoxicillin 500 mg PO TID", "Amoxicillin 500 mg, for an infection: take 1 pill in the morning, 1 pill at noon and 1 pill in the evening.")]), ["amoxicillin 500 mg PO TID x 7 days", "w/ food"], "the 7 days are on no line");
  assert.deepEqual(leftOver({ note: "Lifting max 10 lb x 2 wk", head: heart.head }, [line("Lifting max 10 lb", "Lifting: no more than 10 lb.")]), [{ words: "Lifting max 10 lb x 2 wk", some: true }], "a line is there, and the 2 weeks are not on it");
  const both = "amoxicillin 500 mg PO TID with food", medicine = line(both, "Amoxicillin 500 mg, for an infection: take 1 pill in the morning, 1 pill at noon and 1 pill in the evening.");
  assert.deepEqual([left(both, [medicine]), left(both, [medicine, line("with food", "Take your pills with food.")])], [[both], []], "a line about the pill says nothing about food");
  // A line that a person took from the book, without words of the note, still answers the words that say the same.
  assert.deepEqual(left("DIET  2 g Na, FR 2 L/d", [line("", "Sodium: no more than 2,000 mg a day.")]), ["FR 2 L/d"]);
  // A visit says its day and time in another form.
  assert.deepEqual(left("heart clinic Fri 1/15 1030, Rm 210", [line("heart clinic Fri 1/15 1030, Rm 210", "Heart clinic: Friday, January 15, 2027, 10:30 am, Room 210.")]), []);
  // History, lab values and headings ask nothing of a family.
  assert.deepEqual(left(heart.text.split("\n").slice(0, 6).join("\n"), []), []);
  for (const heading of ["MEDS", "Follow-up:", "D/C NOTE 1/8/2027", "CALL IF:", "HOME MEDS:", "Diet", "WOUND CARE"]) assert.deepEqual(left(heading, []), [], heading);
  for (const asks of ["D/C ibuprofen", "D/C meds: furosemide 40 mg PO qAM", "NO SMOKING", "WEIGH DAILY", "Family doctor Fri 1/15 10:30a, Rm 210", "Blood test Mon 1/18 8:00a", "amoxicillin 1 g twice a day", "ASA 81 mg every morning", "Notify ward if fever 101 F or higher", "Ward 5 West: 555.0142"]) assert.deepEqual(left(asks, []), [asks]);
  assert.ok(left(sugar, []).includes("insulin glargine (Lantus) 20 units SC qHS"));
});

test("what is open reaches the person: a row for each, with the words of the note", () => {
  const { draft } = propose(newDraft(lungs.head, lungs.text), lungs.byHand.slice(1), "hand");
  const gaps = findGaps(null, draft, notYet(draft));
  assert.deepEqual(gaps.map((g) => g.from), ["metformin 500 (1000?) mg PO BID", "amoxicillin-clavulanate 875 mg PO BID AM + PM", "F/U  CXR in 4-6 wk, PCP to arrange"]);
});

test("the family's questions: only questions, without numbers or links", () => {
  assert.deepEqual(readAsks("1. Can she drive?\n- “When may she shower?”\nTake 2 pills.\nMay she take 3 pills?\nCan she drive?\nSee https://x.example?\n**What if she forgets a pill?**\nOk?"), ["Can she drive?", "When may she shower?", "What if she forgets a pill?"]);
  assert.equal(readAsks(Array.from({ length: 30 }, (_, i) => `Is it fine to do ${"x".repeat(i + 1)}?`).join("\n")).length, 8);
  assert.deepEqual(readAsks(/** @type {any} */ (undefined)), []);
});

test("who to call is no answer, unless that was the question", () => {
  const sheet = { lines: [{ n: 1, type: "med" }, { n: 2, type: "urgent" }, { n: 3, type: "call" }] };
  const answer = (/** @type {any} */ parts) => /** @type {any} */ ({ none: false, about: null, verdict: null, lines: [], ...parts });
  assert.deepEqual(judged("Can she drive?", answer({ none: true, lines: [3] }), sheet), { ask: "Can she drive?", lines: [], open: true });
  assert.equal(judged("Can she drink wine?", answer({ about: "wine", lines: [1, 3] }), sheet).open, true);
  assert.equal(judged("Can he sleep flat?", answer({ lines: [2] }), sheet).open, true, "911 is no answer to that");
  assert.deepEqual(judged("What if she has chest pain?", answer({ lines: [2, 3] }), sheet), { ask: "What if she has chest pain?", lines: [2], open: false });
  assert.deepEqual(judged("Who do we call at night?", answer({ lines: [3] }), sheet), { ask: "Who do we call at night?", lines: [3], open: false });
});
