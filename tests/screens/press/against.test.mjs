// Every part of a line is looked for in the note. A row here is: the note, the line, and why it is refused, or null when
// the note bears it out. Where the clerk's words are not the whole note, they stand last.
import assert from "node:assert/strict";
import test from "node:test";
import { against, chosen } from "../../../site/press/against.js";
import { NOTES } from "../../../site/press/notes.js";
import { USUAL } from "../../../site/press/usual.js";
import { PURPOSES } from "../../../site/sheet/book.js";
import { parseLine } from "../../../site/sheet/lines.js";

const [heart, lungs] = NOTES, { head } = heart;
/** @typedef {[note: string, line: string, why: RegExp | null, from?: string]} Case */
/** @param {Case[]} cases */
function all(cases) {
  for (const [note, text, why, from = note] of cases) {
    const line = parseLine(text), say = `${JSON.stringify(note)} -> ${text}`;
    assert.ok(line, `not a line: ${text}`);
    const got = against(line, from, { note, head }).why;
    if (why) assert.match(String(got), why, say); else assert.equal(got, null, say);
  }
}
const furosemide = (/** @type {string} */ how, mg = "40 mg") => `Furosemide ${mg}, for extra water: take ${how}.`;
const metoprolol = (/** @type {string} */ how) => `Metoprolol 50 mg, for the heart: take ${how}.`;
const sugar = (/** @type {string} */ mg, /** @type {string} */ how) => `Metformin ${mg}, for blood sugar: take ${how}.`;
const pain = (/** @type {number} */ n, /** @type {number} */ hours, /** @type {number} */ max, mg = "500 mg", name = "Acetaminophen") => `${name} ${mg}, for pain: take ${n} pill${n > 1 ? "s" : ""} only when you need it, at least ${hours} hours apart, no more than ${max} pills a day.`;

test("the lines we wrote by hand are borne out by their notes", () => {
  for (const { text: note, head: top, byHand } of NOTES) for (const { text, from } of byHand) assert.equal(against(parseLine(text), from, { note, head: top }).why, null, text);
});

test("how much: one pill, what to take, and how many", () => {
  all([
    ["furosemide 40 mg tab, 80 mg PO qAM (was 40)", furosemide("2 pills in the morning"), null],
    ["furosemide 40 mg tab, 80 mg PO qAM (was 40)", furosemide("1 pill in the morning"), /comes to 40 mg at a time. The note says 80 mg/],
    ["furosemide 40 mg tab, 80 mg PO qAM (was 40)", furosemide("1 pill in the morning"), /comes to 40 mg/, "furosemide 40 mg tab"], // half a quote hides nothing
    ["furosemide 80 mg PO qAM", furosemide("2 pills in the morning"), /has no 40 mg of Furosemide. It says 80 mg/],
    ["furosemide 40 mg PO qAM, was 20 mg", furosemide("1 pill in the morning"), null],
    ["furosemide 40 mg 2 tabs PO qAM", furosemide("2 pills in the morning"), null],
    ["furosemide 40 mg tab x2 qAM", furosemide("2 pills in the morning"), null],
    ["furosemide 40 mg tab x 2 days qAM", furosemide("2 pills in the morning"), /comes to 80 mg/],
    ["furosemide 40 mg, two tabs (80 mg) every morning", furosemide("2 pills in the morning"), null],
    ["furosemide 40 mg tab, 3 tabs (80 mg) every morning", furosemide("2 pills in the morning"), /do not agree/],
    ["furosemide 20-40 mg PO qAM", furosemide("1 pill in the morning"), /choice of doses/],
    ["furosemide 40 mg 1-2 tabs qAM", furosemide("1 pill in the morning"), /choice of doses/],
    ["furosemide 40 mg 1/2 tab qAM", furosemide("1 pill in the morning"), /whole pills only/],
    ["furosemide PO qAM", furosemide("1 pill in the morning"), /gives no dose/],
    ["furosemide 40 mg qAM, 20 mg qPM", furosemide("1 pill in the morning and 1 pill in the evening"), /more than one dose/],
    ["metformin 1 g PO BID", sugar("1,000 mg", "1 pill in the morning and 1 pill at bedtime"), null],
    ["metformin 1 g PO BID", sugar("1,000 mg", "2 pills in the morning and 2 pills at bedtime"), /comes to 2000 mg at a time. The note says 1000 mg/],
    ["metformin 500 mg tab, 1 g PO BID", sugar("500 mg", "2 pills in the morning and 2 pills at bedtime"), null],
    ["metformin 500 mg tab, 1 g PO BID", sugar("500 mg", "1 pill in the morning and 1 pill at bedtime"), /comes to 500 mg/],
    ["levothyroxine 75 mcg PO qAM", "Levothyroxine 75 mcg, for the thyroid: take 1 pill in the morning.", null],
    ["levothyroxine 75 mcg PO qAM", "Levothyroxine 75 mg, for the thyroid: take 1 pill in the morning.", /has no 75 mg/],
    ["amoxicillin-clavulanate 875-125 mg PO BID", "Amoxicillin-clavulanate 875 mg, for an infection: take 1 pill in the morning and 1 pill in the evening.", null],
    ["Augmentin 875 mg PO BID", "Amoxicillin 875 mg, for an infection: take 1 pill in the morning and 1 pill in the evening.", /does not name Amoxicillin/], // it holds more than that
    ["ASA 81 mg PO daily", "Aspirin 81 mg, for the heart: take 1 pill in the morning.", null],
    ["Lasix 40 mg PO qAM", furosemide("1 pill in the morning"), null],
    // a name of two words
    ["Metoprolol tartrate 50 mg PO qAM", metoprolol("1 pill in the morning"), null], ["Metoprolol tartrate 50 mg PO qAM", "Metoprolol tartrate 50 mg, for the heart: take 1 pill in the morning.", null], ["Metoprolol tartrate 50 mg PO qAM", "Metoprolol succinate 50 mg, for the heart: take 1 pill in the morning.", /does not say succinate/],
    ["metoprolol succinate (Toprol XL) 50 mg PO qAM, docusate sodium 100 mg PO qHS", metoprolol("1 pill in the morning"), null], ["metoprolol succinate 50 mg, docusate sodium 100 mg PO qHS", metoprolol("1 pill at bedtime"), /does not say when/],
    ["aspirin clopidogrel 75 mg PO qAM", "Aspirin 75 mg, for the heart: take 1 pill in the morning.", /gives no dose/],
    // each time has its own count
    ["Furosemide 40 mg: 2 tabs in the morning, 1 tab in the evening", furosemide("2 pills in the morning and 1 pill in the evening"), null],
    ["Furosemide 40 mg: 2 tabs in the morning, 1 tab in the evening", furosemide("2 pills in the morning and 2 pills in the evening"), /says 2 in the morning and 1 in the evening/],
    ["Furosemide 40 mg: 2 tabs in the morning, 1 tab in the evening", furosemide("1 pill in the morning and 2 pills in the evening"), /says 2 in the morning and 1 in the evening/],
    ["Metoprolol 50 mg: 1 tab in the morning, 1/2 tab at bedtime", metoprolol("1 pill in the morning and 1 pill at bedtime"), /whole pills only/],
    ["furosemide 40 mg 2 tabs, then 1 tab, qAM", furosemide("2 pills in the morning"), /more than one dose|no sentence for this way/],
    ["Potassium chloride 20 mEq PO daily", "Potassium chloride 20 mEq, for low potassium: take 1 pill in the morning.", null],
    ["Potassium chloride 20 mEq (1500 mg) PO daily", "Potassium chloride 20 mEq, for low potassium: take 1 pill in the morning.", null],
    ["Potassium chloride 20 mEq (1500 mg) PO daily", "Potassium chloride 1,500 mg, for low potassium: take 1 pill in the morning.", null],
    ["Potassium chloride 20 mEq PO daily", "Potassium chloride 10 mEq, for low potassium: take 1 pill in the morning.", /has no 10 mEq of Potassium chloride. It says 20 mEq/],
    ["Potassium chloride 20 mEq PO daily", "Potassium chloride 20 mg, for low potassium: take 1 pill in the morning.", /has no 20 mg of Potassium chloride. It says 20 mEq/],
  ]);
});

test("when: the times of the note, or as many as it says", () => {
  all([
    ["metoprolol 50 mg PO BID, AM + HS", metoprolol("1 pill in the morning and 1 pill at bedtime"), null],
    ["metoprolol 50 mg PO BID, AM + HS", metoprolol("1 pill in the morning and 1 pill in the evening"), /in the morning and at bedtime/],
    ["metoprolol 50 mg PO BID, AM + HS", metoprolol("1 pill in the morning and 1 pill in the evening"), /in the morning and at bedtime/, "metoprolol 50 mg PO BID"],
    ["metoprolol 50 mg PO BID", metoprolol("1 pill in the morning and 1 pill in the evening"), null],
    ["metoprolol 50 mg PO BID", metoprolol("1 pill in the morning and 1 pill at noon"), /spread over the day/],
    ["metoprolol 50 mg PO q12h", metoprolol("1 pill in the morning"), /2 times a day, and this line has 1/],
    ["metoprolol 50 mg PO daily", metoprolol("1 pill in the morning and 1 pill at bedtime"), /once a day, and this line has 2/],
    ["metoprolol 50 mg PO daily", metoprolol("1 pill at bedtime"), null],
    ["metoprolol 50 mg every morning", metoprolol("1 pill at bedtime"), /in the morning/],
    ["metoprolol 50 mg at 8 AM and 8 PM", metoprolol("1 pill in the morning and 1 pill in the evening"), null],
    ["metoprolol 50 mg PO qAM (was BID)", metoprolol("1 pill in the morning"), null],
    ["metoprolol 50 mg BID qAM", metoprolol("1 pill in the morning"), /2 times a day and names 1/],
    ["metoprolol 50 mg PO TID", metoprolol("1 pill in the morning, 1 pill at noon and 1 pill in the evening"), null],
    ["metoprolol 50 mg PO", metoprolol("1 pill in the morning"), /does not say when/],
    ["metoprolol 50 mg PO every other day", metoprolol("1 pill in the morning"), /no sentence for this way/],
    ["metoprolol 50 mg daily x 3 days then 25 mg", metoprolol("1 pill in the morning"), /no sentence for this way/],
    ["metoprolol 50 mg tab. Take 1 tab twice daily.", metoprolol("1 pill in the morning and 1 pill at bedtime"), null],
    ["metoprolol 50 mg PO BID. Walk 3x/day", metoprolol("1 pill in the morning and 1 pill at bedtime"), null], // the walk is not the pill
    // what comes in a sentence of its own is still about it
    ["metoprolol 50 mg PO daily. Discontinued.", metoprolol("1 pill in the morning"), /does not say to take/],
    ["metoprolol 50 mg PO daily. Not sure about the dose?", metoprolol("1 pill in the morning"), /question mark/],
    ["metoprolol 50 mg PO daily. Stop smoking. Hold lisinopril.", metoprolol("1 pill in the morning"), null],
    ["? metoprolol 50 mg PO daily", metoprolol("1 pill in the morning"), /question mark/], ["Restart? Metoprolol 50 mg PO daily", metoprolol("1 pill in the morning"), /question mark/],
    ["Ready to go? Yes. metoprolol 50 mg PO daily", metoprolol("1 pill in the morning"), null],
    ["lisinopril 10 mg PO qAM\natorvastatin 40 mg PO qHS", "Atorvastatin 40 mg, for cholesterol: take 1 pill in the morning.", /at bedtime/, "qAM ... atorvastatin 40 mg PO"],
    ["lisinopril 10 mg PO qAM, atorvastatin 40 mg PO qHS", "Atorvastatin 40 mg, for cholesterol: take 1 pill in the morning.", /at bedtime/],
    [heart.text, furosemide("1 pill at bedtime"), /not about Furosemide/, "atorvastatin 40 mg PO qHS"],
  ]);
});

test("only pills, only what is given, and only when needed when the note says so", () => {
  all([
    ["enoxaparin 40 mg SC daily", "Enoxaparin 40 mg, for blood clots: take 1 pill in the morning.", /not taken as a pill/, "enoxaparin 40 mg"],
    ["amoxicillin 400 mg/5 mL susp PO BID", "Amoxicillin 400 mg, for an infection: take 1 pill in the morning and 1 pill at bedtime.", /not taken as a pill/],
    [lungs.text, sugar("500 mg", "1 pill in the morning and 1 pill at bedtime"), /question mark/, "metformin 500"],
    ["HOLD metoprolol 50 mg PO BID", metoprolol("1 pill in the morning and 1 pill at bedtime"), /does not say to take/],
    ["metoprolol 50 mg PO BID - hold", metoprolol("1 pill in the morning and 1 pill at bedtime"), /does not say to take/],
    ["Do not take metoprolol 50 mg BID", metoprolol("1 pill in the morning and 1 pill at bedtime"), /does not say to take/],
    ["D/C meds: metoprolol 50 mg PO BID", metoprolol("1 pill in the morning and 1 pill at bedtime"), null],
    ["acetaminophen 500 mg PO q6h PRN", pain(1, 6, 4), null],
    ["acetaminophen 500 mg PO q6h PRN", pain(1, 6, 6), /no more than 4 pills a day/],
    ["acetaminophen 500 mg, 2 tabs PO q6h prn pain, max 8/d", pain(2, 6, 8), null],
    ["acetaminophen 500 mg tab, 1000 mg PO q6h PRN, max 6 tabs/d", pain(2, 6, 6), null],
    ["APAP 500 mg PO every 8 hours as needed for pain, max 3 g/d", pain(1, 8, 6), null],
    ["APAP 500 mg PO every 8 hours as needed for pain, max 3 g/d", pain(1, 6, 6), /8 hours apart/],
    ["oxycodone 5 mg PO q6h PRN, max 4 tabs/d", pain(4, 6, 4, "5 mg", "Oxycodone"), /comes to 20 mg at a time. The note says 5 mg/],
    ["oxycodone 5 mg PO PRN", pain(1, 6, 4, "5 mg", "Oxycodone"), /how many hours apart/],
    ["Acetaminophen 500 mg 2 tabs PO q6h PRN pain. Max 3 g/day.", pain(2, 6, 6), null], ["Acetaminophen 500 mg 2 tabs PO q6h PRN pain. Max 3 g/day.", pain(2, 6, 8), /no more than 6 pills a day/],
    ["acetaminophen 500 mg PO q6h PRN. Max 2 L of fluids a day.", pain(1, 6, 4), null], // that is not the pill either
    ["Oxycodone 5 to 10 mg PO q6h PRN pain", pain(1, 6, 4, "10 mg", "Oxycodone"), /choice of doses/], ["Oxycodone 5 mg: take 1 or 2 tabs PO q6h PRN pain", pain(2, 6, 8, "5 mg", "Oxycodone"), /choice of doses/], ["Oxycodone 5 mg: one to two tabs PO q6h PRN pain", pain(1, 6, 4, "5 mg", "Oxycodone"), /choice of doses/],
    ["Zelorax 100 mcg PO q6h PRN pain, max 200 mcg/day", pain(1, 6, 2, "100 mcg", "Zelorax"), null], ["Zelorax 100 mcg PO q6h PRN pain, max 200 mcg/day", pain(1, 6, 4, "100 mcg", "Zelorax"), /no more than 2 pills a day/],
    ["oxycodone 5 mg PO q6h", pain(1, 6, 4, "5 mg", "Oxycodone"), /only when it is needed/],
    ["oxycodone 5 mg PO q6h PRN", "Oxycodone 5 mg, for pain: take 1 pill in the morning and 1 pill at bedtime.", /only when it is needed/],
  ]);
});

test("what a medicine is for is held against what it is usually given for", () => {
  all([
    ["furosemide 40 mg PO qAM", "Furosemide 40 mg, for sleep: take 1 pill in the morning.", /usually for extra water/],
    ["gabapentin 300 mg PO qHS for sleep", "Gabapentin 300 mg, for sleep: take 1 pill at bedtime.", null], // the note says so itself
    ["gabapentin 300 mg PO qHS", "Gabapentin 300 mg, for sleep: take 1 pill at bedtime.", /usually for pain or seizures/],
  ]);
  const twice = (/** @type {string} */ text, /** @type {string} */ note) => chosen(parseLine(text), note, { note, head });
  assert.match(String(twice("Zelorax 5 mg, for the heart: take 1 pill in the morning.", "zelorax 5 mg PO qAM")), /code does not know this medicine/);
  assert.match(String(twice(metoprolol("1 pill in the morning"), "metoprolol 50 mg daily")), /once a day. It does not say at what time/);
  assert.equal(twice(metoprolol("1 pill in the morning"), "metoprolol 50 mg qAM"), null);
  for (const [name, purposes] of USUAL) for (const id of purposes) assert.ok(PURPOSES[id], `${name}: ${id}`);
});

test("what to keep away from has to be named, and nothing that is also given", () => {
  const nsaids = "Do not take ibuprofen (Advil, Motrin) or naproxen (Aleve).";
  all([
    ["no NSAIDs: ibuprofen, naproxen", nsaids, null], ["avoid NSAIDs", nsaids, null], ["D/C ibuprofen, naproxen", nsaids, null], ["allergic to penicillin", "Do not take penicillin.", null],
    ["No tobacco", nsaids, /do not name ibuprofen/],
    [heart.text, "Do not take furosemide.", /do not say to keep away/, "furosemide 40 mg tab, 80 mg PO qAM"],
    ["No changes. Do not stop furosemide", "Do not take furosemide.", /do not say to keep away/],
    ["furosemide 40 mg PO qAM\nno NSAIDs or furosemide", "Do not take furosemide.", /also says how to take/, "no NSAIDs or furosemide"],
    ["hold metformin until Monday", "Do not take metformin.", /for a time/], ["no aspirin for 7 days", "Do not take aspirin.", /for a time/], ["no aspirin unless told", "Do not take aspirin.", /exception/],
    ["avoid ibuprofen", "Do not take ibuprofen (Tylenol).", /Tylenol is not a name of ibuprofen/],
    ["Furosemide (Lasix) 40 mg PO daily.\nAvoid ibuprofen.", "Do not take ibuprofen (Lasix).", /Lasix is not a name of ibuprofen/, "Avoid ibuprofen."],
    ["Avoid zelorax (Zelo)", "Do not take zelorax (Zelo).", null], ["Zelo at home.\nAvoid zelorax", "Do not take zelorax (Zelo).", /Zelo is not a name of zelorax/, "Avoid zelorax"],
  ]);
});

test("the most of something: what it is, how much, and that it is a most", () => {
  all([
    ["DIET 2 g Na, FR 2 L/d", "Sodium: no more than 2,000 mg a day.", null], ["DIET 2 g Na, FR 2 L/d", "Drinks: no more than 2 liters a day.", null, "FR 2 L/d"], ["FR 2000 mL/d", "Drinks: no more than 2 liters a day.", null], ["fluids max 1.5 L", "Drinks: no more than 1,500 mL a day.", null],
    [heart.text, "Drinks: no more than 5 liters a day.", /5 is not in these words/, "FR 2 L/d"], // the 5 of 5 West
    [heart.text, "Sodium: no more than 2,000 mg a day.", /2000 is not in these words/, "FR 2 L/d"], ["drink at least 2 L/d", "Drinks: no more than 2 liters a day.", /asks for more/], ["push fluids 2 L/d", "Drinks: no more than 2 liters a day.", /asks for more/],
    ["Drink > 2 L of water daily.", "Drinks: no more than 2 liters a day.", /asks for more/], ["Drink more than 2 L of fluids a day.", "Drinks: no more than 2 liters a day.", /asks for more/], ["Fluids 2 L or more a day", "Drinks: no more than 2 liters a day.", /asks for more/], ["fluids 2 L+ /day", "Drinks: no more than 2 liters a day.", /asks for more/],
    ["Do not drink more than 2 L a day", "Drinks: no more than 2 liters a day.", null], ["Fluid restriction: not over 2 L/d", "Drinks: no more than 2 liters a day.", null],
    ["APAP prn, max 3000 mg/d", "Acetaminophen (Tylenol): no more than 3 g a day.", null], ["APAP 1 g PO q8h", "Acetaminophen (Tylenol): no more than 1 g a day.", /how much is the most/], [lungs.text, "Acetaminophen (Tylenol): no more than 1 g a day.", /1 is not in/, "APAP prn, max 3 g/d"],
    ["no lifting >10 lb", "Lifting: no more than 10 lb.", null], ["no lifting >5 kg", "Lifting: no more than 5 lb.", /5 is not in/], [heart.text, "Lifting: no more than 40 lb.", /not about lifting/, "furosemide 40 mg tab, 80 mg PO qAM"],
  ]);
});

test("when to call: what, how much, which way, how fast, and whom", () => {
  const up = (/** @type {number} */ n, span = "1 day", dir = "up") => `Weight ${dir} ${n} lb or more in ${span}: call Ward 5 West.`;
  const high = (/** @type {string} */ what) => `${what} or higher: call Ward 5 West.`, low = (/** @type {string} */ what) => `${what} or lower: call Ward 5 West.`;
  const weight = "Call if >3 lb/24h or 5 lb/wk", both = "Call if BG <70 or >300", many = "Call if SBP <90 or >180, HR >120, T 101 F or SpO2 90% or less";
  all([
    [weight, up(3), null], [weight, up(5, "1 week"), null], [weight, up(5), /5 lb in 1 week/], [weight, up(3, "1 week"), /3 lb in 1 day/], [heart.text, up(1), /1 is not in/, "Call if ≥3 lb/24h"], [weight, up(24), /24 is not in/], [weight, up(3, "1 day", "down"), /goes down/],
    ["Call if losing 3 lb/24h", up(3, "1 day", "down"), null], ["Call if losing 3 lb/24h", up(3), /goes up/], ["call for wt loss >5 lb in a week", up(5, "1 week", "down"), null], ["Call: wt gain 3 lbs overnight", up(3), null], ["call if wt up 3 lb", up(3), /in how many days/], ["call if wt up 2 kg/wk", up(2, "1 week"), /2 is not in/], ["wt up 3 lb/24h since adm", up(3), /not say to call/],
    [both, high("Blood sugar 300 mg/dL"), null], [both, low("Blood sugar 70 mg/dL"), null], [both, high("Blood sugar 70 mg/dL"), /too high/], [both, low("Blood sugar 300 mg/dL"), /too low/],
    [many, low("Top blood pressure number 90"), null], [many, high("Top blood pressure number 180"), null], [many, high("Pulse 120"), null], [many, low("Pulse 90"), /90 is not in/], [many, high("Pulse 180"), /180 is not in/], [many, high("Fever 101 F"), null], [many, low("Oxygen level 90%"), null], ["Call if HR >101 or T 102", high("Fever 101 F"), /101 is not in/], ["Call if HR >101 or T 102", high("Pulse 102"), /102 is not in/],
    ["Call for temp > 38.5 C", high("Fever 38.5 C"), null], ["Call for temp > 38.5 C", high("Fever 101 F"), /101 is not in/], ["Return if fever 101 or above", high("Fever 101 F"), null],
    ["Call if no urine x 1 day", "No urine for 24 hours or more: call Ward 5 West.", null], ["call if no BM in 3 days", "No bowel movement for 3 days or more: call Ward 5 West.", null], ["Call for no BM x3d", "No bowel movement for 3 days or more: call Ward 5 West.", null], ["call if BM in 3 days", "No bowel movement for 3 days or more: call Ward 5 West.", /do not say that/], ["Call: vomiting > 24h", "Throwing up for 24 hours or more: call Ward 5 West.", null],
    ["CALL 5 WEST IF:\n- wt up 3 lb in a day\n- T 101", up(3), null, "wt up 3 lb in a day"], ["CALL IF:\n- wt up 3 lb in a day\n- T 101", high("Fever 101 F"), null, "T 101"],
    ["Call cardiology if BG >300", high("Blood sugar 300 mg/dL"), /call cardiology here/], ["Call 5 West if BG >300", high("Blood sugar 300 mg/dL"), null], ["911 if BG <50", low("Blood sugar 50 mg/dL"), /911 or the emergency room/],
    ["Go to the Emergency Room if BP > 180", high("Top blood pressure number 180"), /911 or the emergency room/], ["EMERGENCY ROOM IF:\n- SBP > 180", high("Top blood pressure number 180"), /911 or the emergency room/, "SBP > 180"], ["911 FOR:\n- chest pain\n- call 5 West if SBP > 180", high("Top blood pressure number 180"), null, "call 5 West if SBP > 180"],
    // a t, an f or a p inside another word is no temperature and no pulse
    ["Call 5 West if vomiting - can't keep fluids down for 24 hours", "Throwing up for 24 hours or more: call Ward 5 West.", null], ["Call 5 West if stool hasn't passed for 3 days", "No bowel movement for 3 days or more: call Ward 5 West.", null], ["Call 5 West: vomiting, f/u w/ PCP, > 24 hours", "Throwing up for 24 hours or more: call Ward 5 West.", null],
    [heart.text, "Weight up 3 lb or more in 1 day: call Ward 2 North.", /does not name Ward 2 North. This sheet is from Ward 5 West/, "Call if ≥3 lb/24h"],
  ]);
});

test("the signs of an emergency are the note's own", () => {
  all([
    ["911: CP, SOB, syncope", "Chest pain, trouble breathing or fainting: call 911.", null], ["911: CP, SOB, syncope", "Chest pain or new confusion: call 911.", /do not name confusion/],
    ["911: leg swelling", "Swelling in one leg: call 911.", null], ["911: leg swelling", "Swelling of the face: call 911.", /do not name face swelling/], ["911: facial swelling", "One side of the face drooping: call 911.", /do not name face drooping/], ["911: facial swelling", "Swelling of the face: call 911.", null], ["911: facial droop, slurred speech", "One side of the face drooping or trouble speaking: call 911.", null],
    ["Call 5 West if CP", "Chest pain: call 911.", /does not name 911/], ["Return to ED for CP", "Chest pain: go to the emergency room.", null], ["Go to the Emergency Department for chest pain.", "Chest pain: go to the emergency room.", null], ["EMERGENCY ROOM:\n- chest pain", "Chest pain: go to the emergency room.", null, "chest pain"], ["Return to ED for CP", "Chest pain: call 911.", /does not name 911/],
    ["CALL 911:\n- chest pain\n- blue lips", "Chest pain: call 911.", null, "chest pain"], ["adm w/ chest pain\n911: SOB", "Chest pain: call 911.", /does not name 911/, "chest pain"], ["911: no stool", "Blood in the stool: call 911.", /do not name blood in stool/],
  ]);
});

test("a visit: which, the day, the time and the place", () => {
  const clinic = (/** @type {string} */ day, time = "10:30 am", place = "Room 210", what = "Heart clinic") => `${what}: ${day}, 2027, ${time}, ${place}.`, friday = "Friday, January 15";
  const note = "F/U heart clinic Fri 1/15/2027 10:30a, Rm 210";
  all([
    [note, clinic(friday), null], ["cardiology 1/15 @ 1030, Rm 210", clinic(friday), null], ["Heart clinic Jan 15 at 10:30, Room 210", clinic(friday), null], ["heart clinic Fri 15 Jan 2027 10:30 AM Rm 210", clinic(friday), null],
    [note, clinic("Wednesday, January 27"), /another day/], [note, clinic(friday, "8:30 am"), /another time/], [note, clinic(friday, "10:30 pm"), /another time/], [note, clinic(friday, "10:30 am", "Room 212"), /do not say 212/], [note, clinic(friday, "10:30 am", "Room 210", "Kidney clinic"), /do not name Kidney clinic/],
    ["heart clinic Mon 1/15 10:30a, Rm 210", clinic(friday), /weekday and the date/], ["heart clinic 1/15, Rm 210", clinic(friday), /no time/], ["heart clinic 10:30a, Rm 210", clinic(friday), /no day/], ["heart clinic in 2 wk, Rm 210", clinic(friday), /no day/],
    ["lipid clinic 1/15 10:30a, Rm 210", clinic(friday, "10:30 am", "Room 210", "Lipid clinic"), null], ["BMP Mon 1/18 0800, Lab 2", "Blood test: Monday, January 18, 2027, 8:00 am, Lab 2.", null],
  ]);
});

test("whom to call with a question: the number of the note, and when someone answers", () => {
  const ask = (hours = ", day or night", tel = "555-0142", who = "Ward 5 West") => `Questions${hours}: ${who}, ${tel}.`;
  all([
    ["Pt questions 24/7: 5 West 555-0142", ask(), null], ["Questions: 5 West 555.0142", ask(""), null], ["Questions: 5 West 555-0142", ask(), /does not say day or night/], ["Questions M-F 8-5: 5 West 555-0142", ask(""), /when someone answers/],
    ["Questions: 5 West 555-0142", ask("", "555-0143"), /555-0143 is not in the note/], ["Questions: 5 West 555-0142\nPharmacy 555-0199", ask("", "555-0199"), /not in these words/, "Questions: 5 West 555-0142"], ["Questions 24/7: 5 West 555-0142", ask(", day or night", "555-0142", "Ward 2 North"), /does not name Ward 2 North/],
    // whose number it is
    ["Call Pharmacy at 555-0188.", ask("", "555-0188"), /this number for Pharmacy, not for Ward 5 West/], ["Follow up at Heart clinic Jan 12 at 10 AM.\nPharmacy: 555-0188.", ask("", "555-0188", "Heart clinic"), /this number for Pharmacy, not for Heart clinic/, "Pharmacy: 555-0188."], ["Questions: 5 West 555-0142, fax 555-0199", ask("", "555-0199"), /this number for fax/],
    ["Questions: Heart clinic 555-0177", ask("", "555-0177", "Heart clinic"), null], ["Heart clinic F/U 1/15 10:30a, Rm 210\nQuestions 555-0177", ask("", "555-0177", "Heart clinic"), /do not name Heart clinic/, "Questions 555-0177"], ["Questions: call us at 555-0142", ask(""), null], ["Questions: 5W desk (555) 555-0142", ask("", "555-555-0142"), null],
    ["Questions: 5W desk 555-0142", ask(""), null], ["Questions? 555-0142", ask(""), /question mark/],
  ]);
});

test("what to do has to be asked for", () => {
  all([
    ["Daily wt qAM", "Weigh yourself every morning.", null], ["D/c wt 70.1 kg", "Weigh yourself every morning.", /do not say that/], ["log daily wt", "Write down your weight every day.", null],
    ["Walk 10 min TID", "Walk for 10 minutes, 3 times a day.", null], ["Walk 10 min TID", "Walk for 10 minutes, 2 times a day.", /2 times a day/], ["Walk 10 min TID", "Walk for 15 minutes, 3 times a day.", /15 is not in/], ["walk 10 min 2x/d", "Walk for 10 minutes, 2 times a day.", null],
    ["IS 10x/h while awake", "Breathe in deeply 10 times every hour while you are awake.", null], ["IS 5x/h while awake", "Breathe in deeply 10 times every hour while you are awake.", /10 times an hour/],
    ["No baths x 14 days", "No baths or swimming for 14 days.", null], ["No baths x 2 wk", "No baths or swimming for 14 days.", null], ["baths ok", "No baths or swimming for 14 days.", /do not say that/],
    ["EtOH 2 drinks/d", "Do not drink alcohol.", /do not say that/], ["no EtOH", "Do not drink alcohol.", null], ["FR 2 L/d, no more drinks than that", "Do not drink alcohol.", /do not say that/], ["smoker, 1 ppd", "Do not smoke.", /do not say that/], ["No tobacco", "Do not smoke.", null], ["quit smoking", "Do not smoke.", null],
    ["take w/ food", "Take your pills with food.", null], ["finish course", "Take all of your antibiotic, even when you feel better.", null], ["56F DKA resolved", "Take all of your antibiotic, even when you feel better.", /do not say that/], ["keep incision clean + dry", "Keep the wound clean and dry.", null], ["Keep wounds clean/dry. No baths/swim 14 d", "Keep the wound clean and dry.", null], ["Keep wounds clean/dry. No baths/swim 14 d", "No baths or swimming for 14 days.", null], ["no need to keep wound dry", "Keep the wound clean and dry.", /do not say that/], ["elevate legs", "Put your feet up when you sit.", null], ["leg wound", "Put your feet up when you sit.", /do not say that/], ["no driving on opioids", "Do not drive while you take pain pills.", null], ["drives a truck", "Do not drive while you take pain pills.", /do not say that/],
  ]);
});

test("words that are not in the note bear nothing out, and one that stands twice may do so in either place", () => {
  all([
    [heart.text, "Do not drink alcohol.", /not in the note. Copy them/, "no alcohol"], [heart.text, "Do not drink alcohol.", /not in the note/, ""], ["is this right? no EtOH?", "Do not drink alcohol.", /question mark/],
    ["denies CP\n911: CP", "Chest pain: call 911.", null, "CP"], ["no HF hx\nno EtOH", "Do not drink alcohol.", null, "no ... EtOH"],
  ]);
});
