// Answers with no model. Code hears what the question is about, does the arithmetic and points at
// lines. When it hears nothing the sheet covers, it says so. It never guesses at a meaning.
import { checkLimit, checkSaid, countedWords, dialable, dosesAt, limitAsked, measured } from "../sheet/check.js";
import { hear } from "../sheet/hear.js";
import { answered } from "../sheet/reply.js";
import { moreSaid } from "./look.js";
import { quote, standsAt } from "./pointer.js";
import { dangerIn, isHello, strangerIn, unsaid } from "./silent.js";
import { say } from "../sheet/lines.js";
import { otherNames } from "../sheet/medicines.js";
import { LANGS } from "../sheet/words.js";

/** @typedef {import("../sheet/sheet.js").Sheet} Sheet */
/** @typedef {import("../sheet/lines.js").Line} Line */
/** @typedef {{ what: string, over: boolean, line: number, why: "span" | "number" | null, because?: string, disputed?: true, clock?: true, held?: { word: "under" | "notShort", unsure: number[], then: string | null }, word: "over" | "reached" | "short" | "under" | "notShort" | "unsure", unsure: number[], also: number[], given: { amount: number, unit: string, days?: number | null }, limit: { amount: number, unit: string, span: { n: number, unit: string } | null }, then: string | null, call: number | null }} Verdict */
/** @typedef {{ slot: string, lines: number[], next?: { slot: string, lines: number[] }, ifNeeded?: number[] }} Doses */
/**
 * @typedef {object} Answer
 * @property {"agents" | "code"} by
 * @property {string} model who spoke: "site", "own", "device" or "none"
 * @property {Verdict | null} verdict
 * @property {{ said: string, marks: [number, number][] } | null} counted beside a "not over" that no model has looked at twice, when there is more in the question than the number: the question, and the places in it that were compared
 * @property {number[]} lines the lines to show, the most important first
 * @property {{ who: string, site: string } | null} unasked the other site that the person agreed to ask, and that could not be asked
 * @property {{ said: string, name: string }[]} same what the person called a medicine, and its name on a line that is shown: Advil and ibuprofen
 * @property {string | null} about words the person typed that, the helper found, the sheet says nothing about; a slice of the person's own text
 * @property {string | null} words always null on a sheet. A plain agent's own words, or, without a model, words quoted from its printed copy
 * @property {boolean} cut a plain agent's words were cut off at the longest answer; they end in "…"
 * @property {boolean} none no line answers; what is in lines is who to call
 * @property {boolean} [hello] there was no question: they greeted the sheet, or asked what it is
 * @property {boolean} [silent] what they asked is not on the sheet, and the lines only stand beside it: a glass of wine, a dose that was missed
 * @property {boolean} [foreign] code cannot read the language, and there is no model that could
 * @property {boolean} [head] they asked for something that stands at the top of the sheet: until when it is good, who it is from
 * @property {"needAmount" | "needUnit" | "needTime" | null} need what the person has to add, as a key of ui()
 * @property {Doses | null} doses what doses_at gave, so that "no pills for this time" can be said
 * @property {{ site: string, action: string, result: any }[]} partner what the other site's own code answered
 * @property {string | null} asOf the date of the printed copy the answer comes from
 * @property {string | null} trouble why no helper answered, in the runtime's words for visitors, such as a key that was not accepted
 * @property {import("./steps.js").Step[]} steps
 */

/** @param {Partial<Answer>} parts @returns {Answer} */
export const answer = (parts) => ({ by: "code", model: "none", verdict: null, counted: null, lines: [], same: [], about: null, words: null, cut: false, none: false, need: null, doses: null, partner: [], unasked: null, asOf: null, trouble: null, steps: [], ...parts });

/** @param {Extract<import("../sheet/check.js").Result, { ok: true }>} r @param {string} what what was compared @returns {Verdict} why: what makes an unsure one unsure, the length of time or a number that could not be read */
export const verdictOf = (r, what) => ({ what, over: r.passed, line: r.line, why: r.why ?? null, ...(r.because && { because: r.because }), ...(r.disputed && { disputed: r.disputed }), ...(r.clock && { clock: r.clock }), ...(r.held && { held: r.held }), word: r.word, unsure: r.unsure, also: r.also, given: r.given, limit: r.limit, then: r.then, call: r.call });

/** What code would have said of a number, had it known every word beside it. @param {Verdict} v @returns {Verdict} */
export const freed = ({ held, because, ...v }) => ({ ...v, word: "under", ...held, over: false, why: null });

/** A result that says "not over" and may not: something typed about it could not be read. @param {Verdict} v @returns {Verdict} */
export const doubted = ({ held, ...v }) => (v.over || v.word === "unsure" ? v : { ...v, word: "unsure", why: "number", unsure: [...new Set([v.line, ...v.unsure])], then: null });

/**
 * One verdict out of two: what the helper claimed and code accepted, and what code heard for itself.
 * A broken limit must never be called "not over". So "over" wins from either side, and "not over" is
 * said only when nothing that was typed about it is still unread.
 * @param {Verdict | null} claimed
 * @param {Verdict | null} own
 * @param {{ refused: { has(what: string): boolean, size: number }, missing: boolean, agreed?: boolean, disputed?: boolean, apart?: boolean }} open refused: claims
 *   that were turned down and never put right. missing: what they lacked was really not typed, so it is asked for.
 *   agreed: the only one of them came with the helper's own count, and that is the number code compared. disputed: a count lies on the other side.
 *   apart: every one of them was about another matter, for which no number was typed
 * @returns {Verdict | null}
 */
export function settle(claimed, own, { refused, missing, agreed = false, disputed = false, apart = false }) {
  const first = claimed?.over ? claimed : own?.over ? own : claimed ?? own;
  // Open for a better reason than a word that nobody knows: then reading that word again does not close it.
  const kept = (/** @type {Verdict} */ v) => (v.held && [claimed, own].some((other) => other?.what === v.what && other.word === "unsure" && !other.held) ? doubted(v) : v);
  if (disputed && first) return { ...doubted({ ...first, over: false }), disputed: true };
  if (claimed?.over) return claimed;
  if (own?.over) return own;
  // The helper read something in the question that code could not.
  if (claimed) {
    const mine = refused.has(claimed.what) && !agreed ? doubted(claimed) : claimed;
    return own?.word === "unsure" && own.what === claimed.what ? kept(mine === claimed ? own : doubted(own)) : kept(mine);
  }
  if (!own || !refused.size || apart) return own;
  return missing ? null : agreed ? own : doubted(own);
}

/** The lines a verdict stands on. @param {Verdict} v */
export const linesOf = (v) => [v.line, ...v.unsure, ...v.also, ...(v.call === null ? [] : [v.call])];

/** The line for questions the sheet does not answer. @param {Sheet} sheet @returns {number[]} */
export function whoToCall(sheet) {
  const calls = sheet.lines.filter((line) => line.type === "call");
  const line = ["questions", "nurse", "not-emergency"].map((topic) => calls.find((c) => c.topic === topic)).find(Boolean) ?? calls[0];
  const n = line?.n ?? dialable(sheet)[0]?.n;
  return n ? [n] : [];
}

/** What people call a measure, and what else they may say instead. @type {Record<string, string[]>} */
const MEANS = { sodium: ["sodium", "salt"], "power-out": ["power-out", "food"] };
/** What a pill is for, in the words people use for it. It counts when pills are asked about: "my blood pressure is 160" is not. @type {[string, RegExp][]} */
const PURPOSES = [
  ["extra-water", /water pill|diuretic|di[uú]r[eé]tic|이뇨|붓기|利尿|水腫|水肿|l[oợ]i ti[eể]u|мочегон|диурет/i],
  ["blood-pressure", /pressure|presi[oó]n|혈압|血壓|血压|huy[eế]t [aá]p|давлен/i],
  ["cholesterol", /cholest|colest|콜레스테롤|膽固醇|胆固醇|m[oỡ] m[aá]u|холест/i],
];
const A_PILL = /water pill|diuretic|di[uú]r[eé]tic|이뇨|利尿|l[oợ]i ti[eể]u|мочегон|диурет/i;
const TAKES = /\b(?:takes?|taking|tom[aeo]\p{L}*)|먹|복용|드[시세실]|吃|服|uống|uong|прин[ия]|пить|пьё?т/iu;
const GAS = /\bgas\b|가스|瓦斯|煤氣|煤气|天然氣|天然气|\bga\b|(?<!\p{L})газ(?:а|ом|у)?(?!\p{L})/iu;
/** Topics that lead to lines of one kind. @type {Record<string, (line: Line) => boolean>} */
const LEADS = {
  emergency: (l) => l.type === "urgent",
  visit: (l) => l.type === "visit",
  shelter: (l) => l.type === "place",
  pets: (l) => l.type === "place",
  stop: (l) => l.type === "stop",
  water: (l) => l.type === "do" && /water/.test(l.id) && !/flood/.test(l.id),
  generator: (l) => l.type === "do" && /generator/.test(l.id),
  flood: (l) => l.type === "do" && /flood/.test(l.id),
  weight: (l) => l.type === "do" && /weigh/.test(l.id),
  food: (l) => l.type === "do" && /fridge/.test(l.id),
  "insulin-warm": (l) => /insulin/i.test(l.text),
  "power-out": (l) => l.type === "call" && l.topic === "report-outage",
};

/** @typedef {{ answer: Answer, certain: number[] }} Hearing certain: lines of a medicine or a limit that the question names, not merely touches */

/**
 * An answer with no model.
 * @param {string} text @param {Sheet} sheet
 * @param {{ now?: Date, before?: string | null }} [context] before: the question just before this one
 * @returns {Answer | null} null when there is no question
 */
export function answerLocally(text, sheet, context = {}) {
  const found = hearSheet(text, sheet, context)?.answer;
  if (!found) return null;
  return found.none && isHello(text) ? { ...found, hello: true } : unsaid(found, text, sheet, whoToCall, context.now ?? new Date(), false, context.before ?? null);
}

/** An answer that nobody but code has a part in. @param {string} text @param {Sheet} sheet @param {{ now?: Date, before?: string | null }} [context] @returns {Answer | null} */
export function answerAlone(text, sheet, context = {}) {
  const found = answerLocally(text, sheet, context);
  return found && { ...found, counted: onlyCounted(text, sheet, found.verdict, context) };
}

/**
 * Nobody but code has looked at a "not over", and there is more in the question than the number: a chat about the weather, or a soup that nobody measured. Code cannot tell the two apart. So it says what it has counted.
 * @param {string} text @param {Sheet} sheet @param {Verdict | null} verdict @param {{ now?: Date, before?: string | null }} [context] @returns {Answer["counted"]}
 */
export function onlyCounted(text, sheet, verdict, { now = new Date(), before = null } = {}) {
  if (!verdict || verdict.over || verdict.word === "unsure") return null;
  if (!moreSaid([text], verdict, (piece) => hearSheet(piece, sheet, { now })?.answer.verdict ?? null)) return null;
  const said = before ? [before, text] : [text], own = checkSaid(sheet, verdict.what, { said, now });
  /** @type {[number, number][]} */ const marks = [];
  // A helper may have counted something else than code. Then nothing is marked. What was in the message before is not in this one.
  if (own.ok && own.given.amount === verdict.given.amount && own.given.unit === verdict.given.unit) for (const { turn, ...one } of countedWords(sheet, verdict.what, { said, now })) {
    if (turn < said.length - 1) continue;
    const place = standsAt(one, text);
    if (place && place[0] >= (marks.at(-1)?.[1] ?? 0)) marks.push(place);
  }
  return { said: text, marks };
}

/** The same, with what was heard for certain. @param {string} text @param {Sheet} sheet @param {{ now?: Date, before?: string | null }} [context] @returns {Hearing | null} */
export function hearSheet(text, sheet, { now = new Date(), before = null } = {}) {
  if (!text.trim()) return null;
  // "Which unit?" - "Kilos." The numbers came before, and nobody is quoted with a word that they did not put there.
  const whole = before ? answered([before, text]) : [text];
  if (before && whole.length === 1) {
    const found = hearSheet(whole[0], sheet, { now }), verdict = found?.answer.verdict;
    if (verdict?.because && !before.includes(verdict.because)) delete verdict.because;
    return found;
  }
  const heard = hear(text), topics = new Set(heard.topics), numbers = (/** @type {Line[]} */ lines) => lines.map((l) => /** @type {number} */ (l.n));
  const said = before ? [before, text] : [text];
  /** @type {number[]} */
  const lines = [];
  /** @type {number[]} */
  const certain = [];
  const add = (/** @type {number[]} */ more) => { for (const n of more) if (!lines.includes(n)) lines.push(n); };
  const lead = (/** @type {string} */ topic) => { if (topics.has(topic) && LEADS[topic]) add(numbers(sheet.lines.filter(LEADS[topic]))); };
  /** @type {Verdict | null} */
  let verdict = null;
  /** @type {Answer["need"]} */
  let need = null;
  /** @type {Doses | null} */
  let doses = null;

  // The one thing measured that the question is about, if there is one.
  let main = limitAsked(sheet, said, now);
  // A water pill is not a drink, unless a glass or a liter was named too.
  if (PURPOSES[0][1].test(text) && !heard.amounts.some((a) => /^(?:L|mL|cups|oz)$/.test(a.unit || ""))) { topics.delete("drinks"); if (main === "drinks") main = null; }
  if (main) topics.add(main);
  // A fridge without its insulin is about food. A fridge that insulin was left out of is not.
  if (topics.has("insulin-warm")) topics.delete("food");
  // "My medicine was out of the fridge for five days": the sheet may know one such medicine, and only the reader knows whether it is theirs. It is shown, and nothing is judged.
  if (topics.has("pills") && topics.has("fridge") && !topics.has("power-out") && !topics.has("insulin-warm")) {
    for (const topic of ["food", "fridge"]) topics.delete(topic);
    if (main === "power-out") { main = null; topics.delete("power-out"); }
    add(numbers(sheet.lines.filter((l) => l.what === "insulin-warm")));
  }
  // A generator is named after power in some languages. Where it stands is not about how long the power was out.
  if (topics.has("generator") && main !== "power-out") topics.delete("power-out");

  // Danger first, whatever else is in the question.
  add(dangerIn(text, sheet));
  lead("emergency");
  if (GAS.test(text)) add(numbers(sheet.lines.filter((l) => l.type === "urgent" && l.signs?.includes("smell-gas"))));

  // Something measured. "The other thing I asked" counts when this question only adds a number to it.
  const older = before && !topics.size ? new Set(hear(before).topics) : null;
  const lengths = heard.spans.length + heard.times.length > 0 || (!!before && heard.now.length > 0), counts = lengths || heard.amounts.length > 0 || heard.pair !== null || heard.dir !== null;
  for (const what of measured(sheet)) {
    const names = MEANS[what] || [what];
    const timed = what === "boil-time" || sheet.lines.some((l) => l.what === what && /hour|day/.test(l.unit)), given = timed ? lengths : counts;
    if (!names.some((name) => topics.has(name) || (given && older?.has(name)))) continue;
    const bare = checkLimit(sheet, { what }, { said: "", now }), own = bare.ok ? [bare.line] : bare.lines;
    const result = given ? checkSaid(sheet, what, { said, now }) : null;
    // Salt is how people say sodium.
    if (what === main || (!main && what === "sodium")) certain.push(...own);
    // With one thing clearly meant, a number is not compared with the others.
    if (result?.ok && (what === main || !main)) {
      const found = verdictOf({ ...result, because: (result.because && quote(result.because, said)) || undefined }, what);
      // Two things measured in one question: a broken line first, then the one that nobody can judge.
      if (!verdict || (found.over && !verdict.over) || (found.word === "unsure" && !verdict.over && (verdict.word !== "unsure" || (verdict.held && !found.held)))) verdict = found;
      add(linesOf(found));
    } else {
      // Asked about a measure without giving one: the lines themselves are the answer.
      if (result && !result.ok && (what === main || !main) && result.reason.startsWith("need-")) need = /** @type {Answer["need"]} */ (result.ask);
      add(own);
      if (result && !result.ok && result.call !== null) add([result.call]);
    }
  }
  if (verdict) need = null;

  // Medicines by name, printed or a brand that hear() knows.
  const low = text.toLowerCase(), names = new Set((/** @type {{ medicines?: string[] }} */ (heard).medicines || []).map((name) => name.toLowerCase()));
  const named = (/** @type {string} */ name) => names.has(name.toLowerCase()) || low.includes(name.toLowerCase());
  const asked = sheet.lines.filter((l) => (l.type === "med" && named(l.name)) || (l.type === "stop" && l.items.some((/** @type {any} */ item) => named(item.name) || (item.brands || []).some(named))));
  const meds = sheet.lines.filter((l) => l.type === "med");
  const pills = topics.has("pills") || A_PILL.test(text) || (!topics.has("food") && TAKES.test(text));
  const meant = pills ? meds.filter((l) => PURPOSES.some(([purpose, re]) => l.purpose === purpose && re.test(text))) : [];
  add(numbers(asked));
  certain.push(...numbers(asked), ...(asked.length ? [] : numbers(meant)));

  // Pills by time of day.
  if (meds.length && !asked.length && !verdict && (topics.has("pills") || meant.length || (heard.slots.length && !topics.size && TAKES.test(text)))) {
    if (meant.length) add(numbers(meant));
    else if (heard.slots.length) {
      const all = heard.slots.map((slot) => dosesAt(sheet, slot, now));
      doses = all.find((d) => d.lines.length) || all[0];
      add(all.flatMap((d) => d.lines));
      if (!all.some((d) => d.lines.length) && doses.next) add(doses.next.lines);
    } else if (!strangerIn(text, sheet)) add(numbers(meds)); // "Can he take Tylenol?" is not about the four that are printed
  }

  // "In the garage" and "do I have to boil it" give no number, and still are about the line that has one.
  for (const topic of ["generator", "water"]) if (topics.has(topic)) certain.push(...numbers(sheet.lines.filter(LEADS[topic])));
  for (const topic of Object.keys(LEADS)) if (topic !== "weight" || !verdict) lead(topic);
  if (topics.has("call")) add(numbers(sheet.lines.filter((l) => l.type === "call")));
  // "An aspirin for a headache" shares a word with the line for chest pain, and is not about it.
  if (!lines.length && !strangerIn(text, sheet)) add(wordsOnLines(text, sheet));
  const none = !lines.length;
  // Pointing at a line is not a judgement. Whoever wants one is shown who to ask.
  if (!verdict && !doses) add(whoToCall(sheet));
  const shown = sheet.lines.filter((l) => lines.includes(/** @type {number} */ (l.n))).map((l) => l.text.toLowerCase()).join("\n");
  return { answer: answer({ verdict, need, doses, lines, none, same: otherNames(text).filter(({ name }) => shown.includes(name)) }), certain: [...new Set(certain)] };
}

// ---- a word that is on a line -------------------------------------------------------------------

const SMALL = new Set("about after again also been before being could does doing from have having here into just like long make many more much need only other over should some than that them then there they this time today under very want well what when where which while will with would your para como cuando donde esta este esto puede pueden sobre tiene hacer desde hasta cada todo toda можно нужно когда если этот есть было сейчас сегодня после только надо line sheet paper hoja papel лист".split(" "));

/** Words of four letters or more, cut to their stem; pairs of characters for Chinese and Korean. @param {string} text */
function pieces(text) {
  const out = new Set();
  for (const word of text.normalize("NFC").toLowerCase().match(/[\p{L}\p{M}]+/gu) || []) {
    if (/[\u4e00-\u9fff\uac00-\ud7af]/.test(word)) for (let i = 0; i + 1 < word.length; i++) out.add(word.slice(i, i + 2));
    else if (word.length >= 4 && !SMALL.has(word)) out.add(word.replace(/(?:es|s)$/, "").slice(0, /[а-я]/.test(word) ? 6 : 8));
  }
  return out;
}

/** Lines that hold a rare word of the question, as printed or in translation. @param {string} text @param {Sheet} sheet @returns {number[]} */
function wordsOnLines(text, sheet) {
  const asked = pieces(text);
  if (!asked.size) return [];
  const each = sheet.lines.map((line) => ({ n: /** @type {number} */ (line.n), has: pieces([line.text, ...LANGS.map(({ id }) => say(line, id)?.text || "")].join(" ")) }));
  const scores = each.map(({ n, has }) => {
    let score = 0;
    for (const piece of asked) if (has.has(piece)) {
      const lines = each.filter((other) => other.has.has(piece)).length;
      // A word on many lines says little. A pair of characters says less than a word.
      if (lines <= 2) score += /[\u4e00-\u9fff\uac00-\ud7af]/.test(piece) ? 0.5 : 1;
    }
    return { n, score };
  });
  const best = Math.max(...scores.map((s) => s.score));
  return best >= 1 ? scores.filter((s) => s.score === best).slice(0, 2).map((s) => s.n) : [];
}

// ---- a plain agent with a printed copy ----------------------------------------------------------

const label = (/** @type {string} */ key) => { const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase(); return words.charAt(0).toUpperCase() + words.slice(1); };
const scalar = (/** @type {unknown} */ v) => typeof v === "string" || typeof v === "number" || typeof v === "boolean";

/** Every fact of a copy as one line of text: an item of a list with its fields, or one named value. @param {unknown} value @param {string} key @returns {{ text: string, words: string }[]} */
function facts(value, key) {
  if (scalar(value)) return [{ text: key ? `${label(key)}: ${value}` : String(value), words: `${label(key)} ${value}` }];
  if (Array.isArray(value)) return value.flatMap((item) => facts(item, scalar(item) ? key : ""));
  if (!value || typeof value !== "object") return [];
  const fields = Object.entries(value), flat = fields.filter(([k, v]) => scalar(v) && k !== "id" && !/^(?:href|url)$/i.test(k));
  const name = flat.find(([k]) => /^(?:name|title)$/i.test(k));
  if (name) {
    const rest = flat.filter((f) => f !== name).map(([k, v]) => `${label(k)}: ${v}`).join(". ");
    return [{ text: rest ? `${name[1]}. ${rest}` : String(name[1]), words: `${name[1]} ${rest}` }, ...fields.filter(([, v]) => !scalar(v)).flatMap(([k, v]) => facts(v, k))];
  }
  return fields.filter(([k]) => k !== "id").flatMap(([k, v]) => facts(v, k));
}

/**
 * Quote what a printed copy says about the words of a question. Nothing is put together or worked out.
 * @param {string} text @param {import("./open.js").Opened["copies"]} copies @returns {Answer}
 */
export function answerFromCopies(text, copies) {
  const asked = pieces(text);
  if (/\bwhere\b/i.test(text)) asked.add("addres");
  if (/\bwhen\b|\bopen\b/i.test(text)) asked.add("hour");
  const all = Object.values(copies || {}).flatMap(({ as_of, result }) => facts(result, "").map((fact) => ({ ...fact, as_of, has: pieces(fact.words) })));
  const scored = all.map((fact) => {
    let score = 0;
    for (const piece of asked) if (fact.has.has(piece)) score += 1 / all.filter((other) => other.has.has(piece)).length;
    return { ...fact, score };
  });
  const best = Math.max(0, ...scored.map((fact) => fact.score));
  if (!best) return answer({ none: true });
  const quoted = scored.filter((fact) => fact.score >= best * 0.99).slice(0, 6);
  return answer({ words: quoted.map((fact) => fact.text).join("\n"), asOf: quoted[0].as_of });
}
