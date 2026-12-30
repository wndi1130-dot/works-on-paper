// Two made-up discharge notes, written the way a busy ward writes them, and the lines we wrote for them by hand.
// The hand-written lines are for a visitor who has no model: the page says that a person wrote them. They come in unticked like any other.

/**
 * @typedef {{ from: string, unit: string, id: string, printed: string, until: string }} Head
 * @typedef {{ text: string, from: string }} Proposal a line, and the words of the note it stands on
 * @typedef {{ id: string, label: string, head: Head, text: string, byHand: Proposal[] }} Note
 */

/** @type {Note[]} */
export const NOTES = [
  {
    id: "heart",
    label: "Heart failure",
    head: { from: "Marrow Point General", unit: "Ward 5 West", id: "5W-0108-07", printed: "2027-01-08", until: "2027-04-08" },
    text: `MARROW POINT GENERAL, 5 WEST
D/C NOTE  01/08/2027 14:40

78M adm 1/4, acute on chronic HFrEF, EF 30%. IV diuresis, net neg 4.2 L. D/c wt 70.1 kg. K 4.1, Cr 1.2. Home w/ daughter.

MEDS
furosemide 40 mg tab, 80 mg PO qAM (was 40)
metoprolol 50 mg PO BID, AM + HS
lisinopril 10 mg PO qAM
atorvastatin 40 mg PO qHS
no NSAIDs: ibuprofen, naproxen

DIET  2 g Na, FR 2 L/d
Daily wt qAM. Call if ≥3 lb/24h or ≥5 lb/wk
911: CP, SOB, syncope

F/U  heart clinic Fri 1/15 10:30a, Rm 210
Pt questions 24/7: 5 West 555-0142`,
    byHand: [
      { text: "Furosemide 40 mg, for extra water: take 2 pills in the morning.", from: "furosemide 40 mg tab, 80 mg PO qAM" },
      { text: "Metoprolol 50 mg, for the heart: take 1 pill in the morning and 1 pill at bedtime.", from: "metoprolol 50 mg PO BID, AM + HS" },
      { text: "Lisinopril 10 mg, for blood pressure: take 1 pill in the morning.", from: "lisinopril 10 mg PO qAM" },
      { text: "Atorvastatin 40 mg, for cholesterol: take 1 pill at bedtime.", from: "atorvastatin 40 mg PO qHS" },
      { text: "Do not take ibuprofen or naproxen.", from: "no NSAIDs: ibuprofen, naproxen" },
      { text: "Weigh yourself every morning.", from: "Daily wt qAM" },
      { text: "Sodium: no more than 2,000 mg a day.", from: "2 g Na" },
      { text: "Drinks: no more than 2 liters a day.", from: "FR 2 L/d" },
      { text: "Weight up 3 lb or more in 1 day: call Ward 5 West.", from: "Call if ≥3 lb/24h" },
      { text: "Weight up 5 lb or more in 1 week: call Ward 5 West.", from: "≥5 lb/wk" },
      { text: "Chest pain, trouble breathing or fainting: call 911.", from: "911: CP, SOB, syncope" },
      { text: "Heart clinic: Friday, January 15, 2027, 10:30 am, Room 210.", from: "heart clinic Fri 1/15 10:30a, Rm 210" },
      { text: "Questions, day or night: Ward 5 West, 555-0142.", from: "Pt questions 24/7: 5 West 555-0142" },
    ],
  },
  {
    // Written with holes in it: no number to call, no date for the visit, and a dose nobody can read for sure.
    id: "lungs",
    label: "One with gaps",
    head: { from: "Marrow Point General", unit: "Ward 3 East", id: "3E-0111-02", printed: "2027-01-11", until: "2027-04-11" },
    text: `MARROW POINT GENERAL, 3 EAST
D/C NOTE  01/11/2027 11:15

61M adm 1/8, CAP RLL, T2DM. On RA since 1/10, SpO2 95%. Afebrile 36h. Lives alone.

MEDS
amoxicillin-clavulanate 875 mg PO BID AM + PM, w/ food, finish course
metformin 500 (1000?) mg PO BID
APAP prn, max 3 g/d

IS 10x/h while awake. Walk 10 min TID
No tobacco
Call if T 101 F or SpO2 90% or less
911: SOB, blue lips, new confusion

F/U  CXR in 4-6 wk, PCP to arrange`,
    byHand: [
      { text: "Amoxicillin-clavulanate 875 mg, for an infection: take 1 pill in the morning and 1 pill in the evening.", from: "amoxicillin-clavulanate 875 mg PO BID AM + PM" },
      { text: "Take your pills with food.", from: "w/ food" },
      { text: "Take all of your antibiotic, even when you feel better.", from: "finish course" },
      { text: "Acetaminophen (Tylenol): no more than 3 g a day.", from: "APAP prn, max 3 g/d" },
      { text: "Breathe in deeply 10 times every hour while you are awake.", from: "IS 10x/h while awake" },
      { text: "Walk for 10 minutes, 3 times a day.", from: "Walk 10 min TID" },
      { text: "Do not smoke.", from: "No tobacco" },
      { text: "Fever 101 F or higher: call Ward 3 East.", from: "Call if T 101 F" },
      { text: "Oxygen level 90% or lower: call Ward 3 East.", from: "SpO2 90% or less" },
      { text: "Trouble breathing, blue lips or new confusion: call 911.", from: "911: SOB, blue lips, new confusion" },
    ],
  },
];
