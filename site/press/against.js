// What speaks against a line. Pure.
//
// A model writes down what usually stands in such a note: another ward's number, one more warning sign, half of a
// dose. So nothing it says is taken on trust. Every part of a line is looked for in the note, in the whole sentence
// and not only in the words the clerk picked, and a part that code cannot find there is a reason to say no.
// The reasons go to the clerk, whose line then does not come on the table, and to a person, who may keep the line.
import { PURPOSES } from "../sheet/book.js";
import { BRANDS, MORE_INSIDE } from "../sheet/medicines.js";
import { USUAL } from "./usual.js";
import { amountsIn, blank, clocksIn, daysIn, headingOver, NO_NAME, partsOf, round, rowAt, sentenceAt, SIGNS, standing, weekdaysIn, whenTaken } from "./words.js";

/** @typedef {import("./words.js").Place} Place */
/** @typedef {{ note: string, head: import("./notes.js").Head }} Paper */
/** @typedef {{ sentence: string, quoted: string, over: string, row: string, note: string, head: import("./notes.js").Head }} Around quoted: the sentence with nothing in it but the parts the clerk quoted from, each in its place. over: the heading above the row. row: the whole row with that heading */

const UNSURE = "The note has a question mark there, so whoever wrote it was not sure. Leave this line out. The page asks the person about it.";
const LEAVE = "Leave this line out.";
/** Ward 5 West, 5 West Ward and 5 West are one place. */
export const bare = (/** @type {string} */ who) => who.toLowerCase().replace(/^ward\s+|\s+ward$/g, "").trim();
const digits = (/** @type {string} */ s) => s.replace(/\D/g, "");
const escape = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const either = (/** @type {string[]} */ words, by = "or") => (words.length > 1 ? `${words.slice(0, -1).join(", ")} ${by} ${words.at(-1)}` : words[0]);
const has = (/** @type {string} */ text, /** @type {string} */ words) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(words)}(?![\\p{L}\\p{N}])`, "iu").test(text);

/**
 * @param {any} line the parsed line @param {string} from the words of the note it is said to stand on @param {Paper} paper
 * @returns {{ why: string | null, places: Place[] }} why: null when the note bears the line out. places: what of the note it stands on
 */
export function against(line, from, paper) {
  /** @type {{ why: string | null, places: Place[] }} */
  let first = { why: "These words are not in the note. Copy them letter for letter.", places: [] };
  for (const [i, places] of standing(paper.note, from).entries()) {
    const found = standsOn(line, places, paper);
    if (!found.why) return found;
    if (!i) first = found;
  }
  return first;
}

/** @param {any} line @param {Place[]} places @param {Paper} paper @returns {{ why: string | null, places: Place[] }} */
export function standsOn(line, places, { note, head }) {
  if (line.type === "med") return medicine(line, places, note);
  const once = (/** @type {typeof rowAt} */ how) => [...new Map(places.map((place) => how(note, place)).map((one) => [one.from, one])).values()], text = (/** @type {Place[]} */ all) => all.map(({ from, to }) => note.slice(from, to)).join(" . ");
  const sentences = once(sentenceAt), sentence = text(sentences), over = [...new Set(places.map((place) => headingOver(note, place)))].join(" "), row = `${over} ${text(once(rowAt))}`;
  const quoted = sentences.map(({ from, to }) => partsOf(note.slice(from, to)).filter((part) => places.some((place) => place.from < from + part.to && place.to > from + part.from)).reduce((all, part) => all.slice(0, part.from) + part.text + all.slice(part.to), blank(note.slice(from, to)))).join("   ");
  const check = /** @type {Record<string, (line: any, around: Around) => string | null>} */ ({ stop, cap, limit, urgent, visit, call, do: todo })[line.type];
  return { why: sentence.includes("?") ? UNSURE : check?.(line, { sentence, quoted, over, row, note, head }) ?? null, places };
}

// ---- medicines ----

const SHORT = /** @type {Record<string, string[]>} */ ({ acetaminophen: ["apap"], aspirin: ["asa"], hydrochlorothiazide: ["hctz"], "amoxicillin-clavulanate": ["augmentin"] });
/** A medicine by any name a note has for it: its own, the ones on the boxes, and a few short ones. @param {string} name */
function named(name) {
  const first = name.toLowerCase().split(" ")[0];
  const all = [first, ...(SHORT[first] ?? []), ...[...BRANDS].filter(([brand, inside]) => inside.length === 1 && inside[0] === first && !MORE_INSIDE.has(brand)).map(([brand]) => brand)];
  return new RegExp(`(?<![\\p{L}\\p{N}-])(?:${all.map((one) => escape(one).replace(/-/g, "[-/ ]")).join("|")})(?![\\p{L}\\p{N}]|[-/]\\p{L}{4})`, "giu");
}
/** The next medicine in a row: a name with a strength. */
const NEXT = new RegExp(`(?<![\\p{L}\\p{N}-])(?:(?!(?:${NO_NAME})\\b)\\p{L}[\\p{L}-]{2,}\\s+)?(?!(?:${NO_NAME})\\b)\\p{L}[\\p{L}-]{2,}(?:\\s+sodium)?(?:\\s*\\([^)]*\\))?\\s+\\d[\\d.,/-]*\\s*(?:mg|mcg|g|units?|mEq)\\b`, "iu");
const STRENGTH = /(\d[\d,]*(?:\.\d+)?)(?:(\s?[-–/]\s?|\s+(?:to|or)\s+)(\d[\d,]*(?:\.\d+)?))?\s?(mcg|µg|mg|g|units?|mEq)\b(\s*(?:ER|XR|XL|SR|DR|EC|IR)?\s*(?:tab|cap|pill)\w*)?/gi;
const COUNT = /(?<![\d.,/])(\d+(?:\.\d+)?|½|\d\/\d|one|two|three|four|half)(?:(?:\s?[-–]\s?|\s+(?:to|or)\s+)(\w+))?(?:\s+an?)?\s*(?:tabs?|caps?|pills?|tablets?|capsules?)\b|(?:tab|cap|pill)\w*\s?x\s?(\d)\b(?!\s?(?:d|days?|wks?|weeks?|h)\b)/gi;
const WORDS = /** @type {Record<string, number>} */ ({ one: 1, two: 2, three: 3, four: 4 });
const MOST = /\b(?:max(?:imum)?|no more than|(?:do )?not (?:to )?exceed|NTE|up to)\.?:?\s*(?:of\s+)?(\d[\d,]*(?:\.\d+)?|one|two|three|four)\s?(mcg|µg|mg|g|tabs?|caps?|pills?|tablets?|capsules?|doses?)?\b[^,;.]*/i;
/** What it was before. */
const HISTORY = /\((?:was|were|from|prev\w*|former\w*|old|home dose|(?:up|down|\w+creased|changed) from)\b[^)]*\)|\b(?:was|previously|formerly|(?:(?:up|down|\w+creased|changed) )?from)\s+\d[\d.,]*\s*(?:mg|mcg|g|units?)?\b/gi;
const NO_PILL = /\b(?:SC|SQ|subq|subcut\w*|inj\w*|IV|IM|INH|inhal\w*|puffs?|neb\w*|patch\w*|drops?|gtts?|cream|ointment|units?|susp\w*|syrup|solution|elixir|liquid|m[lL]|suppos\w*|spray|topical)\b|insulin/i;
const HELD = /\b(?:hold|held|stop(?:ped)?|discontinued?)\b|\bd\/c\b(?!\s*(?:meds?|medications?|home|note|w(?:eigh)?t|date|dx|summary|instructions?|to|on)\b)/i, KEEP_OFF = /\b(?:no|not|avoid|never|don'?t|allerg\w*|intoleran\w*|contraindicat\w*)\b/i;

/** Strengths in mg, to be compared. Milliequivalents are not a weight: they are kept below zero, so that 20 mEq is never the same as any mg. */
const inMg = (/** @type {string} */ figure, /** @type {string} */ unit) => round(Number(figure.replace(/,/g, "")) * ({ g: 1000, mg: 1, mcg: 0.001, "µg": 0.001, meq: -1 }[unit.toLowerCase()] ?? NaN));
const sayMg = (/** @type {number} */ mg) => (mg < 0 ? `${-mg} mEq` : mg < 1 ? `${round(mg * 1000)} mcg` : `${mg} mg`);
/** @param {string} slot */
const at = (slot) => (slot === "bedtime" || slot === "noon" ? `at ${slot}` : `in the ${slot}`);

const MEDICINES = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...USUAL.keys(), ...BRANDS.keys()].map(escape).join("|")})(?![\\p{L}\\p{N}])`, "giu");
/** Where the next medicine begins in what follows a name, or -1. The words right behind the name are its own, "metoprolol tartrate 25 mg", unless we know one of them as a medicine. @param {string} text */
function nextIn(text) {
  const hit = NEXT.exec(text);
  if (!hit || text.slice(0, hit.index).trim() || hit[0].replace(/\(.*/, "").search(MEDICINES) >= 0) return hit ? hit.index : -1;
  const on = hit.index + hit[0].length, more = NEXT.exec(text.slice(on));
  return more ? on + more.index : -1;
}

/** Does a sentence that comes later go on about the medicine? It says how much at most or how many, that it was stopped, or that nobody is sure. @param {string} text */
const goesOn = (text) => (MOST.test(text) && !["sodium", "drinks", "lifting"].some((what) => CAPS[what].test(text))) || (HELD.test(text) && !/smok|tobacco|alcohol|drink|driv|lift|exerci/i.test(text))
  || text.search(COUNT) >= 0 || /^\W*(?:re-?)?(?:start|stop|hold|continue|resume|change|increase|decrease|ok|okay|sure|correct|right|dose|still)?\b[^.]{0,24}\?/i.test(text);

/**
 * Every stretch of the note about one medicine: from its name to the next one, over as many sentences of the row as it takes to say when.
 * later: what else the row says about it after that. @param {string} name @param {string} note @returns {(Place & { before: string, later: string })[]}
 */
function stretches(name, note) {
  return [...note.matchAll(named(name))].map((m) => {
    const from = m.index, after = from + m[0].length, first = sentenceAt(note, { from, to: after });
    let { to } = first;
    const says = () => { const { named: slots, often, hours } = whenTaken(note.slice(from, to)); return slots.length + hours.length > 0 || often !== null; };
    const end = rowAt(note, { from, to: after }).to;
    while (to < end && !says()) to = sentenceAt(note, { from: to + 1, to: to + 2 }).to;
    const next = nextIn(note.slice(after, to)), later = [];
    for (let here = to; next < 0 && here < end;) {
      const one = sentenceAt(note, { from: here + 1, to: here + 2 }), text = note.slice(one.from, one.to);
      if (NEXT.test(text) || text.replace(named(name), blank).search(MEDICINES) >= 0) break;
      if (goesOn(text)) later.push(text);
      here = Math.max(one.to, here + 1);
    }
    return { from, to: next < 0 ? to : after + next, before: note.slice(first.from, from), later: later.join(" . ") };
  });
}

/** @param {any} line @param {Place[]} places @param {string} note */
function medicine(line, places, note) {
  const all = stretches(line.name, note), mine = all.filter((one) => places.some((place) => place.from < one.to && place.to > one.from));
  if (!mine.length) return { why: all.length ? `These words of the note are not about ${line.name}.` : `The note does not name ${line.name}.`, places };
  let why = null;
  for (const { from, to, before, later } of mine) {
    const text = note.slice(from, to), no = taken(line, text, before, later);
    why ??= no;
    if (no) continue;
    // The line stands on all that says how to take it, also where the clerk quoted less.
    const more = partsOf(text).filter((part) => amountsIn(part.text).length || Object.values(whenTaken(part.text)).some((v) => (Array.isArray(v) ? v.length : v))).map((part) => ({ from: from + part.from, to: from + part.to }));
    return { why: null, places: [...places, ...more] };
  }
  return { why, places };
}

/** How many pills a count says: "two" is 2, "half a tab" is none that is whole. @param {RegExpMatchArray} count */
const pillsIn = ([, one, , other]) => Number(WORDS[(one ?? other).toLowerCase()] ?? one ?? other);

/**
 * How many at each time, where the note says it for each: "2 tabs in the morning, 1 tab in the evening". Null when it is not said in that way.
 * @param {string} text @param {RegExpMatchArray[]} counts @returns {Record<string, number> | null}
 */
function split(text, counts) {
  if (whenTaken(text.slice(0, counts[0].index)).named.length) return null; // the times come first, so it is not clear which count is whose
  const out = /** @type {Record<string, number>} */ ({});
  for (const [i, count] of counts.entries()) {
    const slots = whenTaken(text.slice(count.index, counts[i + 1]?.index)).named;
    if (!slots.length || slots.some((slot) => slot in out)) return null;
    for (const slot of slots) out[slot] = pillsIn(count);
  }
  return out;
}

/** @param {any} line @param {string} text what the note says about it @param {string} before the sentence up to its name @param {string} later @returns {string | null} */
function taken(line, text, before, later) {
  const { name, need, doses } = line, now = text.replace(HISTORY, blank), whole = `${now} . ${later.replace(HISTORY, blank)}`, when = whenTaken(now), first = name.toLowerCase().split(" ")[0];
  if (text.includes("?") || later.includes("?") || /\?[^,;\n]*$/.test(before)) return UNSURE;
  if (HELD.test(whole) || HELD.test(before) || KEEP_OFF.test(before)) return `The note does not say to take ${name}.`;
  if (NO_PILL.test(`${line.text} ${now}`)) return `This is not taken as a pill, and the sheet has no sentence for it. ${LEAVE}`;
  if (when.odd) return `The sheet has no sentence for this way of taking it. ${LEAVE}`;
  const lost = name.split(" ").slice(1).find((/** @type {string} */ word) => !has(text, word));
  if (lost) return `The note does not say ${lost} there.`;

  // How much. "40 mg tab, 80 mg PO": the first is one pill, the second is what to take. "2 tabs" counts them.
  const most = MOST.exec(whole), rest = whole.replace(MOST, blank), mixed = /[-/]/.test(name);
  const every = [...rest.matchAll(STRENGTH)].map(([, figure, by, second, unit, pill]) => ({ mg: inMg(figure, unit), range: Boolean(second) && (/\w/.test(by) || !mixed), pill: Boolean(pill) }));
  const [, figure, unit] = /^([\d.,]+) (\S+)$/.exec(line.strength) ?? [], strength = inMg(figure, unit), found = every.filter((one) => one.mg < 0 === strength < 0); // "20 mEq (1500 mg)" says one thing twice
  const plain = rest.replace(STRENGTH, (all) => blank(all.replace(/\D+$/, "")) + all.slice(all.replace(/\D+$/, "").length)), counts = [...plain.matchAll(COUNT)];
  if (!every.length) return `The note gives no dose of ${name}. ${LEAVE}`;
  if (every.some((one) => one.range) || counts.some((count) => count[2])) return `The note gives a choice of doses. ${LEAVE}`;
  if (!found.some((one) => one.mg === strength)) return `The note has no ${line.strength} of ${name}. It says ${either([...new Set(every.map((one) => sayMg(one.mg)))], "and")}.`;
  if (counts.some((count) => !(Number.isInteger(pillsIn(count)) && pillsIn(count) > 0))) return `The sheet has whole pills only. ${LEAVE}`;
  const pill = [...new Set(found.filter((one) => one.pill).map((one) => one.mg))], take = [...new Set(found.filter((one) => !one.pill).map((one) => one.mg))];
  if (new Set(counts.map(pillsIn)).size > 1) {
    const each = need || pill.length + take.length !== 1 ? null : split(plain, counts);
    if (!each) return `The note has more than one dose of ${name} there. ${LEAVE}`;
    const off = Object.keys({ ...each, ...doses }).find((slot) => round((doses[slot] ?? 0) * strength) !== round((each[slot] ?? 0) * (pill[0] ?? take[0])));
    if (off) return `The note says ${Object.entries(each).map(([slot, n]) => `${n} ${at(slot)}`).join(" and ")}.`;
  }
  const number = counts.length ? pillsIn(counts[0]) : null;
  if (number !== null && !pill.length && take.length === 2 && round(take[0] * number) === take[1]) pill.push(/** @type {number} */ (take.shift())); // "40 mg, two tabs (80 mg)"
  if (pill.length > 1 || take.length > 1) return `The note has more than one dose of ${name} there. ${LEAVE}`;
  const each = number === null ? take[0] ?? pill[0] : round(number * (pill[0] ?? take[0]));
  if (number !== null && pill.length && take.length && each !== take[0]) return `The pills and the dose in the note do not agree. ${LEAVE}`;
  const wrong = new Set(counts.map(pillsIn)).size > 1 ? undefined : [...Object.values(doses), need?.pills].filter(Boolean).map((n) => round(n * strength)).find((mg) => mg !== each);
  if (wrong !== undefined) return `This comes to ${sayMg(wrong)} at a time. The note says ${sayMg(each)}.`;

  // When.
  if (need) {
    if (!when.prn) return `The note does not say to take ${name} only when it is needed.`;
    if (!when.hours.includes(need.hours)) return when.hours.length ? `The note says ${either(when.hours.map(String), "to")} hours apart.` : `The note does not say how many hours apart. ${LEAVE}`;
    const [, n, of] = most ?? [], top = n && Number(WORDS[n.toLowerCase()] ?? n.replace(/,/g, ""));
    const pills = !top ? need.pills * Math.floor(24 / need.hours) : /^(?:m|mc|µ)?g$/i.test(of ?? "") ? Math.floor(round(inMg(String(top), of) / strength)) : /^dose/i.test(of ?? "") ? top * need.pills : top; // "max 8/d" counts the pills
    if (need.max !== pills) return `By the note it is no more than ${pills} pill${pills === 1 ? "" : "s"} a day.`;
  } else {
    if (when.prn) return `The note says to take ${name} only when it is needed.`;
    const times = Object.keys(doses);
    if (when.named.length) {
      if (when.often && when.often !== when.named.length) return `The note says ${when.often} times a day and names ${when.named.length}. ${LEAVE}`;
      if (when.named.join() !== times.join()) return `The note says ${when.named.map(at).join(" and ")}.`;
    } else if (!when.often) return `The note does not say when to take ${name}. ${LEAVE}`;
    else if (when.often !== times.length) return `The note says ${when.often === 1 ? "once" : `${when.often} times`} a day, and this line has ${times.length}.`;
    else if (times.length > 1 && (times[0] !== "morning" || (times.length === 2 && times[1] === "noon"))) return `${when.often} times a day is spread over the day: ${times.length === 2 ? "in the morning and at bedtime" : "in the morning, at noon and in the evening"}.`;
  }

  // What for. No note says it, so it is held against what the medicine is usually given for.
  const usual = USUAL.get(first), says = PURPOSES[line.purpose]?.en ?? "";
  return usual && !usual.includes(line.purpose) && !new RegExp(`\\bfor (?:the |your |an? )?${escape(says.replace(/^(?:the|an?) /, ""))}`, "i").test(text) ? `${name} is usually for ${either(usual.map((id) => PURPOSES[id].en))}.` : null;
}

/** What a person should look at although nothing speaks against the line: what the clerk had to choose. @param {any} line @param {string} from @param {Paper} paper @returns {string | null} */
export function chosen(line, from, { note }) {
  if (line.type !== "med") return null;
  const places = standing(note, from)[0] ?? [], mine = stretches(line.name, note).find((one) => places.some((place) => place.from < one.to && place.to > one.from));
  const { named: slots, often } = whenTaken(mine ? note.slice(mine.from, mine.to).replace(HISTORY, blank) : "");
  const say = [];
  if (!line.need && often && !slots.length) say.push(`The note says ${often === 1 ? "once" : `${often} times`} a day. It does not say at what time.`);
  if (!USUAL.has(line.name.toLowerCase().split(" ")[0])) say.push("Check what it is for. The note does not say, and code does not know this medicine.");
  return say.join(" ") || null;
}

/** @param {any} line @param {Around} around */
function stop(line, { sentence, note }) {
  if (/\b(?:do not|don'?t|never|not)\s+(?:stop|skip|miss|hold|change|run out)|\bno (?:changes?|missed|new)\b/i.test(sentence) || !(KEEP_OFF.test(sentence) || HELD.test(sentence))) return `These words of the note do not say to keep away from it. ${LEAVE}`;
  if (/\b(?:until|till|unless|except|but|other than|for now|ok|okay|may|can|hold|held|while)\b|\bx\s?\d|\bfor \d/i.test(sentence)) return `The note says so with an exception or for a time, and the sheet cannot say that. ${LEAVE}`;
  for (const { name, brands } of line.items) {
    const re = named(name);
    if (!re.test(sentence) && !(/\bNSAIDs?\b/i.test(sentence) && /^(?:ibuprofen|naproxen)$/i.test(name))) return `These words of the note do not name ${name}.`;
    // A name on a box that we know has to be this medicine's. One that we do not know has to stand there in the note.
    const box = brands.find((/** @type {string} */ brand) => { const inside = BRANDS.get(brand.toLowerCase()); return inside ? inside.join() !== name.toLowerCase().split(" ")[0] : !has(sentence, brand); });
    if (box) return `${box} is not a name of ${name}.`;
    if (stretches(name, note).some(({ from, to, before }) => { const text = note.slice(from, to), { named: slots, often, hours } = whenTaken(text); return amountsIn(text).length && (slots.length || often || hours.length) && !HELD.test(before + text) && !KEEP_OFF.test(before); })) return `The note also says how to take ${name}. ${LEAVE}`;
  }
  return null;
}

// ---- limits ----

/** How a note names what a line is about. A T, an F or a P stands by itself: the t of "can't" is no temperature, the f of "f/u" no degree. @type {Record<string, RegExp>} */
const ABOUT = {
  weight: /\bwt\b|weigh|\blbs?\b|\bpounds?\b|\bkgs?\b|#/i, fever: /(?<![\p{L}\p{N}'’/])T(?:emp\w*|max)?(?![\p{L}\p{N}'’/])|fever|febrile|°|(?<![\p{L}'’/])F(?![\p{L}'’/])/iu, "blood-sugar": /\b(?:BGs?|BS|FSBS|FSBG|CBG)\b|glucose|sugar/i, "blood-pressure": /\bS?BP\b|systolic|blood pressure/i,
  pulse: /\bHR\b|(?<![\p{L}\p{N}'’/])P(?![\p{L}\p{N}'’/])|pulse|heart rate/iu, oxygen: /\bSp?O2\b|\bsats?\b|oxygen/i, "no-urine": /urin|\bvoid|\bUOP\b|\bpee/i, "no-stool": /\bBMs?\b|bowel|stool|\bpoop/i, vomiting: /vomit|emesis|\bN\/V\b|throw\w* up/i,
};
const CAPS = /** @type {Record<string, RegExp>} */ ({ sodium: /\bNa\b|sodium|\bsalt\b/i, drinks: /\bFR\b|fluids?|drink|liquid|\bwater\b/i, acetaminophen: named("acetaminophen"), lifting: /\blift|\bcarry/i });
const LOSS = /\b(?:loss|lose\w*|losing|lost|down|drop\w*|decreas\w*)\b|↓/i, GAIN = /\b(?:gain\w*|up|increas\w*)\b|↑/i;
const BELOW = /[<≤]|\b(?:below|under|less than|lower than|drops?|falls?)\b/i, ABOVE = /[>≥]|\b(?:above|over|more than|greater than|higher than|exceed\w*|at least)\b/i;
const OR_LESS = /\bor\s+(?:less|lower|below|under|fewer)\b/i, OR_MORE = /\bor\s+(?:more|higher|above|greater|over)\b|\+/i;
const END = /[,;]|\.(?=\s)|\bor\b(?!\s+(?:less|lower|more|higher|above|below|greater|under|over|fewer)\b)|\band\b|(?<![A-WYZa-wyz\d.])\d/i;
const SPAN = /^\s*(?:lbs?|pounds?|#|kgs?|kilos?)?\s*(?:or more|or greater|\+)?\s*(?:\/|\bper\b|\bin\b|\bwithin\b|\bover\b|\bx\b)?\s*(\d+|one|two|an?)?[\s-]?(h|hrs?|hours?|d|days?|wks?|weeks?|overnight)\b/i;
const HOURS = /** @type {Record<string, number>} */ ({ h: 1, d: 24, w: 168, o: 24 });

/** The numbers of a sentence that can be a limit, each with what stands around it. What one of them does not say, it has from the one before: "wt up 3 lb/24h or 5 lb/wk". @param {string} text */
function marksIn(text) {
  /** @type {{ from: number, raw: number, n: number, kind: string | null, unit: string, about: string | undefined, low: boolean, high: boolean, down: boolean, up: boolean, before: string, hours: number | null }[]} */
  const out = [];
  let from = 0;
  for (const one of amountsIn(text)) {
    if (one.from < from) continue; // the 24 of "3 lb/24h"
    const before = text.slice(from, one.from), rest = text.slice(one.to), end = rest.search(END), after = end < 0 ? rest : rest.slice(0, end), long = one.kind === "time" ? null : SPAN.exec(rest), last = out.at(-1);
    const nearest = Object.entries(ABOUT).map(([id, re]) => ({ id, at: [...before.matchAll(new RegExp(re.source, `g${re.flags}`))].at(-1)?.index ?? -1 })).sort((a, b) => b.at - a.at)[0];
    const about = nearest.at >= 0 ? nearest.id : Object.keys(ABOUT).find((id) => ABOUT[id].test(after)) ?? last?.about;
    let low = BELOW.test(before) || OR_LESS.test(after), high = ABOVE.test(before) || OR_MORE.test(after), down = LOSS.test(before) || LOSS.test(after), up = GAIN.test(before) || GAIN.test(after);
    if (last && about === last.about && !low && !high && !down && !up) ({ low, high, down, up } = last);
    const [, n, unit] = long ?? [];
    out.push({ from: one.from, raw: one.raw, n: one.n, kind: one.kind, unit: /^\s?°?\s?([FC])\b/i.exec(rest)?.[1].toUpperCase() ?? "", about, low, high, down, up, before, hours: unit ? (WORDS[(n ?? "").toLowerCase()] ?? (Number(n) || 1)) * HOURS[unit[0].toLowerCase()] : null });
    from = one.to + (long ? long[0].length : 0);
  }
  return out;
}

const ROOM = /\b(?:EDs?|ER)\b|\b(?:[Ee]mergency|EMERGENCY)\b/, EMERGENCY = new RegExp(`\\b911\\b|${ROOM.source}`);
const CALLED = /\b(?:call|notify|contact|page|phone)\s+(?:the\s+|your\s+|our\s+)?(?!if\b|for\b|when\b|with\b|us\b|at\b|w\/)([a-z0-9][a-z0-9 ]{1,30}?)\s*(?::|\b(?:if|for|when|with|at)\b|w\/)/i;
const ANYONE = /^(?:ward|unit|floor|office|clinic|hospital|doctor|provider|nurse|team|md|rn|np|pa|us|in|back|immediately|right away)$/i;

/** Who a line says to call. @param {string} who @param {Around} around */
function called(who, { sentence, over, row, note, head }) {
  if (who === "911") return null;
  if (bare(who) !== bare(head.unit) && !has(note, bare(who))) return `The note does not name ${who}. This sheet is from ${head.unit}.`;
  if (EMERGENCY.test(sentence) || (EMERGENCY.test(over) && !CALLED.test(sentence))) return "For this the note does not say to call the ward. It says 911 or the emergency room.";
  const other = CALLED.exec(row)?.[1].trim();
  return other && !ANYONE.test(other) && !bare(who).includes(bare(other)) && !bare(other).includes(bare(who)) ? `The note says to call ${other} here.` : null;
}

/** Do these words name what the line sets a most for? "APAP prn" beside "max 3 g/d" does. @param {any} line @param {string} text */
export const isAbout = (line, text) => line.type === "cap" && new RegExp(CAPS[line.what].source, CAPS[line.what].flags.replace("g", "")).test(text);

/** @param {any} line @param {Around} around */
function cap(line, { sentence, quoted }) {
  const [want] = amountsIn(line.text);
  if (!isAbout(line, sentence)) return `These words of the note are not about ${line.what}.`;
  if (/\b(?:at least|min(?:imum)?|push|encourage|increase|plenty)\b|≥/i.test(sentence) || amountsIn(sentence).some((one) => one.kind === want.kind && one.n === want.n && asksForMore(sentence.slice(0, one.from), sentence.slice(one.to)))) return `The note asks for more here, and this line says no more than. ${LEAVE}`;
  if (line.what === "acetaminophen" && !(/\b(?:max\w*|no more than|exceed|NTE|limit|up to)\b|[<≤]/i.test(sentence) && /\/\s?d\b|\bday\b|daily|24\s?h/i.test(sentence))) return `The note does not say how much is the most in a day. ${LEAVE}`;
  return amountsIn(quoted).some((one) => one.kind === want.kind && one.n === want.n) ? null : notThere(line.amount);
}
/** "Drink more than 2 L a day" asks for more; "no more than 2 L" and "no lifting > 10 lb" do not. @param {string} before @param {string} after what stands around the number */
function asksForMore(before, after) {
  const clause = before.split(/[.;,]/).at(-1) ?? "";
  return (/(?:[>≥]|\b(?:more than|greater than|over|above|exceed\w*))\s*$/i.test(clause) || /^\s*[a-z]*\s*(?:\+|or (?:more|greater|above)\b)/i.test(after)) && !/\b(?:no|not|never|don'?t|avoid|without|limit\w*|max\w*|restrict\w*|FR)\b/i.test(clause);
}
const notThere = (/** @type {number} */ n) => `${n} is not in these words of the note.`;

/** @param {any} line @param {Around} around */
function limit(line, around) {
  const { what, dir, amount, unit, span, then } = line, { sentence, quoted, row } = around;
  const who = called(then?.who ?? "911", around);
  if (who) return who;
  if (!/\b(?:call|notify|contact|report|page|phone|tell|return|if)\b/i.test(row)) return `The note does not say to call for this. ${LEAVE}`;
  const marks = marksIn(sentence).filter((mark) => mark.about === what && quoted[mark.from] !== " ");
  if (!marks.length) return `These words of the note give no limit for ${what.replace(/-/g, " ")}.`;
  const time = unit === "hours" || unit === "days", same = marks.filter((mark) => (time ? mark.kind === "time" && mark.n === amount * (unit === "days" ? 24 : 1) : mark.raw === amount && (unit === "lb" || unit === "kg" ? mark.kind === unit : !mark.unit || mark.unit === unit)));
  if (!same.length) return notThere(amount);
  const says = (/** @type {typeof same[number]} */ mark) => {
    if (what.startsWith("no-") && !/\b(?:no|not|none|without|unable|can'?t|cannot|hasn'?t)\b/i.test(mark.before)) return `These words of the note do not say that. ${LEAVE}`;
    if (dir === "up" && (mark.down || mark.low || !(mark.up || mark.high))) return `These words of the note do not say that it goes up. ${LEAVE}`;
    if (dir === "down" && !mark.down) return `These words of the note do not say that it goes down. ${LEAVE}`;
    if (dir === "at-least" && (mark.low || !(mark.high || time || what === "fever"))) return `These words of the note do not say that it is too high. ${LEAVE}`;
    if (dir === "at-most" && (mark.high || !(mark.low || what === "oxygen"))) return `These words of the note do not say that it is too low. ${LEAVE}`;
    if (!span) return null;
    if (mark.hours === null) return `The note does not say in how many days. ${LEAVE}`;
    return mark.hours === span.n * (span.unit === "week" ? 168 : 24) ? null : `The note says ${mark.raw} ${unit} in ${mark.hours % 168 ? `${mark.hours / 24} day` : `${mark.hours / 168} week`}${mark.hours === 24 || mark.hours === 168 ? "" : "s"}.`;
  };
  const no = same.map(says);
  return no.includes(null) ? null : no[0];
}

/** @param {any} line @param {Around} around */
function urgent(line, { sentence, row }) {
  if (line.then.do === "call" ? !/\b911\b/.test(row) : !ROOM.test(row)) return `The note does not say so. ${line.then.do === "call" ? "It does not name 911 here." : ""} ${LEAVE}`.replace(/ {2,}/g, " ");
  const invented = line.signs.filter((/** @type {string} */ sign) => !SIGNS[sign]?.test(sentence));
  return invented.length ? `These words of the note do not name ${either(invented.map((/** @type {string} */ sign) => sign.replace(/-/g, " ")))}.` : null;
}

// ---- where to go, whom to ask, what to do ----

/** @type {Record<string, RegExp>} */
const VISITS = {
  "Heart clinic": /heart|cardi|\bC?HF\b/i, "Kidney clinic": /kidney|renal|nephro/i, "Lung clinic": /lung|pulm/i, "Diabetes clinic": /diabet|endocrin|\bDM\b/i, "Eye clinic": /\beyes?\b|ophth|retina|optom/i, "Surgery clinic": /surg/i,
  "Family doctor": /\bPCP\b|primary|family|\bGP\b/i, "Follow-up visit": /\bf\/?u\b|follow|return|visit|\bappt\b|appointment|clinic/i, "Blood test": /blood|\blabs?\b|\bBMP\b|\bCBC\b|\bINR\b/i, "X-ray": /x-?ray|\bC?XR\b|\bfilms?\b/i,
  "Wound check": /wound|incision|sutures?|staples?/i, "Physical therapy": /\bPT\b|physical|therap/i,
};
const GENERAL = /^(?:clinic|visit|doctor|office|center|appointment|check|room|floor|suite|building|unit|level|with|and|the)$/i;

/** @param {any} line @param {Around} around */
function visit({ what, at: when, place }, { sentence, head }) {
  const [day, clock] = when.split("T"), days = daysIn(sentence, head.printed), names = weekdaysIn(sentence);
  const lost = (/** @type {string} */ words) => words.split(/[^\p{L}\p{N}]+/u).find((word) => word && !GENERAL.test(word) && (/\d/.test(word) ? !has(sentence, word) : word.length > 2 && !new RegExp(`(?<!\\p{L})${escape(word)}`, "iu").test(sentence)));
  if (VISITS[what] ? !VISITS[what].test(sentence) : lost(what)) return `These words of the note do not name ${what}.`;
  if (!days.some((one) => one.day === day)) return days.length ? "The note gives another day." : `The note gives no day for it. ${LEAVE}`;
  if (names.length && !names.includes(new Date(`${day}T00:00:00Z`).getUTCDay())) return `The weekday and the date in the note do not agree. ${LEAVE}`;
  const clocks = clocksIn(days.reduce((text, { from, to }) => text.slice(0, from) + blank(text.slice(from, to)) + text.slice(to), sentence));
  if (!clocks.some((one) => one.at.includes(clock))) return clocks.length ? "The note gives another time." : `The note gives no time for it. ${LEAVE}`;
  const missing = lost(place);
  return missing ? `These words of the note do not say ${missing}.` : null;
}

const ALWAYS = /\b24\s?\/\s?7\b|\b24\s?h(?:rs?|ours?)?\b|\bday (?:and|or) night\b|\bany ?time\b|around the clock/i, SOME_HOURS = /\bM(?:on)?\s?[-–]\s?F(?:ri)?\b|\bweek ?days?\b|\b\d{1,2}\s?(?:am?)?\s?[-–]\s?\d{1,2}\s?(?:pm?)?\b(?![-\d])|\b(?:office|business) hours\b|\bdaytime\b|\bnights?\b|\bweekends?\b/i;
/** Does the note say when someone answers? @param {string} sentence @returns {"any" | "some" | null} */
export const answers = (sentence) => (ALWAYS.test(sentence) ? "any" : SOME_HOURS.test(sentence.replace(/\(?\d{3}\)?[-. ]?\d{3}[-. ]\d{4}|\d{3}[-. ]\d{4}/g, blank)) ? "some" : null);

const PHONE = /(?<![\d-])(?:\(?\d{3}\)?[-. ]?)?\d{3}[-. ]\d{4}(?![\d-])/g;
/** Words beside a telephone number that name nobody. */
const NOBODY = /^(?:call|phone|ph|tel|telephone|number|no|contact|page|text|reach|dial|questions?|q's|concerns?|problems?|issues?|help|info|information|any|for|or|and|with|if|at|to|on|in|of|by|as|is|be|us|we|the|a|our|your|you|please|can|may|day|night|days|nights|anytime|time|times|hours?|hrs?|after|before|ward|unit|floor|station|desk|line|main|direct|nurses?|charge|rn|md|np|pa|team|doctor|provider|back|more|new|worse|worsening|changes?|symptoms?|not|sure|need|needs|needed|discharge|dc|hospital|home|this|sheet|urgent|non|am|pm|ext|office|(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?|weekdays?|weekends?|daily|.)$/i;

/** The name that stands right before a number, if one does: "Pharmacy: 555-0188", "Fax 555-0199". @param {string} before the row up to the number */
function labelOf(before) {
  const words = (before.replace(/[\s:(#–-]+$/, "").split(/[.,;/)]|\s[-–]\s/).at(-1) ?? "").split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  return words.filter((word) => !NOBODY.test(word) && !/^\d+$/.test(word));
}

/** @param {any} line @param {Around} around */
function call({ who, tel, hours }, around) {
  const other = called(who, { ...around, sentence: "", over: "", row: "" });
  if (other) return other;
  const { sentence, note, head } = around, phones = (/** @type {string} */ text) => [...text.matchAll(PHONE)].map((m) => digits(m[0]));
  if (!phones(note).includes(digits(tel))) return `The number ${tel} is not in the note.`;
  if (!phones(sentence).includes(digits(tel))) return `The number ${tel} is not in these words of the note.`;
  // Whose number it is: the name right before it. Where none stands there, it is the ward's own, or somebody's whom the same words name.
  const short = bare(who).replace(/(\d+)\s+([a-z])[a-z]*/g, "$1$2"), mine = (/** @type {string} */ word) => [bare(who), short].some((name) => name.split(/[^a-z0-9]+/).includes(word.toLowerCase()));
  const hits = [...sentence.matchAll(PHONE)].filter((m) => digits(m[0]) === digits(tel)).map((m) => labelOf(sentence.slice(0, m.index)));
  const strange = hits.every((label) => label.some((word) => !mine(word))) ? hits[0].filter((word) => !mine(word)) : [];
  if (strange.length) return `The note gives this number for ${strange.join(" ")}, not for ${who}.`;
  if (bare(who) !== bare(head.unit) && !has(sentence, bare(who))) return `These words of the note do not name ${who}.`;
  const open = answers(sentence);
  if (hours === "any") return open === "any" ? null : "The note does not say day or night. Write it without.";
  return open === "some" ? `The note says when someone answers, and this line does not. ${LEAVE}` : null;
}

const NOT = /\b(?:no|not|avoid|stop|never|don'?t|none|quit|abstain|without|cessation)\b|∅/i;
/** What has to stand in the note for each thing to do. @type {Record<string, { says: RegExp[], not?: boolean }>} */
const TODO = {
  "weigh-morning": { says: [/\bwt\b|weigh/i, /\bdaily\b|\bq\.?d\b|\bq?\s?am\b|morning|\b(?:every|each) day\b/i] }, "write-weight": { says: [/\b(?:log|record|write|diary|chart|track)\b/i, /\bwt\b|weigh/i] },
  walk: { says: [/walk|ambulat/i] }, "deep-breaths": { says: [/\bIS\b|breath|spirom/i] }, "feet-up": { says: [/\bfeet\b|\bfoot\b|\blegs?\b/i, /elevat|\bup\b|rais/i] },
  "with-food": { says: [/\bfoods?\b|\bmeals?\b/i] }, "finish-antibiotic": { says: [/finish|complete\b|full course|all of/i] }, "no-grapefruit": { says: [/grapefruit/i], not: true }, "no-driving": { says: [/\bdriv/i], not: true },
  "wound-dry": { says: [/wound|incision|dressing|\bCDI\b/i, /\bdry\b|clean|\bCDI\b/i] }, "no-baths": { says: [/bath|swim|soak|\btub\b/i], not: true }, "no-alcohol": { says: [/alcohol|\betoh\b|drinking|\bbeer\b|\bwine\b|liquor/i], not: true },
  "no-smoking": { says: [/smok|tobacco|nicotine|cigar|\bvap/i], not: true }, "bring-sheet": { says: [/\bbring/i] },
};

/** @param {any} line @param {Around} around */
function todo({ id, values }, { sentence, quoted }) {
  const { says, not = false } = TODO[id] ?? { says: [] };
  // "No alcohol or driving": the no stands for both. "Keep wounds dry. No baths": the no is about the baths.
  const said = (/** @type {string} */ text) => says.every((re) => re.test(text)) && (not || !/\b(?:no|not|never|without|don'?t)\b/i.test(text.replace(/\bno (?:more|less) than\b/gi, "")));
  if (!(not ? said(sentence) && NOT.test(sentence) : [quoted, ...quoted.split(/\s{2,}/)].some(said))) return `These words of the note do not say that. ${LEAVE}`;
  const amounts = amountsIn(sentence), { often, named: slots } = whenTaken(sentence);
  if (id === "walk") return !amounts.some((one) => one.kind === "minutes" && one.n === values[0]) ? notThere(values[0]) : (often ?? slots.length) === values[1] ? null : `The note does not say ${values[1]} times a day.`;
  if (id === "deep-breaths") return new RegExp(`(?<!\\d)${values[0]}\\s?(?:x|times|breaths)?\\s?(?:\\/|q\\s?1?|per|every|each|an?)\\s?(?:1\\s?)?h`, "i").test(sentence) ? null : `The note does not say ${values[0]} times an hour.`;
  if (id === "no-baths") return amounts.some((one) => one.kind === "time" && one.n === values[0] * 24) ? null : `The note does not say ${values[0]} days.`;
  return null;
}
