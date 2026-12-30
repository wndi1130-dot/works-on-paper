// What common medicines are usually given for, in the words the sheet can print (PURPOSES in ../sheet/book.js).
// A discharge note rarely says it, so the clerk has to choose, and this is what its choice is held against. It is a
// plain list for a demonstration, not a source for anybody's treatment. A medicine that is not here is shown to the person.

const ROWS = `
furosemide bumetanide torsemide metolazone: extra-water swelling blood-pressure heart
spironolactone: heart blood-pressure extra-water swelling low-potassium
hydrochlorothiazide chlorthalidone: blood-pressure extra-water swelling
metoprolol carvedilol bisoprolol atenolol propranolol nebivolol diltiazem verapamil: heart blood-pressure
lisinopril enalapril ramipril benazepril captopril losartan valsartan irbesartan candesartan olmesartan amlodipine nifedipine hydralazine: blood-pressure heart
isosorbide digoxin amiodarone nitroglycerin: heart
clonidine: blood-pressure
atorvastatin rosuvastatin simvastatin pravastatin ezetimibe: cholesterol heart
aspirin: heart blood-clots pain
clopidogrel ticagrelor prasugrel warfarin apixaban rivaroxaban dabigatran: blood-clots heart
metformin glipizide glimepiride glyburide sitagliptin linagliptin pioglitazone: blood-sugar
empagliflozin dapagliflozin: blood-sugar heart
levothyroxine methimazole: thyroid
omeprazole pantoprazole esomeprazole lansoprazole famotidine: heartburn
ondansetron metoclopramide prochlorperazine: nausea
promethazine: nausea allergies
docusate senna bisacodyl: constipation
acetaminophen tramadol oxycodone hydrocodone morphine hydromorphone codeine: pain
ibuprofen naproxen meloxicam celecoxib diclofenac: pain swelling
gabapentin pregabalin: pain seizures
amoxicillin amoxicillin-clavulanate penicillin cephalexin cefuroxime cefpodoxime cefdinir cefadroxil azithromycin clarithromycin doxycycline ciprofloxacin levofloxacin moxifloxacin nitrofurantoin metronidazole clindamycin linezolid sulfamethoxazole-trimethoprim trimethoprim-sulfamethoxazole: infection
prednisone prednisolone methylprednisolone dexamethasone: breathing swelling allergies
montelukast: breathing allergies
cetirizine loratadine fexofenadine: allergies
diphenhydramine: allergies sleep
trazodone zolpidem melatonin: sleep
levetiracetam lamotrigine phenytoin carbamazepine topiramate: seizures
potassium: low-potassium`;

/** @type {Map<string, string[]>} the first word of a medicine's name, small, and what it is usually for */
export const USUAL = new Map(ROWS.trim().split("\n").flatMap((row) => { const [names, purposes] = row.split(": "); return names.split(" ").map((name) => /** @type {[string, string[]]} */ ([name, purposes.split(" ")])); }));
