// The arithmetic of the sheet. Pure: a sheet, what was claimed, what was typed and the clock go in, line numbers come out.
// Three rules hold everywhere. A number nobody typed is refused. When it is not certain, the line goes in `unsure` with someone to call.
// And "not over" is said only when every number that could belong to the limit is accounted for. Two counts have to agree on that: open() goes by what was heard, and recount.js by the bare numbers.
import { drankAll, NO_GOOD, recount, speaksOf } from "./recount.js";
import { backSometime, EATABLE, folded, foreign, hear, original, plain, hoursSince, SEVERAL, unitOf, whence } from "./hear.js";
import { answered } from "./reply.js";
import { convert, measures, tidy, wordsBefore } from "./units.js";
import { FOODS, DRINKS, DRINKS_VI } from "./foods.js";
import { medicinesAt } from "./medicines.js";
import { alcoholAt, alcoholLeft, allowedBy, gapIn, pieceAround, saidNone, wordsAt } from "./gaps.js";
import { ALL_AT_ONCE } from "./ground.js";
import { confirmedMove, previousPlace, LAST_TIME } from "./elsewhere.js";
import { change, weighings } from "./scale.js";
import { stillOpen, uncalmAll } from "./calm.js";
import { settle as notTwice } from "./numbers.js";

/** @typedef {import("./sheet.js").Sheet} Sheet */
/** @typedef {import("./lines.js").Line} Line */
/** @typedef {import("./hear.js").Heard} Heard */
/** @typedef {{ what: string, amounts?: { amount: number, unit?: string }[], was?: number, is?: number, unit?: string, over?: string, since?: string, comes_to?: { amount?: number, unit?: string }, but_they_said?: string }} Args  comes_to: what the helper counts for itself, which it may only use to disagree */
/** @typedef {import("./hear.js").Time} Time */
/** @typedef {import("./hear.js").Span} Span */
/** @typedef {{ times: Time[], spans: Span[], periods: import("./hear.js").Period[] }} Said */
/** @typedef {"not-said" | "no-limit" | "need-amount" | "need-unit" | "need-time"} Reason */
/** @typedef {{ ok: true, line: number, passed: boolean, word: "over" | "reached" | "short" | "under" | "notShort" | "unsure", unsure: number[], why?: "span" | "number", because?: string, disputed?: true, clock?: true, held?: { word: "under" | "notShort", unsure: number[], then: string | null }, also: number[], given: { amount: number, unit: string, days?: number | null }, limit: { amount: number, unit: string, span: { n: number, unit: string } | null }, then: string | null, call: number | null }
 *   | { ok: false, reason: Reason, ask: string, lines: number[], call: number | null }} Result  ask: a key of ui(). why: the line is about a shorter time, or something could not be read or added for certain. because: the typed words that leave it open, when it is words and no number. disputed: the helper's own count lies on the other side, or it pointed at such words. clock: the length was taken up to now */

const ASK = { "not-said": "needAmount", "no-limit": "notOnSheet", "need-amount": "needAmount", "need-unit": "needUnit", "need-time": "needTime" };
const HOURS = /** @type {Record<string, [number, number]>} */ ({ seconds: [1 / 3600, 1 / 3600], minutes: [1 / 60, 1 / 60], hours: [1, 1], days: [24, 24], weeks: [168, 168], months: [672, 744] });
/** Grams belong to both worlds: a gain and a pinch of salt. Pounds never mean sodium, milligrams never mean body weight. @param {string} what @param {string | null} unit @param {string} model the unit on the line */
const suits = (what, unit, model) => unit !== null && ((measures(unit) === measures(model) && !(measures(unit) === "mass" && ((/kg|lb/.test(model) && unit === "mg") || (/^m?g$/.test(model) && /kg|lb/.test(unit))))) || (what === "weight" && unit === "oz"));
const SLOTS = ["morning", "noon", "evening", "bedtime"];
/** Things people measure without saying the unit, because only one can be meant. A grown person of 38 to 88 is weighed in kg. @type {Record<string, (n: number) => string | null>} */
const NATURAL = {
  fever: (n) => (n >= 90 && n <= 115 ? "F" : n >= 34 && n <= 43 ? "C" : null), "blood-sugar": (n) => (n >= 40 ? "mg/dL" : n <= 33 ? "mmol/L" : null),
  weight: (n) => (n >= 38 && n <= 88 ? "kg" : null), "blood-pressure": () => "mmHg", pulse: () => "bpm", oxygen: () => "%",
};

/** Three fixed sentences hold a number people compare with: what it is about, its unit, and whether the line is broken from the number up or below it.
 * @type {Record<string, [string, string, "at-least" | "less"]>} */
const ASKS = { "keep-insulin-below": ["insulin-temp", "F", "at-least"], "boil-water": ["boil-time", "minutes", "less"], "generator-outside": ["generator-distance", "feet", "less"] };
const ASKED = new Set(Object.values(ASKS).map(([what]) => what));

/** Every line this sheet can judge, the three sentences dressed as limits. @param {Sheet} sheet @returns {Line[]} */
export const limitsOf = (sheet) => sheet.lines.flatMap((line) => {
  if (line.type === "limit" || line.type === "cap") return [line];
  const ask = line.type === "do" && Object.hasOwn(ASKS, line.id) ? ASKS[line.id] : null;
  return ask ? [{ ...line, type: "limit", what: ask[0], unit: ask[1], dir: ask[2], amount: line.values[0], span: null }] : [];
});

/** Everything this sheet can judge, in the order of its lines. @param {Sheet} sheet @returns {string[]} */
export const measured = (sheet) => [...new Set(limitsOf(sheet).map((line) => line.what))];

// ---- who to call -------------------------------------------------------------------------------------------------

/** Every line that leads to a phone number. @param {Sheet} sheet @returns {{ n: number, who: string, tel: string }[]} */
export function dialable(sheet) {
  return sheet.lines.flatMap((line) => {
    const who = line.type === "call" ? line.who : line.then?.who;
    if (!who) return [];
    const tel = line.type === "call" ? line.tel : /^\d[\d-]+$/.test(who) ? who : sheet.lines.find((l) => l.type === "call" && l.who === who)?.tel;
    return tel ? [{ n: /** @type {number} */ (line.n), who, tel }] : [];
  });
}

/** The line with the number to call: the one the limit names, or the one for questions. @param {Sheet} sheet @param {Line | null} line */
function callFor(sheet, line) {
  const reach = dialable(sheet), calls = sheet.lines.filter((l) => l.type === "call"), who = line?.then?.who;
  const named = who && (calls.find((l) => l.who === who) ?? reach.find((d) => d.n === line?.n));
  if (named) return named.n;
  if (line?.then?.do === "throw-out") return null;
  return (["questions", "nurse", "not-emergency"].map((topic) => calls.find((l) => l.topic === topic)).find(Boolean) ?? reach.find((d) => !/^\d{3}$/.test(d.who)) ?? null)?.n ?? null;
}

// ---- what was really said ----------------------------------------------------------------------------------------

/** What must be named before a time, a length of boiling or a distance is held against its line. Milligrams, liters and pounds name their own matter. @type {Record<string, string[]>} */
const NAMED = { "power-out": ["power-out", "fridge", "freezer"], "insulin-warm": ["insulin-warm"], "insulin-temp": ["insulin-warm"], "boil-time": ["boil-time", "water"], "generator-distance": ["generator"] };

/** @param {Heard} h */
const numbered = (h) => h.amounts.length + h.spans.length + h.times.length + h.now.length > 0;
/** One question, or this question and the one before, without the numbers that are about something else than `what`. How long water boiled is not how long anything else lasted. @param {string | string[] | undefined} said @param {string} what */
function listen(said, what) {
  const turns = answered((Array.isArray(said) ? said : [said ?? ""]).map((text) => String(text ?? ""))), latest = hear(turns[turns.length - 1] ?? "");
  // "What is my sodium limit?" - "I had 1,200 at lunch": the second has its topic from the first.
  const typed = turns.length > 1 && !latest.topics.length && latest.amounts.some((a) => a.unit === null) && !turns.slice(0, -1).some((text) => numbered(hear(text))) ? [turns.join("; ")] : turns, mine = (/** @type {Parameters<typeof foreign>[0]} */ item) => !foreign(item, what);
  const keep = (/** @type {Heard} */ h, typed = "") => ({ ...h, typed, amounts: h.amounts.filter(mine), times: h.times.filter(mine), periods: h.periods.filter(mine), loose: h.loose.filter((l) => mine(l) && !(what === "weight" && h.pair && l.whose?.includes("person"))), spans: h.spans.filter((s) => (what === "boil-time" || !s.of) && mine(s)) });
  const whole = typed.map((text) => hear(text)), texts = whole.map((h, i) => keep(h, typed[i])), last = texts[texts.length - 1] ?? keep(hear(""));
  // 2 L 200 mL may be claimed as two amounts or as 2.2 L.
  const pool = whole.flatMap((h) => [...h.amounts, ...folded(h.amounts).filter((a) => a.parts)].map((a) => ({ value: a.value, unit: a.unit, item: /** @type {ReturnType<typeof folded>[number] | null} */ (a), span: /** @type {Span | null} */ (null) })).concat(h.spans.map((s) => ({ value: s.n, unit: `${s.unit}s`, item: null, span: s }))));
  const lengths = (/** @type {typeof last} */ h) => h.spans.length + h.times.length > 0;
  // "It came back at 7" ends what the question before began.
  const held = typed.length > 1 && (last.now.length > 0 || last.times.some((t) => t.ended && !t.period)) ? keep(hear(typed.join("; "))) : lengths(last) ? last : (texts.findLast(lengths) ?? last);
  return { texts, last, pool, held, whole, pair: texts.findLast((h) => h.pair)?.pair ?? (typed.length > 1 && last.amounts.length ? hear(typed.join("; ")).pair : null), dir: last.dir ?? texts.findLast((h) => h.dir)?.dir ?? null, named: !NAMED[what] || whole.some((h) => NAMED[what].some((id) => h.topics.includes(id))) };
}

/** Finds a claimed amount among the said ones and settles its unit. A said amount is used once.
 * @param {ReturnType<typeof listen>["pool"]} pool @param {number} value @param {string | undefined} word @param {string} what @param {ReturnType<typeof listen>["pool"]} [typed] everything typed, also what is used by now @returns {Claim | Reason} */
function witness(pool, value, word, what, typed = pool) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "need-amount";
  const same = pool.filter((p) => p.value === value || p.item?.whole === value);
  if (!same.length) return "not-said";
  const units = new Set(same.map((p) => p.unit));
  let unit = word ? unitOf(word) : null;
  if (!word) unit = /** @type {string | null} */ (units.size === 1 ? [...units][0] : null) ?? NATURAL[what]?.(value) ?? null;
  else if (!unit) return "need-unit";
  if (!unit) return "need-unit";
  let match = same.find((p) => p.unit === unit);
  if (!match) {
    match = same.find((p) => p.unit === null);
    if (!match) return "not-said";
    // The number came without a unit. The claimed one counts only if it was typed elsewhere, or no other is possible.
    if (NATURAL[what]?.(value) !== unit && !typed.some((p) => p.unit === unit)) return "need-unit";
  }
  // 71 kg 500 g is 71.5 kg, or 71 kg and 500 g, and never 71 kg and 71.5 kg.
  const { item, span } = match, gone = new Set([item, ...(item?.parts ?? [])].filter(Boolean));
  for (let i = pool.length - 1; i >= 0; i--) if (pool[i] === match || gone.has(pool[i].item) || (item && pool[i].item?.parts?.includes(item))) pool.splice(i, 1);
  return { value: item?.whole === value ? item.value : value, unit, item, span };
}

/** @param {Time} a @param {Time} b the claimed one; it may leave out what was said, never add to it */
const sameTime = (a, b) => (a.half ? b.lo % 720 === a.lo : a.lo === b.lo && a.hi === b.hi && !b.half) && (b.day === null || b.day === a.day) && (b.weekday === null || b.weekday === a.weekday) && (!b.on || (a.on?.[0] === b.on[0] && a.on[1] === b.on[1]));

/** A claimed "since yesterday" or "2 pm", matched with what was typed. @param {ReturnType<typeof listen>} heard @param {string} claim @returns {(Time | Span)[] | null} */
function matchTime({ whole }, claim) {
  const { spans, times, now } = hear(claim), lengths = spans.filter((s) => !times.some((t) => t.text.startsWith(s.text)));
  const found = [...[...times, ...now].map((time) => whole.flatMap((h) => [...h.times, ...h.now]).find((t) => sameTime(t, time))), ...lengths.map((s) => whole.flatMap((h) => h.spans).find((h) => h.n === s.n && h.unit === s.unit))];
  return found.every(Boolean) ? /** @type {(Time | Span)[]} */ (found) : null;
}

/** The span of a change, in days, as people count them: since yesterday is one day. What "since", "in" or "than" binds counts first, then a length with a number, then any day word.
 * @param {Said} said @param {Date} now @returns {number | null} */
function daysOf(said, now) {
  const longest = (/** @type {number[]} */ all) => (all.length ? tidy(Math.max(...all)) : null), own = said.spans.filter((s) => s.quoted !== true), all = own.length || said.times.length ? own : said.spans;
  /** With what is joined to it: 1 day 12 hours. More than 1 day is longer than a day; in "more than yesterday" the more is a weight. @param {Span} s */
  const size = (s) => { let hours = 0; for (let i = all.indexOf(s); i < all.length && (all[i] === s || all[i].joined); i++) hours += all[i].n * (all[i].bound === "more" && !all[i].day ? 1 + 1e-6 : 1) * HOURS[`${all[i].unit}s`][1]; return hours / 24; };
  const tied = all.filter((s) => s.tied), exact = all.filter((s) => !s.day && !s.doubt);
  const times = said.times.map((t) => (t.weekday !== null ? (now.getDay() - t.weekday + 7) % 7 || 7 : t.day !== null ? Math.max(1, -t.day) : hoursSince(t, now)[1] / 24));
  return longest(tied.map(size)) ?? longest(said.periods.map((p) => Math.max(1, ...p.hours.map(([least, most]) => (most < Infinity ? most : least) / 24)))) ?? longest([...exact.map(size), ...said.times.flatMap((t, i) => (t.weekday !== null || t.on ? [times[i]] : []))]) ?? longest([...all.map(size), ...times]);
}

/** @typedef {[number, number, number]} Reach  at least, at most, and as said */
/** How far "about" reaches where a twentieth would be too much. @type {Record<string, number>} */
const ROUGH = { F: 0.5, C: 0.3, "%": 1 };
/** What the words around a number let it be. "Less than 4" is not 4, "almost 4" may be, "more than 3" may be 4. "About 4" may be a little worse than 4: more, or less where the line is broken from below.
 * @param {{ value: number } & import("./hear.js").Shade} said @param {string} [unit] @param {boolean} [below] @returns {[number, number]} */
function ends({ value, low, bound, open }, unit = "", below = false) {
  if (open) return [value * (1 + 1e-6), value + 1e7];
  if (bound === "most") return [0, value];
  if (bound === "past") return [value, value * (1 + 1e-6)];
  if (bound === "less") return [0, value * (1 - 1e-6)];
  // "More than 2 weeks" may be a month. "More than a day" is not one.
  if (bound === "more" || bound === "bit") return [low ?? value * (1 + 1e-6), value * (bound === "bit" ? 1.25 : 4)];
  const off = bound === "about" ? ROUGH[unit] ?? value * 0.05 : 0;
  return [bound === "almost" ? value * 0.95 : (low ?? value) - (below ? off : 0), value + (below ? 0 : off)];
}

/** Every reading of how long something has lasted, in hours, at least and at most. Lengths with a number and two typed times come first, one time against the clock second, bare day words last.
 * @param {Said} said @param {Date} now @param {boolean} adds what was apart still counts together, as weeks out of the refrigerator do @param {(s: Span) => boolean} back is it only the limit said back @param {(s: Span) => boolean} limit is it as long as the limit
 * @returns {{ lengths: Reach[], clocks: Reach[], days: Reach[] }} */
function lasted({ spans, times, periods }, now, adds, back, limit) {
  /** @type {Reach[]} */ let lengths = [];
  const own = spans.filter((s) => !s.day && !s.later && !back(s)), parts = own.filter((s) => !s.joined);
  for (const s of own) {
    const [short, long] = HOURS[`${s.unit}s`], [low, high] = ends({ ...s, value: s.n }), last = lengths[lengths.length - 1], lo = s.doubt ? 0 : low * short, hi = high * long;
    if (s.joined && last) { last[0] += lo; last[1] += hi; last[2] += s.n * short; } else lengths.push([lo, hi, s.n * short]);
  }
  // Two weeks there and three more here are five. A power cut of one hour and then one of five: the longest counts, and both together may.
  // Unless the words tie them, two lengths may be two times or one that was said twice: each of them, and both together. What was said again is in no sum.
  const fresh = parts.filter((s) => !s.again), rest = fresh.slice(1), together = (/** @type {Reach[]} */ all) => /** @type {Reach} */ ([0, 1, 2].map((i) => all.reduce((sum, reach) => sum + reach[i], 0)));
  // "Insulin has 28 days, mine has been out 20": as long as the limit, and nobody says that it lay out so long.
  const summed = rest.length > 0 && lengths.length === parts.length && !parts.every((s) => s.ago) && (rest.some((s) => s.added || s.more || s.apart) || !fresh.some((s) => limit(s) && !s.lay));
  if (summed) {
    const sum = together(lengths.filter((_, i) => !parts[i].again));
    lengths = !rest.every((s) => s.added) ? [...lengths, sum] : adds || !parts.some((s) => s.apart) ? [sum] : [lengths.reduce((a, b) => (b[0] > a[0] ? b : a)), sum];
  }
  // It went out eight hours ago and came back five hours ago.
  const [first, last] = lengths;
  if (parts.length === 2 && parts[1].ended && parts[0].ago && !parts[0].ended && first && last && first[0] >= last[1]) lengths = [[first[0] - last[1], first[1] - last[0], first[2] - last[2]]];
  // From 8 to 1 is five hours or seventeen. A length that was typed as well says which.
  const alone = [...lengths], onTop = parts.length > 0 && parts.every((s) => s.more);
  // "1h toi 3h chieu, dung 2 tieng": so do two times of which the first may be night or day.
  if (periods.length === 1 && parts.length === 1 && !onTop && !parts[0].added && !parts[0].apart && lengths.length === 1 && periods[0].hours.length > 1) { const own = periods[0].hours.find(([lo, hi]) => Math.abs(lo - lengths[0][2]) < 0.2 && Math.abs(hi - lengths[0][2]) < 0.2); if (own) periods = [{ ...periods[0], hours: [own] }]; }
  lengths.push(...periods.flatMap(({ hours }) => {
    // "From 9 to 11, and then two more hours" are two and two.
    const fit = onTop ? [] : hours.filter(([lo, hi]) => lengths.some(([a, b]) => lo <= b + Math.max(0.5, b * 0.05) && hi >= a - Math.max(0.5, a * 0.05)));
    if (fit.length || !lengths.length) return (fit.length ? fit : hours).map(([lo, hi]) => /** @type {Reach} */ ([lo, hi, lo]));
    // "From 9 to 11, and again for three hours": together, if they say so. Else each of them, or both.
    // "Out from 6 to 4, so 22 hours": two readings of one.
    if (parts.every((s) => s.so || s.again)) return hours.map(([lo, hi]) => /** @type {Reach} */ ([lo, hi, lo]));
    const own = lengths.splice(0), both = hours.flatMap(([lo, hi]) => own.map(([a, b, n]) => /** @type {Reach} */ ([lo + a, hi + b, lo + n])));
    return parts.every((s) => s.more) ? both : [...own, ...hours.map(([lo, hi]) => /** @type {Reach} */ ([lo, hi, lo])), ...both];
  }));
  // From 8 to 11, and again from 1 to 3: each of them, or both, with what came on top.
  if (periods.length > 1 && !parts.every((s) => s.so || s.again)) lengths.push(together([...periods.map(({ hours }) => { const least = Math.min(...hours.map((h) => h[0])); return /** @type {Reach} */ ([least, Math.max(...hours.map((h) => h[1])), least]); }), ...alone.slice(-1)]));
  else if (periods.length > 1) lengths.push(together(periods.map(({ hours }) => /** @type {Reach} */ ([Math.min(...hours.map((h) => h[0])), Math.max(...hours.map((h) => h[1])), Math.min(...hours.map((h) => h[0]))]))));
  // "22 hours, not a full day yet": what they say it has not reached.
  for (const s of spans) if ((s.bound === "less" || s.bound === "most") && s.quoted === "maybe" && back(s)) {
    const most = s.n * HOURS[`${s.unit}s`][0] * (s.bound === "most" ? 1 : 1 - 1e-6);
    if (lengths.some(([lo]) => lo >= most)) lengths.push([0, most, most]); else lengths = lengths.map(([lo, hi, n]) => [lo, Math.min(hi, most), n]);
  }
  // "A month, about thirty days": two readings of one length that meet are both right where they meet.
  const both = /** @type {Reach} */ ([Math.max(...lengths.map((r) => r[0])), Math.min(...lengths.map((r) => r[1])), lengths[0]?.[2]]);
  if (lengths.length > 1 && !summed && !onTop && both[0] <= both[1] && !parts.some((s) => s.or)) lengths = [both];
  // When it was over says nothing about how long ago it began.
  const open = times.filter((t) => !t.ended && !t.period && !t.beside), vague = (/** @type {Time} */ t) => !t.on && t.hi - t.lo > 120, since = (/** @type {Time} */ t) => { const [lo, hi] = hoursSince(t, now); return /** @type {Reach} */ ([t.over ? 0 : lo, t.already ? Infinity : hi, lo]); };
  // "It went out Tuesday at ten. On Wednesday at half past seven the bulbs lit up": until then, and not until now.
  const over = times.filter((t) => t.ended && !t.period && !t.beside && !vague(t)), end = !adds && over.length === 1 && open.length === 1 ? hoursSince(over[0], now) : null;
  const until = (/** @type {Reach} */ [lo, hi, n]) => /** @type {Reach} */ (end && Number.isFinite(hi) && lo > end[1] ? [lo - end[1], hi - end[0], n - end[0]] : [lo, hi, n]);
  return { lengths, clocks: open.filter((t) => !vague(t)).map(since).map(until), days: open.filter(vague).map(since) };
}

/** The time they say it is, if they say one; else the clock. @param {Time[]} said @param {Date} now */
function moment(said, now) {
  let at = now;
  for (const t of said) {
    if (t.on) {
      // "Today is the 10th": of the month whose 10th is nearest.
      const on = (/** @type {number} */ month) => new Date(now.getFullYear(), month, /** @type {[number, number]} */ (t.on)[1], at.getHours(), at.getMinutes()), near = now.getMonth(), away = (/** @type {Date} */ d) => Math.abs(d.getTime() - now.getTime());
      at = t.on[0] > 0 ? on(t.on[0] - 1) : [on(near), on(near - 1), on(near + 1)].sort((x, y) => away(x) - away(y))[0];
    }
    else if (t.weekday !== null) at = new Date(at.getFullYear(), at.getMonth(), at.getDate() - ((at.getDay() - t.weekday + 7) % 7), at.getHours(), at.getMinutes());
    if (t.on || t.hi - t.lo > 120) continue;
    const set = (/** @type {number} */ m) => new Date(at.getFullYear(), at.getMonth(), at.getDate(), 0, m), [a, b] = [set(t.lo), set(t.lo + 720)];
    at = t.half && Math.abs(b.getTime() - at.getTime()) < Math.abs(a.getTime() - at.getTime()) ? b : a;
  }
  return at;
}

/** "Since Monday" is several days, "on Monday" is one. */
const SINCE = /\bsince\b|\bdesde\b|부터|이후|이래|[自從从]|以[來来]|(?<!\p{L})(?:từ|kể từ|с|со)(?!\p{L})/iu;

// ---- the limit check ---------------------------------------------------------------------------------------------

/** @typedef {"yes" | "no" | "maybe"} Met */
/** @typedef {{ value: number, unit: string, item?: (import("./hear.js").Amount & { parts?: import("./hear.js").Amount[] }) | null, span?: Span | null, items?: Claim["item"][] }} Claim  items: all that went into it */
/** @typedef {{ line: Line, met: Met, doubt?: boolean }} Judged  doubt: open for more than its length of time */

/** @param {number} n @param {string} from @param {string} to an ounce of weight is not an ounce of water */
const turn = (n, from, to) => (from === "oz" && measures(to) === "mass" ? convert(n / 16, "lb", to) : to === "oz" && measures(from) === "mass" ? (convert(n, from, "lb") ?? 0) * 16 : convert(n, from, to));

/** Between these nothing is rounded. */
const METRIC = /^(?:[km]?g|m?L)$/;
/** Does a value meet the line? Two units that round to the same printed number are a maybe. @param {Line} line @param {number} value @param {string} unit @param {string} [said] the unit it was said in @returns {Met} */
function meets(line, value, unit, said = unit) {
  const v = turn(value, unit, line.unit);
  if (v === null) return "maybe";
  const sign = line.dir === "at-most" ? -1 : 1, gap = tidy(sign * (v - line.amount));
  if (line.type === "cap" ? gap > 0 : gap >= 0) return "yes";
  if (said === line.unit || measures(said) === "time" || (METRIC.test(said) && METRIC.test(line.unit))) return "no";
  const slack = line.type === "cap" ? line.amount * 0.05 : Math.abs((turn(0.05, said, line.unit) ?? 0) - (turn(0, said, line.unit) ?? 0));
  return gap >= -slack ? "maybe" : "no";
}

/** The same for a number with words around it: certain only when both of its ends agree. @param {Line} line @param {Claim} claim @returns {Met} */
function reaches(line, { value, unit, item }) {
  const [a, b] = ends({ ...item, value }, unit, line.dir === "at-most").map((v) => meets(line, v, unit));
  return a === b && !item?.doubt ? a : "maybe";
}

/**
 * @param {Sheet} sheet @param {Args} args
 * @param {{ said: string | string[], now?: Date }} context said: what the person typed, or the question before and this one
 * @returns {Result}
 */
export function checkLimit(sheet, args, context) {
  // Some helpers fill in every field: amounts 1.5, is 1.5, was 0 or nothing. That is one number said twice, and no second reading.
  const alone = args.was && args.is ? 0 : args.was || args.is;
  if (alone && args.amounts?.some((a) => a?.amount === alone)) { const { was: _, is: __, ...rest } = args; args = rest; }
  if (args.was === 0 || args.is === 0) { const { was, is, ...rest } = args; args = { ...rest, ...(was && { was }), ...(is && { is }) }; }
  // A helper that counted, and left out what it counted: then what was typed is compared, as it is without a helper.
  if ((args.comes_to || args.but_they_said) && !args.amounts?.length && args.was === undefined && args.is === undefined && !args.since && !args.over) args = { ...typedArgs(sheet, args.what, context), comes_to: args.comes_to };
  /** @type {Set<object>} */ const used = new Set(), result = counted(sheet, args, context, used);
  if (result.ok && used.has(BY_CLOCK)) result.clock = true;
  if (result.ok && !result.passed && result.word !== "unsure") {
    const line = limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what);
    const share = line ? (turn(result.given.amount, result.given.unit, line.unit) ?? line.amount) / (line.amount || 1) : 1, said = onlyAsked(context.said, args.what, share);
    const sure = !!line && withinOriginal(said, line, result.given) && !stillWord({ ...context, said }, line, result.given) && !goneBefore(said, line, share), words = line ? uncalmPlaces(said, line.what, share).found : [];
    // held: nothing speaks against the number but words that code does not know, or that may change it. Those can be read once more (look.js).
    if (!line || !sure || words.length) return because({ ...result, ...(sure && !words.some(({ s, rank }) => rank === 2 || FIXED.has(s)) && { held: { word: /** @type {"under" | "notShort"} */ (result.word), unsure: result.unsure, then: result.then } }), word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null }, line, { ...context, said }, share);
  }
  // An older rule left it open and quoted nothing.
  if (result.ok && result.word === "unsure" && result.why === "number") { const line = limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what); return because(result, line, context, line ? (turn(result.given.amount, result.given.unit, line.unit) ?? line.amount) / (line.amount || 1) : 1); }
  return result.ok && result.word !== "unsure" && sideOf(sheet, args.what, result, args.comes_to) === "other" ? { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", disputed: true, then: null } : result;
}

/** "The fridge door is open, is the food okay?" and then "the power went out 2 hours ago": what the message before took away is still gone. Food and drink have their own rules for two messages.
 * @param {string | string[]} said @param {Line} line @param {number} share */
function goneBefore(said, line, share) {
  if (!Array.isArray(said) || said.length < 2 || ["drinks", "sodium", "acetaminophen", "weight"].includes(line.what ?? "")) return "";
  const { f, raw } = plain(said.slice(0, -1).join("; "));
  return gapIn(f, raw, line.what ?? "", [], { hours: measures(line.unit) === "time" ? convert(line.amount, line.unit, "hours") ?? 0 : 0, share });
}

/** The same letters and digits in what was typed: "1.6 lít" is "1,6 lít" there. Null when they are not there, or are all of it. @param {string} typed @param {string} words */
function asTyped(typed, words) {
  const only = (/** @type {string} */ s) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ""), wanted = only(words);
  let all = ""; /** @type {number[]} */ const from = [], /** @type {number[]} */ to = [];
  for (const { 0: piece, index } of typed.matchAll(/\P{M}\p{M}*/gsu)) { const same = only(piece); all += same; for (let i = 0; i < same.length; i++) { from.push(index); to.push(index + piece.length); } }
  const inWord = (/** @type {number} */ i, /** @type {number} */ j) => i > 0 && j < typed.length + 1 && /[a-zà-ỹа-яё0-9]/i.test(typed[i - 1] ?? "") && /[a-zà-ỹа-яё0-9]/i.test(typed[i] ?? "");
  let at = wanted && wanted !== all ? all.indexOf(wanted) : -1;
  for (; at >= 0; at = all.indexOf(wanted, at + 1)) if (!inWord(from[at], from[at]) && !inWord(to[at + wanted.length - 1], to[at + wanted.length - 1])) break;
  return at < 0 ? null : typed.slice(from[at], to[at + wanted.length - 1]);
}

/** The words that leave it open, as they were typed, so that the person can see why. No verdict changes here: it is open already. What an older rule has quoted stays.
 * First a drink or a medicine that the count left out, then a word that may change the amount, then a number that does not fit, a word nobody knows, and a number that no count used.
 * @param {Extract<Result, { ok: true }>} result @param {Line | undefined} line @param {{ said: string | string[], now?: Date }} context @param {number} share how much of the limit was counted @returns {Result} */
function because(result, line, context, share) {
  const { said } = context;
  if (!line || result.disputed) return result;
  // An older rule quotes the text as it was tidied up. What it means is looked up in the typed one; all of a message is no quotation, and nobody would be shown it.
  const old = result.because && [said].flat().map((one) => asTyped(String(one ?? ""), result.because ?? "")).findLast(Boolean);
  if (old) return { ...result, because: old };
  const text = Array.isArray(said) ? said.join("; ") : String(said ?? ""), back = text.length > 4200 ? null : whence(text);
  if (!back) return result;
  /** @type {{ at: number, end: number, rank: number }[]} */ const all = [];
  withinOriginal(said, line, result.given, all);
  const { found, edges } = uncalmPlaces(said, line.what, share), still = stillAt(context, line, result.given);
  if (still) all.push({ ...still, rank: 0 });
  all.push(...found.map((one) => ({ ...one, rank: one.rank && one.rank + 1 })));
  // Where the count lies past the limit, a word that nobody knows is not what keeps it open.
  const past = meets(line, result.given.amount, result.given.unit) === (line.dir === "less" ? "no" : "yes"), turns = Array.isArray(said) ? said : [text], begins = turns.map((_, i) => turns.slice(0, i).reduce((n, one) => n + one.length + 2, 0));
  const own = begins.length - 1, turnOf = (/** @type {number} */ at) => begins.findLastIndex((b) => b <= at), cuts = edges.map((i) => back.from[i]);
  const places = all.filter((one) => one.end > one.at && !(past && one.rank === 2)).map((one) => ({ rank: one.rank, at: back.from[one.at], end: back.to[one.end - 1] })).map((one) => ({ ...one, turn: turnOf(one.at) })).toSorted((a, b) => a.rank - b.rank || Number(b.turn === own) - Number(a.turn === own));
  for (const { at, end, turn: i } of places) {
    const piece = pieceAround(turns[i], at - begins[i], Math.min(end - begins[i], turns[i].length), cuts.map((n) => n - begins[i]));
    if (piece) return { ...result, because: turns[i].slice(...piece) };
  }
  return result;
}

/** Something they had, or that happened, told inside a question: "is it ok that he drank some tea?". Folded text. */
const HAS_HAD = /\b(?:had|has had|have had|drank|drunk|ate|eaten|took|taken|used|finished|got|went|was|were|been|gained|lost|left|again|more|too|also|another|same|both|rest)\b|[았었였했됐갔왔났렀겼졌셨]|드신|마신|먹은|더(?! ?필요)|(?<![어아여해워와줘려써])도 |또|다시|[了過过再又也還还]|\b(?:tom[eo]|bebi|bebio|comi|comio|(?:he|ha|hemos|han|habia) \w+(?:ado|ido|to|cho)|habia|otra|otro|mas|tambien|subi|subio|(?:da|moi) (?:uong|an)|(?:uong|an) them|roi|nua|cung|lai)\b|(?<![а-я])(?:вы?пил[аи]?|(?:съ|по)?ел[аи]?|был[аио]?|принял[аи]?|еще|тоже|снова|опять|набрал[аи]?|осталось)(?![а-я])/;
/** Somebody has it in the hand: "he is drinking beer right now, is that okay?" Folded text. */
const GOING_ON = /\b(?:is|are|am|he's|she's|i'm|they're) (?:still |now |already |just )?(?:drinking|having|eating|taking|sipping|holding)\b|(?:마시|드시|먹|잡수)(?:고|는) ?(?:있|계|중)|\b(?:esta|estan|estoy|estamos|anda) (?:tomando|bebiendo|comiendo)\b|(?:正在|在)[喝吃飲]|[喝吃]著|\bdang (?:uong|an|cam)\b|(?<![а-я])(?:пьет|пью|пьют|ест|едят)(?![а-я])(?= (?:сейчас|уже|пиво|вино|чай|кофе|суп))|(?<![а-я])сейчас (?:пьет|ест|пью)/;
/** A question before this one that told no amount and nothing that was had: "Can he eat grapefruit?" and then "He had 1 liter of water". Where this message names its own matter and its own amount, only its words are weighed.
 * Near the limit a drink or a dish that is asked about may be one that was had: "How about the gatorade?".
 * @param {string | string[]} said @param {string} what @param {number} share how much of the limit was counted @returns {string | string[]} */
function onlyAsked(said, what, share) {
  if (!Array.isArray(said) || said.length !== 2) return said;
  const before = original(said[0]), now = hear(said[1]);
  const going = GOING_ON.test(before.f) || (!["drinks", "sodium", "weight", "acetaminophen"].includes(what) && hear(said[0]).topics.some((id) => now.topics.includes(id) || (what === "power-out" && ["fridge", "freezer", "food"].includes(id)) || (what === "insulin-warm" && ["insulin", "insulin-temp"].includes(id))));
  return /[?？]\s*$/.test(said[0]) && !going && !before.amounts.length && !HAS_HAD.test(before.f) && !(share >= 0.8 && [DRINKS, FOODS].some((re) => before.f.search(re) >= 0)) && now.topics.includes(what) && now.amounts.concat(/** @type {any} */ (now.spans)).some((a) => a.unit) ? said[1] : said;
}

// The two counts share their rewrites. Neither can vouch for a number or a drink
// that disappeared before they both started. A third look may only withhold an answer.
/** @typedef {ReturnType<typeof original>["amounts"][number] & { size: number }} Mark */
const TOTAL_BEFORE = /(?:\b(?:in total|en total|total|altogether|all together|in all|tong cong|cong lai|that makes|which makes|that adds up to|adds up to|makes)\b(?: (?:was|is|of|la|son))?|(?<![a-z])(?:son|eso hace|eso son)|총(?:합|계)?|합쳐서|합치면|합하면|합계|總共|一共|合計|加起來|(?<![а-я])(?:итого|всего|в сумме|получается|выходит))(?: ?(?:today|hoy|hom nay|сегодня|오늘|今天)(?: la| son)?)?[\s,:=]*$/;
const TOTAL_AFTER = /^\s*(?:(?:in total|en total|total|altogether|in all|tong cong)\b|(?:итого|всего|в сумме)(?![а-я])|合計|總共|총합)/;
const MORE_FOOD = /\b(?:then|later|after|another|more|also|extra|plus|had|ate|drank|luego|despues|otro|otra|mas|ademas|tome|comi|bebi|roi|sau do|them|uong|an)\b|그리고|또|더 |추가|다음|마셨|먹었|還有|然後|又|再|另外|(?<![а-я])(?:потом|затем|еще|плюс|дополнительно|выпил|съел)/;
const NOT_TOTAL = /\b(?:not|no|without|excluding|except|minus|left|spilled|sin|menos|excepto|khong|tru|breakfast|lunch|dinner|desayuno|almuerzo|cena)\b|아니|빼고|제외|저녁|점심|아침|不|沒|扣|晚餐|午餐|早餐|(?<![а-я])(?:не|кроме|без|минус|ужин|обед|завтрак)/;
/** The total must be the last matching quantity, exactly the parts and exactly the amount shown.
 * @param {string} f @param {Mark[]} parts @param {number} shown */
function exactTotal(f, parts, shown) {
  if (parts.length < 3) return false;
  const last = parts[parts.length - 1], between = f.slice(parts[parts.length - 2].end, last.at);
  return last.size === shown && parts.every((p) => p.unit)
    && tidy(parts.slice(0, -1).reduce((sum, p) => sum + p.size, 0)) === last.size
    && (TOTAL_BEFORE.test(between) || TOTAL_AFTER.test(f.slice(last.end)))
    && !MORE_FOOD.test(between) && !NOT_TOTAL.test(between) && !newName(between.replace(TOTAL_BEFORE, "").split(/[,.;，。、；]/).pop() ?? "", f.slice(0, parts[parts.length - 2].end));
}
const BEFORE_A_SUM = /(?<![a-zа-я])(?:and|so|that(?:'?s| is| was)?|this|makes?|made|which|comes?|came|the|for|day|today|adds?|added|hoy|son|que|eso|esto|hace|son|dia|vay|nen|hom|nay|nhu|thi|la|va|это|вместе|сегодня|день|значит|получается)(?![a-zа-я])|그래서|오늘|그러면|그럼|다|所以|今天|這樣|全部|全天/g;
/** "Orange juice 500 ml, tea 700 ml, water in total 1200 ml": something named for the first time right before the total has that number for itself. @param {string} near @param {string} told */
const newName = (near, told) => (near.replace(BEFORE_A_SUM, " ").match(/[a-zа-я]{3,}|[가-힣]{2,}|[一-龥]{2}/g) ?? []).some((w) => !told.includes(w));

const REPLACED = /^(?:no,? wait|no,? sorry|i mean(?:t)?|sorry,? i meant|no,? espera|quise decir|아니,? ?(?:잠깐)?|아니고|정정|不對(?:等等)?|說錯了|a nham|y toi la|нет,? подожди|то есть|точнее)$/;
const REJECTED = /^(?:not|no|y no|а не|не|chu khong phai|khong phai|而不是|不是|말고)$/;
/** Only the adjacent value explicitly withdrawn can be left out. A question about yesterday
 * is never answered with today's count. @param {string} f @param {Mark[]} p @param {number} shown @param {boolean} daily */
function restated(f, p, shown, daily) {
  if (p.length < 2) return false;
  const join = (/** @type {number} */ i) => f.slice(p[i].end, p[i + 1].at).replace(/^[\s.,;:!?。]+|[\s.,;:!?。]+$/g, "").replace(/^(?:today|hoy|since yesterday|hom nay|сегодня),? /, "");
  if (p.length === 2 && ((REPLACED.test(join(0)) && p[1].size === shown)
    || (REJECTED.test(join(0)) && p[0].size === shown && !/^(?: ?(?:more|extra|another|plus|counting|mas|them)\b| ?(?:더|추가|이상|以上|以外))/.test(f.slice(p[1].end))))) return true;
  if (p.length === 3 && p[0].size === p[2].size && p[1].size === shown && REPLACED.test(join(0)) && REJECTED.test(join(1))) return true;
  if (!daily || !asksOfToday(f)) return false;
  const today = f.search(TODAY), yesterday = f.search(OTHER_DAY);
  return yesterday >= 0 && yesterday < p[0].at && p[0].at < today && p.some((a) => a.at > today)
    && !OTHER_DAY.test(f.slice(today)) && tidy(p.filter((a) => a.at > today).reduce((sum, a) => sum + a.size, 0)) === shown;
}

/** @param {string} what @param {number} n @param {string} fallback */
function bareUnit(what, n, fallback) {
  if (what === "drinks") return n < 10 ? "L" : "mL";
  if (what === "sodium") return n < 10 ? "g" : "mg";
  if (what === "boil-time") return "seconds";
  if (what === "insulin-temp") return n < 60 ? "C" : "F";
  return fallback;
}

const PILLS_BEHIND = /^ ?(?:(?:of|de) )?(?:(?:his|her|my|the|sus|mis|water|heart|white|little|small|blood pressure|vien|thuoc) )*(?:pills?|tablets?|capsules?|pastillas?|tabletas?|capsulas?|(?:vien )?(?:thuoc|loi tieu)|таблет[а-я]*)\b|^ ?(?:таблет|капсул)|^ ?(?:알|정)(?![가-힣]*[리])|^ ?[顆粒片](?:[^,，。]{0,4}[藥劑])/;
const LESS_THAN = /(?:\b(?:less than|under|below|menos de|chua (?:toi|den|qua)|duoi|it hon)|(?<![а-я])(?:меньше|менее|не больше|не выше)|\bno (?:lleg[ao]|pas[ao]|super[ao])(?: (?:a|de))?|不到|未滿|少於|低於|[沒没]有?(?:到|超過|超过)) ?$/, NOT_YET = /^ ?(?:[가를은는도이] ?)?(?:도 )?(?:안|못) ?(?:넘|되|됐|돼)|^ ?(?:미만|이하|이내|아래)/;
/** "The generator is 10 feet from the door", and then the same sentence with 25: the second number is where it stands now. Only for what has to be far or long enough, and never added. @param {string[]} said */
function corrected(said) {
  const [a, b] = said.map((s) => { const { f, amounts } = original(s); return amounts.length === 1 && amounts[0].unit ? `${f.slice(0, amounts[0].at)}#${f.slice(amounts[0].end)}`.replace(/[\s.!?]+$/, "") : null; });
  return said.length === 2 && a !== null && a === b;
}
/** The only exit for an under or notShort result, including a helper's claim and both turns.
 * @param {string | string[]} said @param {Line} line @param {{ amount: number, unit: string }} given @param {{ at: number, end: number, rank: number }[]} [blame] gets the places that closed it: rank -1 what was left out of the count, 1 a number */
function withinOriginal(said, line, given, blame = []) {
  const no = (/** @type {{ at: number, end: number } | null | undefined} */ place, rank = 1) => { if (place) blame.push({ at: place.at, end: place.end, rank }); return false; };
  const text = Array.isArray(said) ? said.join("; ") : String(said ?? "");
  if (text.length > 4200) return false;
  if (line.dir === "less" && Array.isArray(said) && corrected(said)) return withinOriginal(said[1], line, given);
  const { f, amounts } = original(text), { what } = line;
  const daily = what === "drinks" || what === "sodium", adds = daily || what === "acetaminophen";
  const drugs = medicinesAt(f);
  if (adds || what === "weight") {
    if (alcoholLeft(f)) return no(alcoholAt(f), -1);
    const read = plain(text).f;
    if (f !== read) { const lost = drugs.find((d) => !read.includes(f.slice(d.at, d.end))) ?? lostWords(f, read); if (lost) return no(saidNone(f, lost.at) ? null : lost, -1); }
  }
  // Only an explicit quotation names the printed threshold. No use of “limit” elsewhere counts.
  const printed = /(?:\b(?:the sheet|the paper) says (?:no more than |at most |under |less than )?|\b(?:my limit|the limit|el limite|mi limite) (?:is|es|de) |한도(?:는|가)? ?|上限(?:是|為)? ?|gioi han la |лимит (?:это )?)$/;
  // The 5 of "thứ năm", Thursday, is no gain.
  // The 31 of "since December 31" is no length of time. The count goes by the day it names.
  const dates = what === "power-out" || what === "insulin-warm" || what === "weight" ? hear(text).times.flatMap((t) => ((what === "weight" ? t.weekday !== null : t.on) && t.at !== undefined && f.startsWith(t.text, t.at) ? [[t.at, t.at + t.text.length]] : [])) : [];
  const parts = /** @type {Mark[]} */ ([]);
  for (const a of amounts) {
    if (dates.some(([at, end]) => a.at >= at && a.at < end)) continue;
    // "3 vasos de 250 ml cada uno": each one, and not one liter.
    if (adds && a.value === 1 && !a.unit && /\bcada $/.test(f.slice(0, a.at))) continue;
    // "Her two water pills": a number of pills is no number of cups or grams.
    if (what !== "acetaminophen" && adds && (!a.unit || a.unit === "count") && a.value <= 12 && PILLS_BEHIND.test(f.slice(a.end))) continue;
    // "The doctor said I can have 2 liters a day": as much as the limit, and only allowed.
    const least = LESS_THAN.test(f.slice(Math.max(0, a.at - 24), a.at)) || NOT_YET.test(f.slice(a.end));
    // A printed tablet strength right beside its name has no part in the sodium count.
    if (what === "sodium" && a.unit === "mg" && drugs.some((d) =>
      (d.end <= a.at && /^ *$/.test(f.slice(d.end, a.at))) ||
      (a.end <= d.at && /^ *(?:(?:of|de) )?$/.test(f.slice(a.end, d.at))))) continue;
    let unit = a.unit;
    if (unit === "deg") {
      const response = Array.isArray(said) && said.length > 1 ? said[said.length - 1].trim() : "";
      unit = /^[fc]$/i.test(response) ? response.toUpperCase() : null;
    }
    if (what === "sodium" && /나트륨|염분/.test(f) && /(?:미리|밀리)$/.test(f.slice(a.at, a.end))) unit = "mg";
    if (!unit) unit = bareUnit(what, a.value, line.unit);
    if (unit === "months" && measures(line.unit) === "time") { parts.push({ ...a, size: convert(a.value * 31, "days", line.unit) ?? Infinity }); continue; }
    if (!suits(what, unit, line.unit)) continue;
    const size = turn(a.value, unit, line.unit);
    if (size === null || !Number.isFinite(size)) return no(a);
    if (size === line.amount && printed.test(f.slice(Math.max(0, a.at - 48), a.at))) continue;
    // "His pulse was 60, now it is under 50": where the line is passed on the way down, under it is over it.
    if (size === line.amount && ((line.dir !== "less" && line.dir !== "at-most" && least) || (adds && allowedBy(f, a.at, a.end)))) continue;
    if (what === "blood-pressure" && !a.unit && /\d{2,3}\s*(?:\/|over)\s*$/.test(f.slice(0, a.at))) continue;
    parts.push({ ...a, size });
  }
  const shown = turn(given.amount, given.unit, line.unit);
  if (shown === null) return false;
  // In a single unaltered reading the unit and number reached the comparison intact.
  // “Under 86 F” carries a bound; the figure alone would say just the opposite.
  if (!adds && what !== "weight" && parts.length === 1 && parts[0].size === shown && parts[0].unit && f === plain(text).f) return true;
  // Feet and inches, or minutes and seconds, can spell one reading in two parts.
  if (line.dir === "less" && parts.length === 2 && /^\s*$/.test(f.slice(parts[0].end, parts[1].at))
    && ((parts[0].unit === "feet" && parts[1].unit === "inches") || (parts[0].unit === "minutes" && parts[1].unit === "seconds"))
    && tidy(parts[0].size + parts[1].size) === shown && shown >= line.amount) return true;
  if (adds) {
    if (what === "drinks" && Array.isArray(said) && said.length > 1 && !ONTOP.test(said[said.length - 1])) {
      const own = original(said.slice(0, -1).join("; ")).f.length, sized = (/** @type {{ unit: string | null }} */ p) => !!p.unit && p.unit !== "cups" && p.unit !== "count", size = parts.filter((p) => p.at >= own && sized(p)), cups = amounts.find((a) => a.at < own && (a.unit === "cups" || a.unit === "count") && a.value >= 2);
      if (cups && size.length === 1 && !parts.some((p) => p.at < own && sized(p)) && tidy(cups.value * size[0].size) > line.amount) return no(size[0]);
    }
    if (tidy(parts.reduce((sum, p) => sum + p.size, 0)) <= line.amount) return true;
    const many = amounts.find((a) => a.unit === "count"); if (many) return no(many);
    // The first number that is one too many.
    let sum = 0; return exactTotal(f, parts, shown) || restated(f, parts, shown, daily) || no(parts.find((p) => (sum = tidy(sum + p.size)) > Math.min(shown, line.amount)));
  }
  // A weight on the scale is not a gain. Test the change between readings, and
  // separately every gain they wrote down. Never add temperatures, times or distances.
  if (what === "weight") {
    const body = parts.filter((p) => (convert(p.size, line.unit, "kg") ?? 0) >= 25 || (!p.unit && p.value >= 35));
    if (body.length > 1) {
      const weights = body.map((p) => p.unit ? p.size : turn(p.value, given.unit, line.unit) ?? Infinity);
      if (tidy(Math.max(...weights) - Math.min(...weights)) >= line.amount) return no(body[body.length - 1]);
      // Across two scales a rounded conversion can land on the other side of the line.
      if (body.some((p) => p.unit === "kg") && body.some((p) => p.unit === "lb")) {
        const pounds = body.map((p) => p.unit === "kg" ? p.value * 2.2 : p.value);
        if ((convert(Math.max(...pounds) - Math.min(...pounds), "lb", line.unit) ?? Infinity) >= line.amount) return no(body[body.length - 1]);
      }
    }
    const changes = parts.filter((p) => !body.includes(p));
    return changes.every((p) => p.size < line.amount) || restated(f, changes, shown, false) || no(changes.find((p) => p.size >= line.amount));
  }
  const safe = (/** @type {Mark} */ p) => line.dir === "less" ? p.size >= line.amount
    : line.dir === "at-most" ? p.size > line.amount : line.type === "cap" ? p.size <= line.amount : p.size < line.amount;
  if (parts.every(safe)) return true;
  if (what === "generator-distance") return (parts.length === 2 && safe(parts[1]) && parts[1].size === shown && confirmedMove(f, parts)) || no(parts.find((p) => !safe(p)));
  return restated(f, parts, shown, false) || no(parts.find((p) => !safe(p)));
}

/** "900 mg at breakfast and dinner", "two pounds a day": code can tell what is wrong with these, and nobody needs to read them again. Nor where a number stands that no count used. */
const FIXED = new Set(["two meals", "a day"]);
/** The last word before "not over": every word that no count used has to be one that changes nothing (calm.js). @param {string | string[]} said @param {string} what @param {number} [share] how much of the limit was counted @returns {string} the word that may change it, or "" */
export const uncalmWord = (said, what, share = 0) => uncalmPlaces(said, what, share).found[0]?.s ?? "";
/** The same with every such word, and where it stands. @param {string | string[]} said @param {string} what @param {number} share */
function uncalmPlaces(said, what, share) {
  const text = Array.isArray(said) ? said.join("; ") : String(said ?? ""), { raw, f, amounts } = original(text);
  // "The generator was 10 feet from the door, then we moved it to 26 feet": confirmedMove() has read all of it but the beginning.
  const far = what === "generator-distance" ? amounts.filter((a) => a.unit && measures(a.unit) === "length") : [];
  if (far.length === 2 && confirmedMove(f, far)) { const head = `${f.slice(0, far[0].end)}`; return uncalmAll(raw.slice(0, far[0].end), head, what, [far[0]], hear(head), [], share); }
  // "Don't count the soup again": notTwice() takes that out before anything is counted, and says so by leaving a gap.
  const less = notTwice(raw); let at = 0, end = 0;
  while (at < less.length && less[at] === raw[at]) at++;
  while (end < less.length - at && less[less.length - 1 - end] === raw[raw.length - 1 - end]) end++;
  return uncalmAll(raw, f, what, amounts, hear(text), less.length < raw.length && /^[\s,.]*$/.test(less.slice(at, less.length - end)) ? [[at, raw.length - end]] : [], share);
}

/** @type {(...all: Parameters<typeof stillAt>) => string} */
export const stillWord = (context, line, given) => stillAt(context, line, given)?.s ?? "";
/** Words that are all known, beside a number that is not the one they mean: "300 ml over", 2리터 하고 조금, "back since 3 hours". @param {{ said: string | string[], now?: Date }} context @param {Line} line @param {{ amount: number, unit: string }} given */
function stillAt({ said, now }, line, given) {
  const text = Array.isArray(said) ? said.join("; ") : String(said ?? ""), { raw, f, amounts } = original(text), size = turn(given.amount, given.unit, line.unit) ?? line.amount;
  return stillOpen(raw, f, line.what, amounts, hear(text), { share: line.amount ? size / line.amount : 1, most: line.dir !== "less" && line.what !== "boil-time", given, hours: measures(line.unit) === "time" ? convert(size, line.unit, "hours") : null, suits: (m) => !!m.unit && suits(line.what, m.unit, line.unit), minutes: now ? now.getHours() * 60 + now.getMinutes() : null });
}

/** Behind a pack: what is in it, and how much. Folded text. */
const ITS_SIZE = /^(?: (?:of|de|del) [a-z]+(?: (?:de )?[a-z]+)?)?,? ?\(?\d+ ?(?:ml|cc|мл|毫升|밀리|미리)/;
const ONE_DISH = /한 ?(?:그릇|대접|접시|공기)|(?<![一-龥\d])[一1](?:大|小)?[碗盤碟]|\bmot (?:to|bat|chen|dia)\b|\b(?:a|one) (?:\w+ )?(?:bowl|plate)\b|\bun (?:plato|tazon)\b|(?<![а-я])одн[ау] тарелк/;
const EATS_IT = /먹[어었을으]|드[셔셨시]|마[셔셨]|[可能]以?[吃喝]|[吃喝]了|\b(?:an|uong)\b|\b(?:eat|ate|had|have)\b|\b(?:com|tom)[a-z]{1,4}\b|(?<![а-я])(?:съе|есть|ел)/;
/** "A bowl of soup with 800 mg, may I eat it?": what one bowl has in it is what they eat, where one bowl is all that was told. A packet or a can is not a dish, its label speaks of servings.
 * @param {string} f @param {{ amounts: any[] }} h @param {string} what */
const oneDish = (f, h, what) => what === "sodium" && ONE_DISH.test(f) && EATS_IT.test(f) && h.amounts.filter((a) => a.unit && a.unit !== "count" && a.unit !== "cups").length === 1 && h.amounts.every((a) => (a.unit && a.unit !== "count" && a.unit !== "cups") || a.value === 1);

/** Catch words removed before gapIn sees them. @param {string} f @param {string} read @returns {{ at: number, end: number } | null} */
function lostWords(f, read) {
  for (const pattern of [DRINKS, DRINKS_VI, /\b(?:medicines?|pills?|tablets?|medicamentos?|pastillas?|thuoc)\b|약물|아침약|저녁약|藥|таблет[а-я]*/g]) {
    const before = [...f.matchAll(pattern)], after = [...(read.match(pattern) ?? [])], lost = before.find((w) => !after.includes(w[0])) ?? (before.length > after.length ? before[before.length - 1] : null);
    if (lost) return { at: lost.index, end: lost.index + lost[0].length };
  }
  return null;
}

/** In `used` when the length was taken up to now. The helper does not know what time it is, so its count says nothing then. */
const BY_CLOCK = {};
/**
 * A helper says neither "over" nor "not over". It may count for itself, and all it can do with that is disagree: when its own count lies on the other side of the line, the answer stays open.
 * 1,500 L for 1,500 mL is a slip of the pen, but "not over" at 2 lb and a count of 2 kg are two counts. The limit said back is no count, unless reaching it is what breaks the line.
 * @param {Sheet} sheet @param {string} what @param {{ line: number, given: { amount: number, unit: string }, passed: boolean, clock?: true }} result @param {Args["comes_to"]} own
 * @returns {"equal" | "same" | "other" | null} equal: the number that was compared. same: another one on the same side. null when it says nothing
 */
export function sideOf(sheet, what, { line: n, given, passed, clock }, own) {
  const amount = Number(own?.amount), unit = unitOf(String(own?.unit ?? "")), lines = limitsOf(sheet).filter((l) => l.what === what), line = lines.find((l) => l.n === n);
  // Not boiled at all, and no step away from the door, are counts, and so are a cold night and weight that was lost. Anywhere else a zero is an empty box.
  const below = what === "insulin-temp" || what === "weight";
  if (clock || !line || !unit || typeof (own?.amount ?? "") === "object" || String(own?.amount ?? "").trim() === "" || !Number.isFinite(amount) || (!below && (amount < 0 || (amount === 0 && line.dir !== "less")))) return null;
  const near = (/** @type {number | null} */ a, /** @type {number} */ b) => a !== null && Math.abs(a - b) <= Math.abs(b) * 0.01;
  const as = turn(amount, unit, given.unit), apart = as === null || !amount ? 0 : Math.max(as / amount, amount / as), size = Math.abs(turn(amount, unit, line.unit) ?? 0) / line.amount;
  // Nobody drinks 1,500 liters. But 3 g where 3 mg was typed may be what they meant.
  if (near(as, given.amount) || (near(amount, given.amount) && (passed || (apart > 900 && (size > 20 || size < 0.05))))) return "equal";
  const met = ASKED.has(what) ? holds(line, [{ value: amount, unit }], unit) : meets(line, amount, unit);
  if (turn(amount, unit, line.unit) === null || met === "maybe") return null;
  return (met === "yes") === passed ? "same" : passed && lines.some((l) => near(turn(amount, unit, l.unit), l.amount)) ? null : "other";
}

/** What two counts of the typed words come to. @param {Sheet} sheet @param {Args} args @param {{ said: string | string[], now?: Date }} context @param {Set<object>} used @returns {Result} */
function counted(sheet, args, context, used) {
  const result = compare(sheet, args, context, used);
  if (!result.ok) return result;
  // It never boiled, it stands in the kitchen: that is told in words, and no number can take it back.
  if (result.passed && result.given.amount === 0 && [...used].some((u) => /** @type {any} */ (u).untold)) return result;
  const unsettled = /** @returns {Result} */ () => ({ ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null });
  if (args.what === "weight" && result.word === "under" && twoWeeks(listen(context.said, "weight").last, sheet, true)) return unsettled();
  if (result.passed && args.what === "weight" && scaleSaidBroken(plain(listen(context.said, "weight").last.typed))) return unsettled();
  if (result.passed && args.what === "insulin-warm" && keptCold(listen(context.said, "insulin-warm").last)) return unsettled();
  if (args.what === "weight" && result.word === "under" && wentUpBefore(listen(context.said, "weight").last, result.given, sheet)) return unsettled();
  if (args.what === "weight" && result.word === "under" && dayByDay(listen(context.said, "weight").last)) return unsettled();
  if (args.what === "weight" && result.word === "under" && upToday(listen(context.said, "weight").last, sheet)) return unsettled();
  if (result.word === "under" && ["sodium", "drinks"].includes(args.what) && eveningsOwn(listen(context.said, args.what).last, args.what, result, limitsOf(sheet))) return unsettled();
  if (result.passed && ["sodium", "drinks"].includes(args.what) && ambiguousRest(plain(listen(context.said, args.what).last.typed).f, result.limit)) return unsettled();
  if (result.passed && args.what === "weight" && twoWeeks(listen(context.said, "weight").last, sheet)) return unsettled();
  if (["over", "short"].includes(result.word) && lessened(args.what, context.said, result, /** @type {Line} */ (limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what)))) return { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null };
  if (result.passed && args.what === "power-out" && used.has(BY_CLOCK)) { const { last } = listen(context.said, args.what); if (!last.times.some((t) => t.ended) && backSometime(plain(last.typed).f)) return { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null }; }
  // Two times of the day, and the second one is not said of a person: it may be when the power came back, in words that nobody foresaw.
  if (result.passed && args.what === "power-out" && used.has(BY_CLOCK)) {
    const { last } = listen(context.said, args.what), { f } = plain(last.typed), now = moment(last.now, context.now ?? new Date()), [a, b, more] = last.times.filter((t) => !t.ended && !t.period && !t.beside && !t.on && t.weekday === null && t.hi === t.lo && !last.now.includes(t)).sort((x, y) => /** @type {number} */ (x.at) - /** @type {number} */ (y.at));
    const line = limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what), gap = a && b ? hoursSince(a, now)[0] - hoursSince(b, now)[0] : 0;
    if (b && !more && line && gap > 0 && meets(line, gap, "hours") === "no" && !SOMEBODY.test(clauseOf(f, /** @type {number} */ (b.at), /** @type {number} */ (b.at) + b.text.length))) return { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null };
  }
  // "Over" stands when every number that was counted does. The second count says whether a word takes one of them back.
  if (result.passed) {
    const said = listen(context.said, args.what), line = limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what), theirs = args.what === "weight" ? otherScale(sheet, said, used, true, moment(said.last.now, context.now ?? new Date())) : "";
    if (theirs) return { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", because: theirs, then: null };
    return line && doubted(said, used, line, result.given) ? { ...result, passed: false, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", then: null } : result;
  }
  const heard = listen(context.said, args.what), onTop = result.word === "unsure" && heard.texts.length > 1 && heard.last.amounts.some((a) => a.open && !a.aside);
  if (!["under", "notShort"].includes(result.word) && !onTop) return result;
  const unsure = (/** @type {boolean | string | null | undefined} */ because = null) => /** @type {Result} */ ({ ...result, word: "unsure", unsure: [...new Set([result.line, ...result.unsure])], why: "number", ...(typeof because === "string" && { because }) });
  // "I had 1.5 liters by noon." - "And 700 ml since then." The second is on top of the first.
  let /** @type {{ all: Result, taken: Set<object> } | null} */ both = null;
  if (heard.texts.length > 1 && !used.has(JOINED)) {
    const turns = heard.texts.map((h) => h.typed), said = continued(turns, args.what), one = hear(said), added = (/** @type {{ text: string, added?: string, quoted?: unknown }} */ item) => [...one.amounts, ...one.spans].some((b) => b.text === item.text && b.added === "clear" && !item.quoted), own = [...heard.last.amounts, ...heard.last.spans.filter((s) => !s.day)], told = ONTOP.test(heard.last.typed) || own.some(added);
    if (own.length && told) {
      const { what } = args, joined = listen(said, what), taken = new Set([JOINED]), whole = { what, ...(what === "weight" && joined.last.pair ? { was: joined.last.pair.was, is: joined.last.pair.is, unit: joined.last.pair.unit ?? undefined } : measures(limitsOf(sheet).find((l) => l.what === what)?.unit ?? "") !== "time" && { amounts: joined.last.amounts.filter((a) => a.unit && a.quoted !== true && !a.advice && !foreign(a, what) && suits(what, a.unit, result.limit.unit) && !(what === "weight" && (convert(a.value, a.unit, "kg") ?? 0) >= 25)).map((a) => ({ amount: a.value, unit: /** @type {string} */ (a.unit) })) }) }, all = compare(sheet, whole, { ...context, said }, taken);
      // "And two liters?" may be another question.
      if (all.ok && all.passed) {
        const over = limitsOf(sheet).find((l) => l.n === all.line && l.what === what);
        if (taken.has(BY_CLOCK)) used.add(BY_CLOCK);
        return (/[?？]\s*$/.test(heard.last.typed) && !TOOK.test(heard.last.typed)) || !over || lessened(what, said, all, over) || doubted(joined, taken, over, all.given) ? unsure() : all;
      }
      const on = all.ok && limitsOf(sheet).find((l) => l.n === all.line && l.what === what);
      if (all.ok && (all.word === "unsure" || (on && (open(joined, whole, all, taken, on) || differs(sheet, joined, what, taken, on, all.given, moment(joined.last.now, context.now ?? new Date())) || (what === "weight" && (suddenly(sheet, joined, all) || otherScale(sheet, joined, taken, false, moment(joined.last.now, context.now ?? new Date())))))))) return unsure();
      if (all.ok && onTop) return all;
      if (all.ok) both = { all, taken };
    }
  }
  if (onTop) return result;
  /** The sum of both, when there is one. */
  const together = () => { if (!both) return result; for (const one of both.taken) used.add(one); return both.all; };
  const line = limitsOf(sheet).find((l) => l.n === result.line && l.what === args.what);
  const held = line && (open(heard, args, result, used, line) || (args.what === "weight" && suddenly(sheet, heard, result)) || (args.what === "weight" && otherScale(sheet, heard, used, false, moment(heard.last.now, context.now ?? new Date()))));
  return !line || held || differs(sheet, heard, args.what, used, line, result.given, moment(heard.last.now, context.now ?? new Date())) ? unsure(held) : together();
}
/** A time of the day right before a total, with nothing between them. "By nine tonight" is another thing: that is up to then. Folded text. */
const TOTAL_THEN = /(?:\b(?:in the (?:morning|afternoon|evening)|at (?:night|noon|dinner|lunch|breakfast|supper)|(?:por|en|a) la (?:manana|tarde|noche)|al mediodia)|(?:아침|점심|저녁|밤|오전|오후)(?:에는?|엔|은)?|[早晚]上|中午|下午|\b(?:sang|trua|chieu|toi)|(?<![а-я])(?:утром|днем|вечером|ночью))(?: ?(?:i|had|drank|ate|tome|comi|bebi|uong|an|выпила?|съела?|喝了?|吃了?)(?![a-zа-я])){0,3} ?(?:a |un )?(?:total(?: of| de)?|en total|in total|총|합쳐서?|總共|一共|共|tong cong|всего|итого) ?\d/;
/** "800 in the morning, 600 at noon and in the evening a total of 1,400": the day's total, or that of the evening. It happens to be both, and nobody can tell. @param {ReturnType<typeof listen>["last"]} heard @param {string} what @param {{ given: { amount: number, unit: string }, limit: { amount: number, unit: string } }} result @param {Line[]} lines */
function eveningsOwn(heard, what, { given, limit }, lines) {
  if (!TOTAL_THEN.test(plain(heard.typed).f)) return false;
  const all = heard.amounts.filter((a) => a.unit && !a.aside && a.quoted !== true && !a.again && suits(what, a.unit, limit.unit)), sum = all.reduce((n, a) => n + (turn(a.value, /** @type {string} */ (a.unit), given.unit) ?? 0), 0);
  return all.length > 2 && lines.some((l) => l.what === what && meets(l, sum, given.unit) === "yes");
}
/** They say that the scale is broken or jumps about. What it showed is then no gain, and no peace of mind. "Could the scale be off?" is only a hope. Folded text. */
const BAD_SCALE = /\b(?:scale)\b[^.?!]{0,24}\b(?:broken|busted|not working|jumping|jumps|acting up|unreliable|wonky)\b|\b(?:bascula|balanza)\b[^.?!]{0,20}\b(?:descompuesta|mala|rota|no sirve|loca)\b|(?:체중계|저울)[^.?!]{0,10}(?:고장|이상|오락가락|들쭉)|(?:體重計|磅秤)[^,，。?!]{0,6}(?:壞|不準|亂跳|故障)|\bcan\b[^.?!,]{0,12}\b(?:hong|hu|bi lech|chap chon)\b|(?<![а-я])вес[ыо][^.?!]{0,16}(?:сломан|сломал|врут|барахл|скачут)/g;
/** "The scale is not broken": a "no" between the scale and the word, or behind it in Korean. "Not working" and "no sirve" are no such "no". */
const NOT_BROKEN = /\b(?:not|never|no|khong|chua)\b(?! (?:working|sirve))|n't\b(?! working)|[沒没](?!準)|不(?!準)|(?<![а-я])не(?![а-я])/, NOT_BROKEN_AFTER = /^ ?(?:이 ?|은 ?|도 ?)?(?:없|안 ?(?:났|난|나)|(?:난|한|있는)? ?(?:것|건|거|게)[은는이도]? ?(?:아니|아닐))/;
/** @param {{ f: string, raw: string }} text */
const scaleSaidBroken = ({ f, raw }) => !SAME_ON_ANOTHER.test(f) && [...f.matchAll(BAD_SCALE)].some((m) => {
  // 이상 after the unit means “at least”. Vietnamese cần means “need”, not cân, a scale.
  if (/\d ?(?:파운드|킬로(?:그램)?|키로|lb|kg) ?이상$/.test(m[0]) || /^cần /.test(raw.slice(m.index))) return false;
  const end = m.index + m[0].length, front = /[^.?!。？！¿]*$/.exec(f.slice(0, m.index))?.[0] ?? "", back = f.slice(end), mark = /[.?!。？！]|$/.exec(back)?.[0] ?? "";
  return !NOT_BROKEN.test(m[0]) && !NOT_BROKEN_AFTER.test(back) && !/^[?？]$/.test(mark) && !ONLY_A_GUESS.test(front) && !A_GUESS_AFTER.test(back);
});
/** Somebody thought so at first, somebody else says so, or it is only asked: "at first I thought the scale was broken", "my daughter says", 고장인가. */
const ONLY_A_GUESS = /\b(?:maybe|could|might|if|not|isn't|doubt|thought|think|guess|suspect|wonder|hope|first|says?|said|told|claims?|probably|perhaps)\b|\b(?:sera|quiza|tal vez|si|no|pens\w+|crei\w*|creo|dic\w+|dijo|segun|principio|primero|parece|a lo mejor)\b|혹시|처음|如果|是不是|以為|覺得|懷疑|一開始|原本|本來|說|會不會|可能|\b(?:neu|hay la|khong|tuong|nghi|noi|bao|ban dau|luc dau|chac|co le|hay)\b|(?<![а-я])(?:может|если|не|дума[а-я]+|подума[а-я]+|говор[а-я]+|сказал[аи]?|сначала|кажется|наверно[е]?|вдруг|решил[аи]?)(?![а-я])/;
const A_GUESS_AFTER = /^ ?(?:이|난|났|이라|인|한)? ?(?:줄|이?래|이?라[고며는]|다고|인가|일까|인지|나 ?(?:싶|봐|요|$)|ㄴ가|건가|은가|났나)|^(?:了)?(?:嗎|吧|呢)/;
/** Another scale says the same, or this one was tried once more and was right. */
const SAME_ON_ANOTHER = /\b(?:the same|same thing|it was (?:fine|right|ok|okay|correct)|works fine)\b|\b(?:lo mismo|igual|la misma|funciona bien|estaba bien)\b|똑같|같은 ?(?:숫자|결과|값)|마찬가지|정상|一樣|也是|正常|沒問題|\b(?:y vay|y chang|giong|cung vay|nhu vay|van dung)\b|(?<![а-я])(?:то же|та же|такая же|столько же|исправн[а-я]+|в порядке)(?![а-я])/;
const IN_FRIDGE = /\b(?:in|inside) (?:the |my |our )?(?:fridge|refrigerator)\b|\ben (?:el |la |mi )?(?:refri\w*|nevera|heladera|frigorifico)\b|냉장고(?: ?안)?에(?!서)|在?冰箱(?:裡|內|裏)|放(?:在)?冰箱|\btrong tu lanh\b|(?<![а-я])в холодильнике/;
const OUT_OF_IT = /\bout\b|outside|\bsat\b|counter|\broom\b|table|drawer|\bfuera\b|\bafuera\b|\bsaqu|\bmesa\b|\bcuarto\b|밖|꺼내|꺼냈|상온|실온|식탁|서랍|외|拿出|取出|外|室溫|桌|抽屜|\bngoai\b|\blay ra\b|\bban\b|\bphong\b|(?<![а-я])вне|(?<![а-я])не в холод|вынул|достал|стол|комнат|тепл/;
/** It was not in there, or it should have been: "I forgot to put it in the fridge". Folded text. */
const NOT_IN_IT = /\b(?:not|never|forgot\w*|should|supposed|instead|without|before|until|if)\b|n't\b|\b(?:no|nunca|sin|olvid\w+|deberia|debia|tenia que|antes|si)\b|(?:안|못) ?(?:넣|들어|뒀|두)|깜빡|깜박|잊|까먹|넣지|넣었어야|있어야|없|말고|忘|沒|没|不|應該|本來|\b(?:quen|khong|chua|dang le|phai|neu)\b|(?<![а-я])(?:не|забы[а-я]+|долж[а-я]+|надо|если|вместо)(?![а-я])/;
/** Forty days in the refrigerator are none of the days that it may lie outside. @param {ReturnType<typeof listen>["last"]} heard */
function keptCold(heard) {
  const { f } = plain(heard.typed);
  if (!IN_FRIDGE.test(f) || OUT_OF_IT.test(f) || NOT_IN_IT.test(f) || heard.topics.includes("power-out")) return false;
  // “In my bag for 35 days, now in the fridge” dates the bag, not the refrigerator.
  const spans = heard.spans.filter((s) => !s.day && !s.aside && s.at !== undefined);
  return spans.length > 0 && spans.every((s) => {
    const at = /** @type {number} */ (s.at);
    const clause = clauseOf(f, at, at + s.text.length);
    // A trailing duration can finish the preceding storage clause: “since spring, already 40 days”.
    const prefix = f.slice(0, at), location = /[,，] *(?:already|уже|ya|벌써|已經|da) *$/.test(prefix)
      ? prefix.split(/[;.!?。！？]/).at(-1) ?? clause : clause;
    return IN_FRIDGE.test(location) && !/\b(?:purse|bag|car|cabinet|bathroom|pocket|backpack)\b/.test(location);
  });
}
/** "Two servings of 480, plus the rest gave me 1,400 for the day": with the two servings in it, or without. Folded text. */
const REST_OF_DAY = /(?:\blo demas\b|\bel resto\b|\beverything else\b|\bthe rest\b|나머지|其他|其它|剩下的|\bphan con lai\b|(?<![а-я])остальн)[^.?!\d]{0,24}\d[\d.]* ?(?:mg|ml|l|мг|мл|л|毫克|毫升|公升|밀리그램|리터)[^.?!]{0,8}(?:\ben (?:todo )?el dia\b|\bfor the (?:whole )?day\b|하루|整天|一天|\bca ngay\b|за (?:весь )?день)/;

/** Adding the other meals or including them makes no difference if the rest alone is over.
 * @param {string} f @param {{ amount: number, unit: string }} limit */
function ambiguousRest(f, limit) {
  const words = REST_OF_DAY.exec(f)?.[0];
  if (!words) return false;
  const rest = original(words).amounts.find((a) => a.unit && measures(a.unit) === measures(limit.unit));
  return !rest?.unit || (convert(rest.value, rest.unit, limit.unit) ?? 0) <= limit.amount;
}
/** Up 3 lb yesterday and down 1 lb today. The one that was compared is not the one that breaks a line, and the message has both. @param {ReturnType<typeof listen>["last"]} heard @param {{ amount: number, unit: string }} given @param {Sheet} sheet */
function wentUpBefore(heard, given, sheet) {
  const { f } = plain(heard.typed);
  return !heard.pair && WENT_DOWN.test(f) && heard.amounts.some((a) => a.at !== undefined && !a.aside && a.quoted !== true && !a.again && !a.advice && !a.rate && a.unit && measures(a.unit) === "mass" && (convert(a.value, a.unit, "kg") ?? 0) < 25 && Math.abs((convert(a.value, a.unit, given.unit) ?? 0) - given.amount) > 0.01 && WENT_UP.test(clauseOf(f, a.at, a.at + a.text.length)) && !WENT_DOWN.test(clauseOf(f, a.at, a.at + a.text.length)) && limitsOf(sheet).some((l) => l.what === "weight" && l.dir === "up" && meets(l, a.value, /** @type {string} */ (a.unit)) === "yes"));
}
/** "Monday up 0.6 kg, Tuesday 0.5, Wednesday 0.7, Thursday 0.6": a small one for each day, and nobody added them up. @param {ReturnType<typeof listen>["last"]} heard */
function dayByDay(heard) {
  const { f } = plain(heard.typed);
  return new Set(f.match(WEEKDAY)).size >= 3 && (f.match(/(?<![\d.,:])\d(?:[.,]\d+)?(?![\d:])/g)?.length ?? 0) >= 3;
}
const WEEKDAY = /\b(?:mon|tue|tues|wed|wednes|thu|thur|thurs|fri|sat|satur|sun)(?:day)?\b|\b(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b|[월화수목금토일]요일|(?:星期|禮拜|[週周])[一二三四五六日天]|\bthu (?:hai|ba|tu|nam|sau|bay)\b|\bchu nhat\b|(?<![а-я])(?:понедельник|вторник|сред[ау]|четверг|пятниц[ау]|суббот[ау]|воскресенье)/g;
/** "Monday 184, Wednesday 181, yesterday 181, today I'm up 3": what came on in this one day has a line of its own, whatever the old weights come to. @param {ReturnType<typeof listen>["last"]} heard @param {Sheet} sheet */
function upToday(heard, sheet) {
  const { f } = plain(heard.typed), kg = (/** @type {{ value: number, unit?: string | null }} */ a) => (a.unit && measures(a.unit) === "mass" ? convert(a.value, a.unit, "kg") ?? 0 : a.unit ? 0 : a.value), day = limitsOf(sheet).filter((l) => l.what === "weight" && l.dir === "up" && l.span?.unit === "day");
  return heard.amounts.some((a) => {
    if (a.at === undefined || a.aside || a.quoted === true || a.again || a.advice || a.rate || !a.unit || measures(a.unit) !== "mass" || kg(a) >= 25 || !day.some((l) => meets(l, a.value, /** @type {string} */ (a.unit)) === "yes")) return false;
    const own = clauseOf(f, a.at, a.at + a.text.length);
    return (TODAY.test(own) || IN_A_DAY.test(own)) && (WENT_UP.test(own) || /\bplus\b|плюс/.test(own)) && !WENT_DOWN.test(own) && !heard.amounts.some((b) => b !== a && kg(b) >= 25 && own.includes(b.text));
  });
}
/** Said of a loss. Folded text. */
const WENT_DOWN = /\b(?:down|lost|dropped|lighter)\b|\b(?:baje|bajo|perdi|perdio)\b|빠[졌진지]|줄[었어]|내려|[掉瘦降]|減|輕了|少了|\b(?:xuong|sut|giam)\b|похуд|сброс|потерял|меньше|минус/;
const LAST_WEEK = /\blast week\b|\bsemana pasada\b|지난 ?주|저번 ?주|上個?(?:[週周]|禮拜|星期)|\btuan (?:truoc|qua)\b|прошлой неделе/;
/** "Up 2 lb since yesterday and another 4 lb last week": no day had all six, and the seven days that did are not surely the same. @param {ReturnType<typeof listen>["last"]} heard @param {Sheet} sheet @param {boolean} [both] whether the two together have to break a line */
function twoWeeks(heard, sheet, both = false) {
  const { f } = plain(heard.typed), gains = heard.amounts.filter((a) => a.at !== undefined && !a.aside && a.quoted !== true && !a.again && a.unit && measures(a.unit) === "mass" && (convert(a.value, a.unit, "kg") ?? 0) < 25);
  if (gains.length !== 2 || heard.pair) return false;
  const own = gains.map((a) => clauseOf(f, /** @type {number} */ (a.at), /** @type {number} */ (a.at) + a.text.length)), day = own.findIndex((c) => IN_A_DAY.test(c) && !LAST_WEEK.test(c)), week = own.findIndex((c) => LAST_WEEK.test(c) && !IN_A_DAY.test(c));
  if (both && !limitsOf(sheet).some((l) => l.what === "weight" && l.dir === "up" && l.span?.unit !== "day" && meets(l, gains.reduce((all, a) => all + (convert(a.value, /** @type {string} */ (a.unit), "kg") ?? 0), 0), "kg") === "yes")) return false;
  return day >= 0 && week >= 0 && !limitsOf(sheet).some((l) => l.what === "weight" && l.dir === "up" && meets(l, gains[l.span?.unit === "day" ? day : week].value, /** @type {string} */ (gains[l.span?.unit === "day" ? day : week].unit)) === "yes");
}
/** "Two kilos more than last week, and until yesterday it was all the same": it came in a single day, and that has a line of its own. @param {Sheet} sheet @param {ReturnType<typeof listen>} heard @param {Result & { ok: true }} result @returns {string} */
function suddenly(sheet, heard, { given }) {
  if ((given.days ?? 7) < 2 || !limitsOf(sheet).some((l) => l.what === "weight" && meets(l, given.amount, given.unit) === "yes")) return "";
  const { raw, f } = plain(heard.last.typed), m = ALL_AT_ONCE.map((re) => re.exec(f)).find(Boolean);
  return m ? wordsAt(raw, m.index, m.index + m[0].length) : "";
}
/** What a person does or sees at that time, or that it is still so. Folded text. */
const SOMEBODY = /손전등|촛불|랜턴|후레[쉬시]|양초|발전기|flashlight|lantern|candle|generator|batter|\bradio|linterna|\bvela|generador|手電|蠟燭|發電機|電池|den pin|\bnen\b|may phat|фонар|свеч|генератор|батаре|\b(?:i|we|he|she|they|you|i'm|we're|(?:my|our|his|her) [a-z]+)\b|\b(?:still|yet|now|check|open|put|took|mov|add|pour|call|text|notic|saw|look|fed|feed|cook|eat|ate|dinner|lunch|asleep|bed)[a-z]*\b|\b(?:abri|puse|revis|chequ|meti|saqu|llam|fui|llegue|cen|com[ií]|todavia|aun|sigue|ahora)[a-z]*\b|열었|열어|확인|봤|보니|넣|옮|전화|먹|아직|지금|여전|퇴근|출근|[開打看放拿吃查]|現在|還是?沒|仍|\b(?:mo|kiem tra|xem|bo|lay|goi|van|bay gio|an)\b|открыл|провер|посмотр|полож|достал|позвон|(?<![а-я])(?:я|мы|он|она|еще|сейчас|ел[аи]?|поел[аи]?)(?![а-я])/;
/** Given away, shared, spilled or thrown out: some of what was typed was not taken in. Weight that came off again. Folded text. */
const NOT_ALL = /\bspill|\bspilt\b|\b(?:threw|poured|dumped) (?:\S+ ){0,4}(?:out|away)\b|\bthrew up\b|\bgave (?:\S+ ){0,4}(?:to|away)\b|\bgave (?:my|our) (?:kids?|son|daughter|husband|wife|dog|cat|grand\w+|neighbor)|\bshared?\b|\bsplit\b|\bbetween (?:the )?(?:two|three|four|five|\d) of us|derram|\bse (?:me|le|nos) (?:cay|tir|volc)|\b(?:le|les) (?:di|dimos|regale)\b|\b(?:la )?mitad (?:a|para) mi|compart|repart|entre (?:los |las )?(?:dos|tres|cuatro|cinco|todos)|쏟|엎질|흘렸|흘려|(?<![셔어해겨쳐아] ?)버(?:렸|리고)|나눠|나눴|덜어|(?:아들|딸|남편|아내|손주|강아지|애|이웃)(?:한테|에게)[^.?!]{0,12}(?:줬|주고|줘)|打翻|倒掉|灑|潑|丟掉|吐了|分[給著了]|平分|平均分|一起分|給了|送給|\bdo mat\b|\bdo bo\b|\blam do\b|\bchia (?:cho|deu|doi|ba|nhau|ra)|\bcho (?:chau|con(?! so\b)|chong|vo|cho|meo) |(?<!toan )\bbo (?:di|lai|phan)\b|\broi bo\b|\bvut\b|\broi xuong\b|fell on the (?:floor|ground)|se cayo|땅에 ?떨어|바닥에 ?떨어|掉[到在]?地上|упал[аои]? на|пролил|вылил|выплеснул|разлил|выбросил|отдал|поделил|раздел[ия]|на (?:троих|двоих|четверых|всех)/;
const STILL_THERE = /\b(?:is|was|are|were) left\b|\bquedo\b|\bquedaron\b|남았|남겼|剩[下了](?!的)|(?<![а-я])остал(?:ось|ась)/;
const CAME_OFF = /(?<!(?:я|ночью|и|не|плохо|хорошо) )спал[оа]?(?![а-я])(?! (?:плохо|хорошо|\d|всего|часов))|\blost\b|dropped|came off|went (?:back )?down|\bbaje\b|\bbajo\b|\bperdi|빠졌|빠져|줄었|줄어|[掉瘦]了|\bgiam\b|\bsut\b|ушл[оаи]|сбросил|похудел/;
/** What stands on the scale with somebody. */
const WORN = /\bboots?\b|\bshoes?\b|cloth(?:es|ing)|\bcoat|jacket|paj?amas|pyjamas|sweater|\bjeans|\bpants|\bpocket|\bphone|wallet|\bbotas|zapatos|\bropa\b|abrigo|chamarra|pantalon|bolsillo|신발|부츠|옷|외투|코트|주머니|휴대폰|핸드폰|소지품|鞋|靴|衣|外套|褲|口袋|手機|\b(?:di|mang|doi) giay\b|\b(?:ao|quan) (?:khoac|am|day|ngu|dai|bo|jean)|\bdien thoai|ботин|обув|сапог|одежд|куртк|пижам|карман|телефон/;
/** So many degrees below what another one shows. */
const COOLER = /\b(?:cooler|colder|lower)\b|cool(?:ed|s)?[^.]{0,30} by\b|dropp?(?:ed|ing|s)?[^.]{0,30} by\b|grados (?:menos|mas (?:bajo|fresco))|도 ?(?:더 ?)?(?:낮|시원)|低[^,。，]{0,3}度|[低涼少]了?[^,。，]{0,3}度|do (?:mat|thap) hon|(?:mat|thap) hon[^.]{0,8}do\b|градус[а-я]* (?:ниже|меньше|прохладнее)|на [^.]{0,16}градус[а-я]* (?:ниже|меньше)|\b(?:reduc|lower|baj)[a-z]*(?: [a-z]+){0,3} (?:by |en |unos )?\d+|(?:낮춰|낮췄|내려|내렸|떨어뜨)|[降低減][了下]?[^,。，]{0,3}\d+ ?度|\bgiam(?: duoc| xuong)?(?: [a-z]+)? \d+|(?:сниз|понизи)[а-я]* [^.]{0,10}\d+/;
/** Some of it stayed in the bottle: all but one, only one of the two servings, a mug left on the table. */
const KEPT_BACK = /\ball but\b|\bexcept\b|\bleft (?:a|an|one|half|the|about|some|it|them|\d)\b|\bonly (?:ate|had|drank|finished) (?:one|half|a|part)\b|\b(?:one|half) of (?:them|those)\b|n't (?:finish|drink|eat|touch)|\bmenos (?:una?|dos|la|el)\b|\bexcepto\b|\bdeje\b|\bsobro|\bsol(?:o|amente) (?:me )?(?:tome|comi|bebi) (?:una?|la mitad|medi[oa])|\bno (?:me )?(?:la |lo )?(?:termine|acabe|tome)|(?:하나|한 ?[가-힣]{1,3}|반)(?:만|은|를|을)? ?(?:빼고|제외)|남[겼기]|(?:하나|한 ?[가-힣]{1,3}|반)만 ?(?:마|먹)|除了|只[喝吃]了?[一半]|[沒没][喝吃碰]|\bngoai tru\b|\bchi (?:uong|an|dung)(?: het| co)? (?:mot|1|nua)\b|\btru (?:mot|1|ra)\b|\bcon (?:thua|du)\b|\bde (?:lai|danh)\b|(?:\bcat|\bchia) (?:lam|ra|thanh) [^.?!]{4,40}\ban (?:mot|1)\b|\bcut (?:it |that |them )?in(?:to)? (?:half|two|three|four|five|six|\d)[^.?!]{0,40}\b(?:ate|had) (?:one|1)\b|\ben (?:dos|tres|cuatro|\d) (?:partes|pedazos)[^.?!]{0,40}\bcomi una?\b|(?:조각|등분)[^.?!]{0,16}(?:하나|한 ?조각)만? ?먹|[切分]成[^?!。？！]{2,16}[吃喝]了?一|(?:разрез|раздел|поделил)[^.?!]{4,40}съел[аи]? (?:один|одну)(?![а-я])|кроме|за исключением|остави|только (?:одн|половин)|не (?:допил|доел|выпил|стал)/;
/** Of several, one was drunk or eaten. */
const ONLY_ONE = /\bonly (?:ate|had|drank|finished|used) (?:one|half|a|1)\b|\b(?:drank|had|ate) only (?:one|half|a|1)\b|\bsol(?:o|amente) (?:me )?(?:tome|comi|bebi) (?:una?|la mitad|medi[oa])|(?:하나|한 ?[가-힣]{1,3}|반)만 ?(?:마|먹|비)|只[喝吃]了?[一半]|\bchi (?:uong|an|dung)(?: het| co)? (?:mot|1|nua)\b|(?:выпи|съе)[а-я]*(?: я)? только (?:одн|половин)|только (?:одн[а-я]+|половин[а-я]+)(?: [а-я]+)? (?:выпи|съе)/;
/** Cut off the cord, or lying about in loops. */
const SLACK = /slack|left over|\bspare\b|\bcut\b|coiled|short(?:er|ened)|\bsobr|\bcort(?:e|amos|aron)|enroll|잘라|잘랐|남[아은는았]|늘어[져진]|剪|剩|多出|捲|\bcat\b|\bdu\b|\bthua\b|\bcuon\b|отрез|(?<![а-я])остал|лишн|смотан|запас/;
/** On top of the first time. */
const ONE_MORE = /another|\bmore\b|again|\bthen\b|\bplus\b|\bextra\b|\botr[oa]s\b|\bluego\b|despues|\bmas\b|더|다시|또|추가|[再又]|然後|接著|\bthem\b|\blai\b|\bnua\b|\broi\b|еще|потом|снова|затем/;
/** What is no door and no window. And what is one. */
const YARD = /\b(?:tree|fence|shed|street|road|driveway|car|cord|cable|pool)\b|arbol|cerca de la calle|\bcerca\b|\bcable\b|cochera|나무|울타리|담장|도로|차에서|전선|樹|圍[籬牆]|馬路|電線|延長線|\bcay\b|hang rao|duong|day dien|дерев|забор|дорог|провод|шнур|кабел|удлинител/, DOOR = /door|window|house|porch|puerta|ventana|\bcasa\b|문|창|집|門|窗|家|屋|\bcua\b|\bnha\b|двер|окн|окон|дом|крыльц/;
/** Salt, right where the milligrams stand. Folded text. */
const SALT = /\bsalt\b|\bsal\b|소금|鹽|\bmuoi\b|(?<![а-я])сол[ьи](?![а-я])/;
/** Where a clause ends, for what is said of one number. */
const CLAUSE = /[,，、;；!！?？。:]|\.(?!\d)| (?:and|but|though|although|y|pero|aunque|и|а|но|хотя|va|nhung|con) |(?<=[가-힣](?:는데|지만|고|서)) /g;
/** @param {string} f @param {number} at @param {number} end */
function clauseOf(f, at, end) {
  let from = 0;
  for (const m of f.matchAll(CLAUSE)) { if (m.index + m[0].length <= at) from = m.index + m[0].length; else if (m.index >= end) return f.slice(from, m.index); }
  return f.slice(from);
}
/** Whether a word takes some of it back, so that "over" is not certain. @param {string} what @param {string | string[]} said @param {Extract<Result, { ok: true }>} result @param {Line} line */
function lessened(what, said, { given, limit }, line) {
  const text = String((Array.isArray(said) ? said[said.length - 1] : said) ?? ""), { f, raw } = plain(text);
  // "95 by the window, and twelve degrees cooler in the hallway".
  if (what === "insulin-temp") {
    const by = hear(text).amounts.find((a) => (a.unit === "F" || a.unit === "C") && a.value <= 30 && COOLER.test(clauseOf(f, /** @type {number} */ (a.at), /** @type {number} */ (a.at) + a.text.length)));
    return !!by && (convert(given.amount, given.unit, "F") ?? 0) - by.value * (by.unit === "C" && given.unit !== "F" ? 1.8 : 1) < limit.amount;
  }
  // "Forty seconds, and then another twenty-five": it may have been on the stove all the time.
  if (what === "boil-time") {
    const times = hear(text).spans.filter((s) => s.of === "boil" && !s.aside && !s.quoted).map((s) => ({ n: convert(s.n, `${s.unit}s`, "seconds") ?? 0, at: /** @type {number} */ (s.at), end: /** @type {number} */ (s.at) + s.text.length })).filter(({ n }, i, all) => n < 60 && all.findIndex((o) => o.n === n) === i), sum = times.reduce((all, { n }) => all + n, 0);
    if (times.length > 1 && sum >= 60 && !times.some(({ n }) => n * 2 === sum) && ONE_MORE.test(f.slice(times[0].at, times[times.length - 1].at + 24))) return true;
    // "Half a minute, and then as long again": what the words add may bring it up to the minute.
    return times.length > 0 && recount(text, what, line, { taken: times.map(({ n, at, end }) => ({ at, end, value: n / 60 })), heard: times.map(({ n, at, end }) => ({ value: n, low: n, unit: "seconds", at, end })), given: Math.max(...times.map(({ n }) => n)) / 60, short: true });
  }
  if (what === "generator-distance") {
    const far = hear(text).amounts.filter((a) => a.unit && measures(a.unit) === "length" && !a.aside).map((a) => ({ feet: convert(a.value, /** @type {string} */ (a.unit), "feet") ?? 0, words: clauseOf(f, /** @type {number} */ (a.at), /** @type {number} */ (a.at) + a.text.length) })), near = far.filter((a) => a.feet < 20);
    if (far.length === 1 && FARTHER_BY.test(far[0].words)) return true;
    // "A 30-foot cord with 9 feet of slack."
    if (far.length === 2 && SLACK.test(f) && Math.abs(far[0].feet - far[1].feet) >= 20) return true;
    return far.some((a) => a.feet >= 20 && DOOR.test(a.words)) && near.length > 0 && near.every((a) => YARD.test(a.words) && !DOOR.test(a.words));
  }
  if (what === "weight" && WORN.test(f)) {
    const worn = hear(text).amounts.filter((a) => a.unit && measures(a.unit) === "mass" && (convert(a.value, a.unit, "kg") ?? 0) < 6 && a.value !== given.amount && WORN.test(clauseOf(f, /** @type {number} */ (a.at), /** @type {number} */ (a.at) + a.text.length))).reduce((sum, a) => sum + (convert(a.value, /** @type {string} */ (a.unit), limit.unit) ?? 0), 0);
    if (worn && Math.abs(convert(given.amount, given.unit, limit.unit) ?? 0) - worn < limit.amount) return true;
  }
  if (what === "weight") return CAME_OFF.test(f) && hear(text).amounts.filter((a) => a.unit && measures(a.unit) === "mass" && (convert(a.value, a.unit, "kg") ?? 0) < 25).length > 1 && !hear(text).pair;
  if (what !== "sodium" && what !== "drinks") return false;
  // "Four bottles of 600 ml, and I drank all but one."
  if (KEPT_BACK.test(f)) { const all = hear(text).amounts.filter((a) => a.unit && !a.aside && measures(a.unit) === measures(limit.unit)), sizes = all.map((a) => convert(a.whole ?? a.value, /** @type {string} */ (a.unit), limit.unit) ?? 0); if (all.some((a) => /** @type {number} */ (a.at) < f.search(KEPT_BACK)) && !all.some((a) => ("total" in a && a.total) || (a.whole && !a.pack)) && !hear(text).amounts.some((a) => a.aside === "share") && (ONLY_ONE.test(f) ? Math.max(0, ...sizes) : (convert(given.amount, given.unit, limit.unit) ?? 0) - Math.max(0, ...sizes)) <= limit.amount) return true; }
  // "A 2-liter jug, all but one last cup": what is left was not drunk, and nobody took it off.
  return (NOT_ALL.test(f) && !drankAll(f)) || (STILL_THERE.test(f) && !/uong (?:not|het)|finish|\bdrank\b|다 ?마|[喝吃]完|выпил|допил|\bme l[oa]s? (?:tome|acabe|termine)/.test(f.slice(f.search(STILL_THERE))) && hear(text).amounts.filter((a) => a.unit && !a.aside).length > 1 && !hear(text).amounts.some((a) => a.whole || a.aside === "share"));
}
/** Whether a word takes back a number that made it "over". @param {ReturnType<typeof listen>} heard @param {Set<object>} used @param {Line} line @param {{ amount: number, unit: string }} given */
function doubted(heard, used, line, given) {
  const all = heard.whole[heard.whole.length - 1], seen = [...all.amounts.map((a) => ({ a, value: a.value, typed: a.whole ?? a.value, unit: a.unit })), ...all.spans.filter((s) => !s.day || /\d/.test(s.text)).map((a) => ({ a, value: a.n, typed: a.n, unit: `${a.unit}s` }))].map((s) => ({ ...s, at: /** @type {number} */ (s.a.at), end: /** @type {number} */ (s.a.at) + s.a.text.length }));
  const periods = all.periods.reduce((sum, p) => sum + Math.min(...p.hours.map(([least]) => least)), 0);
  return recount(heard.last.typed, line.what, line, { over: true, taken: seen.filter(({ a }) => used.has(a) && !a.aside && a.quoted !== true && !a.again).map(({ value, unit, at, end }) => ({ at, end, value: unit ? (turn(value, unit, line.unit) ?? 0) : value })),
    heard: seen.filter(({ unit }) => unit && unit !== "count").map(({ a, typed, unit, at, end }) => ({ value: typed, low: Math.min(typed, a.low ?? typed), unit, at, end })), moments: [...all.times, ...all.now].map((t) => ({ at: /** @type {number} */ (t.at), end: /** @type {number} */ (t.at) + t.text.length })), periods: convert(periods, "hours", line.unit) ?? 0, given: turn(Math.abs(given.amount), given.unit, line.unit) ?? 0 });
}
/** Whether the second count comes to something else, here or for another line that the same words may break. @param {Sheet} sheet @param {ReturnType<typeof listen>} heard @param {string} what @param {Set<object>} used @param {Line} line @param {{ amount: number, unit: string }} given @param {Date} now */
function differs(sheet, heard, what, used, line, given, now) {
  const all = heard.whole[heard.whole.length - 1], lines = limitsOf(sheet), { f } = plain(heard.last.typed), place = ["fridge", "freezer"].filter((p) => all.topics.includes(p));
  const seen = [...all.amounts.map((a) => ({ a, value: a.value, typed: a.whole ?? a.value, unit: a.unit })), ...all.spans.filter((s) => !s.day || /\d/.test(s.text)).map((a) => ({ a, value: a.n, typed: a.n, unit: `${a.unit}s` }))].map((s) => ({ ...s, at: /** @type {number} */ (s.a.at), end: /** @type {number} */ (s.a.at) + s.a.text.length }));
  const counted = seen.filter(({ a }) => used.has(a) && !a.aside && a.quoted !== true && !a.again), numbers = seen.filter(({ unit }) => unit && unit !== "count").map(({ a, typed, unit, at, end }) => ({ value: typed, low: Math.min(typed, a.low ?? typed), unit, at, end }));
  const periods = all.periods.reduce((sum, p) => sum + Math.min(...p.hours.map(([least]) => least)), 0);
  // Of a day's gain and a week's, only the one that this line is about.
  const both = what === "weight" ? dayAndWeek(heard.last.typed, heard.last.amounts.filter((a) => a.unit && measures(a.unit) === "mass" && (convert(a.value, a.unit, "kg") ?? 0) < 25).map((a) => ({ value: a.value, unit: /** @type {string} */ (a.unit), item: a }))) : null, other = both && (line.span?.unit === "day" ? both.week : both.day).item;
  return lines.some((l, i) => {
    const own = l.n === line.n && l.what === what, same = lines.filter((o) => o.what === l.what);
    // Whatever else the message speaks of may be broken as well, while the answer is about this line. The freezer alone is judged by its own line.
    if (!own && (l.what === what || !(all.topics.includes(l.what) || speaksOf(l.what, f)) || ((place.length === 1 && same.find((o) => o.then?.from === place[0])) || same[0]) !== l)) return false;
    // Every time of the day that may belong to it. What the clock says now is no end of anything that is over.
    const clocks = own || l.what === "power-out" ? all.times.filter((t) => !all.now.includes(t) && !foreign(t, l.what)).map((t, _, some) => ({ day: dayOf(t, some, now), lo: t.lo, hi: t.hi, half: t.half, used: own && (!!t.period || !!t.beside), at: /** @type {number} */ (t.at), end: /** @type {number} */ (t.at) + t.text.length })) : [];
    return recount(heard.last.typed, l.what, l, {
      taken: own ? counted.map(({ a, value, unit, at, end }) => ({ at, end, value: unit ? (turn(value, unit, l.unit) ?? 0) : value, ...("total" in a && a.total && { total: true }) })) : [], worked: own ? seen.filter(({ a }) => (a.aside === "share" && a.clear) || ("advice" in a && a.advice)).map(({ at, end }) => ({ at, end })) : [], ...(!own && { elsewhere: counted }),
      heard: numbers, quoted: seen.filter(({ a }) => a.quoted).map(({ at, end }) => ({ at, end })), moments: [...all.times, ...all.now].map((t) => ({ at: /** @type {number} */ (t.at), end: /** @type {number} */ (t.at) + t.text.length })), periods: own ? (convert(periods, "hours", l.unit) ?? 0) : 0, clocks, given: own ? (turn(Math.abs(given.amount), given.unit, l.unit) ?? 0) : 0, pair: own && heard.pair ? [heard.pair.was, heard.pair.is] : null, ...(own && other?.at !== undefined && { other: [{ at: other.at, end: other.at + other.text.length }] }),
    }, same.map((o) => convert(o.amount, o.unit, l.unit) ?? o.amount));
  });
}
/** The day of a time, counted from today. A weekday is the last one that was; when it is the one of today, it may also be a week ago. @param {import("./hear.js").Time} time @param {import("./hear.js").Time[]} all @param {Date} now */
function dayOf(time, all, now) {
  if (time.day !== null || time.weekday === null) return time.day;
  const back = (/** @type {number} */ weekday) => -((now.getDay() - weekday + 7) % 7), day = back(time.weekday), others = all.filter((t) => t !== time && (t.day !== null || (t.weekday !== null && t.weekday !== time.weekday))).map((t) => t.day ?? back(/** @type {number} */ (t.weekday)));
  return day === 0 && others.length && others.every((d) => d < -3) ? -7 : day;
}
/** Marks a comparison of two questions as one. */
const JOINED = {};

/** Words that hold a number out as a rule: before it in its clause, and right behind it. Folded text. */
const HELD_OUT = [/(?:\bsays?\b|\bsaid\b|\breads?\b|\blimit\b|\brules?\b|allow|supposed|should|\bmust\b|\bmax|recommend|\bwants?\b|\bdice|\bdijo|\bpone\b|\bindica|permit|limite|\bdeb[oe]\b|\bpuedo\b|maxim|[寫說]|規定|上限|不[能可要准]|最多|\bghi\b|\bnoi\b|\bbao\b|\bdan\b|quy dinh|toi da|gioi han|khong (?:duoc|nen)|написан|указан|сказа|можно|нельзя|(?<![а-я])надо|нужно|велел|предел|лимит|норм|памятк)[^.,;?!。，；？！]*$/, /^ ?(?:이?라[고는던]|이래|까지(?:만|라|래|인|이)|[를을]? ?넘(?:으면|기면|기지|지) ?(?:안|말|마)|(?:이하|이내|미만)(?:로 ?(?:마시라|먹으라|하라|유지|제한|권|줄이)|라|여야|이어야|만 ?(?:마시|먹)[가-힣]{0,3}[라래야]))/];
/** Not to the drop: around so much; so much at the least; so much at the best. Folded text around the number. */
const OR_SO = /\babout\b|\baround\b|roughly|approx|\bor so\b|give or take|more or less|ballpark|\bmaybe\b|probably|\bi (?:guess|think|believe)\b|must have been|mas o menos|\bcomo\b|aproximad|alrededor|\bun[oa]s\b|\bquiza|tal vez|\bcreo\b|(?<![이그저] ?)정도(?!면)|쯤|(?:^|[^가-힣])약 ?\d|대략|얼추|아마|같아|같은데|될까 ?말까|을 ?거[예에]요|大概|大[約约]|(?<![預节節合])約|差不多|左右|上下|應該(?!還?(?:沒問題|沒關係|沒事|可以|夠|行|好|ok|不會))|可能|好像|估計|\bkhoang\b|\btam\b|\bco le\b|\bchac\b|\bdau do\b|около|примерно|приблизительно|где-то|наверн|может|кажется|думаю|(?:литр|час|стакан|градус|метр|фут|минут)[а-я]* (?:в )?\d/;
const SO_AT_LEAST = /\ba (?:good|solid) \d|easily|at least|no less than|minimum|if not more|and then some|족히|넉넉|훌쩍|남짓|최소|적어도|못해도|거뜬|至少|起碼|最少|少說|跑不掉|不[止只]|por lo menos|al menos|\bminimo|\bfacil|largos|\bbuenos \d|\bit nhat\b|co (?:du|thua)\b|toi thieu|минимум|не мен[ье]ше|не менее|по крайней мере|добрых|с лишним|с гаком|легко/;
const SO_AT_BEST = /barely|hardly|scarcely|just under|bit less|little less|if that|maybe less|at (?:the )?(?:most|best)|apenas|\bcasi\b|겨우|간신히|될까|못 ?되|덜|기껏|많아야|勉強|最多|頂多|不太到|\bchac chua\b|\bsuyt\b|едва|почти|чуть (?:меньше|ближе)|неполн|от силы/;
/** "Two days past the limit", "300 ml over", 超過上限300毫升: how far over it is, and not how much. Before the number, and behind it. Folded text. */
const EXCESS = [
  /(?:\b(?:over|past|above|beyond|exceed[a-z]*|passed)(?: (?:the|my|its|our))?(?: [a-z]+)?(?: limit| max[a-z]*| allowance)?(?: today| now)? by(?: about| around| only| some)? ?$|(?:한도|제한|기준|기한|유통기한|상한|종이|적힌 ?(?:것|시간|양|날짜)|권장량?)[가-힣 ]{0,8}?(?:보다|를|을|에서|에)? ?(?:더 ?)?(?:약 ?|한 ?)?$|(?:超過?|超出|多過|多了?)(?:了)?(?:上限|限制|限量|標準|標|規定|單子|期限|限度|建議量)[^,，。\d]{0,4}$|(?:超標|過期|過了期|超時|超量|超出)(?:了|大?約)?$|\b(?:pase|paso|pasamos|pasaron|pasado|excedi|excedio|excedimos)(?: de(?:l)?)?(?: l[oa]s?)?(?: (?!de\b)[a-z]+){0,2}(?: por| en)(?: unos| como)? ?$|\b(?:me|se|nos) (?:pase|paso|pasamos|excedi|excedio)(?: por)? ?$|\b(?:qua|vuot|hon|vuot qua)(?: (?:muc|gioi han|han|quy dinh|cho phep|so)){1,3}(?: (?:cho phep|quy dinh|tren giay|la|khoang|den|toi))* ?$|(?:превы[а-я]+|перебра[а-я]+|сверх (?:нормы|лимита)|больше (?:нормы|лимита)|просроч[а-я]+)[^.,;?!\d]{0,20}на ?$)/,
  /^ ?(?:[a-z]+ )?(?:past|over|above|beyond)(?: (?:the|my|its|our|what the))?(?: [a-z]+){0,2} ?(?:limit|max|sheet|allow|deadline|cut-?off|line|says)|^ ?(?:over|past it)(?: today| now| so far)?(?=[.,!?]|$)|^ ?too (?:much|many|long)(?: today| now)?(?=[.,!]|$)|^(?:정도 ?|쯤 ?|이?나 ?)?[을를이가은는도]? ?(?:더 ?)?(?:넘|초과|많|지났|지나|오래|길|오버)|^ ?(?:de mas|mas de lo (?:que|debido)|mas que (?:el limite|la hoja)|por encima|sobre el limite)|^ ?(?:qua han|qua gioi han|qua muc|hon (?:muc|gioi han|quy dinh))|^[а-я]* ?(?:сверх|лишн|(?:больше|дольше|выше),? (?:чем )?(?:[а-я]+ )?(?:норм|лимит|предел|положен|указан|памятк|лист|разреш))/,
];
/** Farther by so much than it has to be. Folded text of the clause. */
const FARTHER_BY = /\d[\d.]* ?(?:feet|foot|ft|m|meters?)? ?(?:farther|further|more) (?:away )?than (?:the |what |it )|(?:종이|적힌|기준)[^.,?!]{0,12}보다[^.,?!]{0,12}(?:더 ?)?(?:멀|떨어)|比[^,，。]{0,10}(?:單子|規定|紙)[^,，。]{0,6}遠|mas lejos (?:de lo )?que|xa hon[^.,?!]{0,20}(?:giay|quy dinh)|дальше,? (?:чем|нормы)/;
/** A kettle that switches itself off does so as soon as the water boils. Folded text. */
const BY_ITSELF = /(?:저절로|자동(?:으로)?|알아서) ?(?:꺼|끄)|自[動己](?:跳|關|斷)|(?:shut|switched|turned|clicked) (?:itself )?off (?:by itself|automatically|on its own)|(?:shut|switched|turned|clicked) itself off|auto(?:matic(?:ally)?)?[- ]?(?:shut|off)|se apago sol[oa]|\btu (?:ngat|tat)\b|сам[аои]? (?:отключ|выключ)|(?:отключ|выключ)[а-я]+ сам/;
/** A time that was added up, or boiling that stopped in between. Folded text. */
const IN_PIECES = /\b(?:in total|in all\b(?! of)|all told|altogether|all together|together|combined|add(?:s|ed|ing)? up|add(?:s|ed)? to|between (?:them|the (?:two|three|four|pots?|batches))|split|on and off|off and on|in (?:bursts|stages|bits|two goes|goes)|cumulative|a total of|totall?(?:s|ed|ing))\b|\b(?:en total|sum(?:a|an|ado|ando|aron|e|en)|entre (?:l[ao]s )?(?:dos|tres|cuatro|tod[ao]s)|a ratos|por ratos|intermitente\w*|junt(?:ando|as|os|ando)|repartid[oa]s?|por partes)\b|합쳐|합치|합하|합해|합계|합산|통틀어|나눠|나누어|띄엄|(?<![가-힣])총 ?(?=\d|[일이삼한두세])|(?:모두|전부|다) ?(?:더하|더해|합)|껐다 ?(?:켰|켜)|[加合]起來|合計|總共|總計|一共|共計|累計|加總|斷斷續續|斷續|分(?:成)?[兩二三四五幾\d]次|\b(?:cong lai|cong don|tong cong|tong thoi gian|gop lai|tinh gop|tinh chung|ngat quang|chia (?:deu|ra|lam))\b|в сумме|суммарно|в общей сложности|в общем|в совокупности|(?<![а-я])итого|(?<![а-я])вместе(?! с)|с перерывами|урывками|по частям|(?<![а-я])всего(?! (?:лишь|доброго|хорошего))(?= (?:\d|одн|минут|полтор|две|три))/;
/** Boiling that stopped in between: however long it was in all, no one knows how long it was in one go. Folded text. */
const WITH_BREAKS = /\b(?:on and off|off and on|on again,? off again|in (?:short |small |little |quick )?(?:bursts|bits|stages|goes|pulses)|(?:stop|start)(?:ped|ping|s)? and (?:start|stop)(?:ed|ped|ing|ping|s)?|with (?:breaks|pauses|stops))\b|\b(?:a ratos|por ratos|intermitente\w*|por partes|con (?:pausas|interrupciones)|prend\w+ y apag\w+|apag\w+ y prend\w+)\b|띄엄|(?:껐다|끊었다|멈췄다) ?(?:켰|켜|끓|다시)|[끓켰]였?다 ?(?:껐|멈췄|말았?다)|斷斷續續|斷續|[停關]了?又[煮開滾]|[煮滾開]了?又[停關]|\b(?:ngat quang|luc (?:sua|sui|soi) luc (?:khong|ngung|tat)|tat (?:roi )?(?:lai )?bat|bat (?:roi )?(?:lai )?tat)\b|с (?:перерывами|паузами|остановками)|урывками|по частям|то (?:включал|выключал|кипел)[а-я]*,? то/;
/** More than one pot. One time for all of them does not say how long each one had. Folded text. */
const POTS = /\b(?:[2-9]|1\d|two|three|four|five|six|both|several|a few|a couple of|many) (?:(?:big|small|large|little|full) )?(?:pots?|potfuls|kettles?|pans?|saucepans?|batches|loads|rounds)\b|\b(?:[2-9]|1\d|dos|tres|cuatro|cinco|seis|varias|varios|ambas) (?:ollas|olladas|tandas|teteras|cacerolas|cazuelas|jarras|calderos)\b|(?:냄비|주전자|솥)[를을에 ]{0,2}(?:두|세|네|다섯|여섯|여러|[2-9]) ?(?:개|번|통|솥|차례)|(?:두|세|네|다섯|여섯|여러|[2-9]) ?(?:냄비|주전자|솥|통|차례|번에)|[兩二三四五六幾好多2-9] ?[大小]?(?:鍋|壺|批|煲)|\b(?:[2-9]|1\d|hai|ba|bon|nam|sau|may|nhieu|vai) (?:noi|am|me|dot|xoong)\b|(?<![а-я\d])(?:[2-9]|1\d|две|два|три|четыре|пять|шесть|несколько|обе) (?:[а-я]+(?:ие|ых|ые|их) )?(?:кастрюл|чайник|парти|порци)/;
/** So much for each of them. Folded text. */
const FOR_EACH = /\b(?:each|apiece|per|every)\b|\bcada\b|각각|각 ?\d|씩|마다|[每各]|\b(?:moi|tung) (?:noi|am|me|dot|xoong|lan|cai|chiec)\b|кажд|(?<![а-я])по (?:\d|одн|две|три|минут)/;
/** They tried, and it did not work out. Folded text. */
const FAILED = /could(?:n't| not) (?:keep|stay|hold|stick|stop|make|get|do|help|manage|limit|put|move|leave|place|boil)|\bunable to|not able to|did(?:n't| not) (?:manage|succeed|make it|stay|keep)|\bfail|\bno (?:pude|pudo|pudimos|logre|logro|logramos|consegui|alcance a|me quede|cumpli|respete)\b(?! (?:dormir|salir|ir|leer|ver)\b)|못 ?(?:지키|지켰|맞추|맞췄|했|하|참)|[가-힣]지 ?(?:를 ?|는 ?)?못|실패|[沒没無无]辦?法|[沒没]能|做不到|[沒没]做到|\bkhong (?:\S+ )?(?:giu|kiem che|kim|lam|de|dat) (?:\S+ )?duoc|that bai|(?<![а-я])не (?:удалось|смог|сумел|получилось|вышло|справил|удержал)/;

/** They ask about themselves, and not about the one they look after. Folded text. */
const MY_QUESTION = /\bam i\b|\b(?:did|have) i (?:(?:still|also|even|just|already|really|actually|maybe) )*(?:drink|drunk|drank|have|had|eat|eaten|ate|go|gone|went|pass|passed|exceed|exceeded|over|reach|reached|hit|cross|crossed|take|taken|blow|blown)\b|\b(?:can|could|should|may|do) i (?:still |also |even |just |have to |need to )?(?:have|had|drink|eat|go (?:on|over)|keep (?:on )?(?:drinking|eating)|stop(?! (?:him|her|them|giving))|cut)\b|\bmy (?:own )?total\b|\b(?:me pase|estoy)(?![^.?!]{0,30}\b(?:llam|dar|dand|preocup)) [^.?!]{0,40}\?|\bpuedo (?:tomar|beber|comer|seguir|yo)[^.?!]{0,40}\?|\bvoy (?:bien|mal|pasad)[^.?!]{0,40}\?|(?<![가-힣])(?:저|나|제가|내가)(?:는|도)? ?[^.?!]{0,10}(?:괜찮|넘)|我(?:自己)?(?:這樣|有沒有[超過喝太]|會不會[超過喝太]|是不是[超過喝太]|超過|可以(?:再|繼續|多)*[喝吃])|(?<!\b(?:bo|ba|me|ma|ong|chong|vo|con|anh|chi|em|chau|noi|ngoai|cua) )\b(?:toi|minh) (?:co |nhu vay )?(?:qua|sao|duoc uong|duoc an|on)\b|(?<![а-я])(?:я|мне)(?![а-я])(?![^.?!]{0,30}(?:делать|звон|вызва|вызыва|врач|скор|да(?:ть|вать)|(?<![а-я])(?:ему|ей|его|ее|им)(?![а-я])))[^.?!]{0,24}\?/;

/** The one who types asks about their own weight. Folded text. */
const MY_WEIGHT = /\bam i\b|\b(?:about|for) me\b|\bestoy (?:bien|pasad|mal)|(?<![가-힣])(?:저|나|제가|내가)(?:는|도)? ?[^.?!]{0,6}(?:괜찮|넘)|我(?:自己)?(?:這樣|有沒有|會不會|是不是|超過)|(?<!\b(?:bo|ba|me|ma|ong|chong|vo|con|anh|chi|em|chau|noi|ngoai|cua) )\b(?:toi|minh) (?:co |nhu vay )?(?:qua|sao|on)\b|(?<![а-я])(?:со мной|мне)(?![а-я])(?![^.?!]{0,30}(?:делать|звон|вызва|вызыва|врач|скор))[^.?!]{0,24}\?/;
/** "Dad is up 4 lb since yesterday. I'm up 1 lb too, ha." Two people were on the scale, and the sheet may be either one's. The words of the one whose gain is on the other side of a line than the gain that was compared, or nothing.
 * @param {Sheet} sheet @param {ReturnType<typeof listen>} heard @param {Set<object>} used @param {boolean} passed what was found @param {Date} now @returns {string} */
function otherScale(sheet, { whole, last }, used, passed, now) {
  const { f, raw } = plain(last.typed), lines = limitsOf(sheet).filter((l) => l.what === "weight" && l.dir === "up"), kg = (/** @type {{ value: number, unit?: string | null }} */ a) => convert(a.value, a.unit ?? "", "kg") ?? 0;
  const all = (whole[whole.length - 1]?.amounts ?? []).filter((a) => a.at !== undefined && a.unit && measures(a.unit) === "mass" && a.quoted !== true && !a.advice), theirs = all.filter((a) => a.aside === "theirs" && a.kin);
  if (!theirs.length || !all.some((a) => a.mine) || MY_WEIGHT.test(f)) return "";
  const over = (/** @type {number} */ gain) => lines.some((l) => gain > 0 && meets(l, turn(gain, "kg", l.unit) ?? 0, l.unit) !== "no"), say = (/** @type {{ at?: number, text: string }} */ a) => wordsAt(raw, /** @type {number} */ (a.at), /** @type {number} */ (a.at) + a.text.length);
  // Their gain in so many words: "Dad is up 4 lb".
  const stated = theirs.filter((a) => kg(a) < 25), heavy = all.filter((a) => kg(a) >= 25 && !a.mine), own = [...used].map((u) => /** @type {any} */ (u)).filter((u) => u.at !== undefined && u.unit);
  // Or what their weights come to: "Mom is 134 today, she was 128 on Monday". With a day for each they are judged like one's own list. Without, either may have been the first. Eleven kilos apart is somebody else.
  const told = heavy.length > 1 && theirs.some((t) => heavy.includes(t)), list = told ? weighings({ ...whole[whole.length - 1], amounts: heavy.map((a) => ({ ...a, aside: undefined })) }, f, now) : null, unit = list?.[0].unit;
  const climbs = told && (list && unit ? lines.some((l) => change(list, unit, /** @type {any} */ (l)).met !== "no") : heavy.some((a) => heavy.some((b) => kg(b) - kg(a) < 11 && over(kg(b) - kg(a)))));
  // "And another half a pound": that goes on with one's own.
  if (!(stated.length || told) || !own.some((u) => u.mine)) return "";
  const other = passed ? !climbs && !stated.some((a) => over(kg(a))) && own[0] : stated.find((a) => over(kg(a))) ?? (climbs && heavy[heavy.length - 1]);
  return other ? say(other) : "";
}

/** Said of a gain. Folded text. */
const WENT_UP = /\b(?:up|gained|put on|more|heavier)\b|\b(?:subi|subio|aument\w+|gan[eo]|mas)\b|늘|쪘|올랐|더 ?나|增|多了|重了|胖|上升|\b(?:len|tang|hon)\b|прибав|набрал|поправил|больше|\+/;
const TODAY = /\btoday(?:'s)?\b|\bhoy\b|오늘|今天|今日|\bhom nay\b|(?<![а-я])сегодня/, OTHER_DAY = /\byesterday\b|\bayer\b|어제|昨[天日]|\bhom qua\b|вчера/;
const ALL_RIGHT = /\b(?:ok|okay|fine|over|under|within|too much|all right|alright)\b|\b(?:bien|limite|pase|paso|pasado|demasiado)\b|괜찮|넘|초과|이내|以內|超|可以|沒問題|還好|\b(?:qua|sao|on|duoc)\b|нормальн|в норме|перебор|много|превы/;
/** "Yesterday it was 2,600, today 1,900. Today is fine, right?" They say themselves which day they mean. @param {string} f */
const asksOfToday = (f) => {
  const clauses = f.split(/[.;,，。；!！](?!\d)|(?<=[?？])| (?:or|o|hay|или) |還是|아니면/);
  return clauses.some((p) => TODAY.test(p) && ALL_RIGHT.test(p) && /[?？]\s*$/.test(p))
    && !clauses.some((p) => OTHER_DAY.test(p) && /[?？]/.test(p));
};

/** Whether anything that was typed keeps "not over" from being said; when it is words and no number, those words. No other place decides it. A number is accounted for when the arithmetic took it in, as the amount or as a part of it, when it is the limit said back, or when it belongs to something else or was taken back, which hear() says and foreign() knows. Every other number leaves it open, and so does a size of one with nobody saying how many.
 * @param {ReturnType<typeof listen>} heard @param {Args} args @param {Extract<Result, { ok: true }>} result @param {Set<object>} used @param {Line} line @returns {boolean | string} */
function open({ whole, last }, args, result, used, line) {
  const { what } = args, { limit, given } = result, cap = line.type === "cap", eaten = what === "sodium" || what === "drinks", said = whole[whole.length - 1];
  const about = (/** @type {Parameters<typeof foreign>[0]} */ item) => !foreign({ ...item, aside: undefined }, what);
  // "The sheet says 2 liters and I went over": the only number is the sheet's own, and nobody has said what theirs is. "I had less than the 2 liters on the sheet" says enough.
  const { f } = plain(last.typed), good = cap ? ["less", "most"] : line.dir === "less" ? ["more"] : ["less"], theirs = [...used].map((u) => /** @type {any} */ (u)).filter((u) => u.quoted !== true || (good.includes(u.bound ?? "") && u.at !== undefined && !HELD_OUT[0].test(wordsBefore(f, u.at, 60)) && !HELD_OUT[1].test(f.slice(u.at + (u.text ?? "").length, u.at + (u.text ?? "").length + 14))));
  if (!theirs.length && Math.abs((turn(given.amount, given.unit, limit.unit) ?? 0) / limit.amount - 1) < 0.02 && [...said.amounts, ...said.spans].some((a) => a.quoted === true)) return true;
  // "I couldn't keep it under 2 liters." "I had a good 2 liters." "It is 20 feet, maybe a bit less."
  if (Math.abs((turn(given.amount, given.unit, limit.unit) ?? 0) / limit.amount - 1) < 0.02 && (FAILED.test(f) || [...used].map((u) => /** @type {any} */ (u)).some((u) => { if (u.at === undefined) return false; const near = f.slice(Math.max(0, u.at - 32), u.at + (u.text ?? "").length + 26); return OR_SO.test(near) || (cap || line.dir !== "less" ? SO_AT_LEAST : SO_AT_BEST).test(near); }))) return true;
  // A duration in hours may only be the tail of "a whole day and half an hour".
  if (what === "power-out" && (turn(given.amount, given.unit, "hours") ?? Infinity) < 24 && dayPlusTime(f)) return true;
  // A count in calendar days cannot settle the last few hours of the last day.
  if (what === "insulin-warm" && turn(given.amount, given.unit, limit.unit) === limit.amount && laterInDay(f)) return true;
  if (eaten && anotherHalf(f, last.amounts, given, limit)) return true;
  if (what === "boil-time" && BY_ITSELF.test(f)) return true;
  // "Three pots, all together a minute." The minute is for each of them, and in one go.
  const long = what === "boil-time" ? (convert(given.amount, given.unit, "seconds") ?? 0) : 0, pieces = what !== "boil-time" ? null : (long < 600 ? WITH_BREAKS.exec(f) : null) ?? (long < 180 || (long < 1800 && POTS.test(f) && !FOR_EACH.test(f)) ? IN_PIECES.exec(f) : null);
  if (pieces) return wordsAt(plain(last.typed).raw, pieces.index, pieces.index + pieces[0].length) || true;
  // "The doctor said I can have 2 liters. Am I okay?" "I had a liter and then I lost count." "A liter, not counting the coffee."
  const had = [...used].map((u) => /** @type {any} */ (u)).filter((u) => u.at !== undefined && (!eaten || "value" in u));
  const { raw } = plain(last.typed);
  if (had.length && had.every((u) => u.allowed)) return wordsAt(raw, had[0].at, had[0].at + had[0].text.length) || true;
  // "Dad had a liter, 750 ml of broth and 400 ml of tea, I had half a liter. Is he over?" The sheet may be his.
  const kin = cap ? said.amounts.filter((a) => a.aside === "theirs" && a.kin && a.at !== undefined && a.unit && suits(what, a.unit, limit.unit)) : [];
  const mine = said.amounts.filter((a) => used.has(a) && a.mine && !a.aside && a.quoted !== true && a.unit).reduce((all, a) => all + (turn(a.value, /** @type {string} */ (a.unit), given.unit) ?? 0), 0);
  if (kin.length && !MY_QUESTION.test(f) && meets(line, kin.reduce((all, a) => all + (turn(a.value, /** @type {string} */ (a.unit), given.unit) ?? 0), Math.max(0, given.amount - mine)), given.unit) !== "no") return wordsAt(raw, /** @type {number} */ (kin[0].at), /** @type {number} */ (kin[0].at) + kin[0].text.length) || true;
  // "Dad gained 1 lb last week, but from Monday to today he went from 180 to 186." Only the one pound was passed on.
  if (what === "weight" && args.was === undefined && last.pair?.unit && meets(line, last.pair.is - last.pair.was, last.pair.unit) !== "no") return true;
  const told = measures(line.unit) === "time" ? [...last.amounts, ...last.spans.filter((s) => !s.day).map((s) => ({ at: s.at, text: s.text, unit: `${s.unit}s`, aside: s.aside }))] : last.amounts;
  const gap = gapIn(f, raw, what, /** @type {import("./gaps.js").Told[]} */ (told), { hours: measures(line.unit) === "time" ? convert(line.amount, line.unit, "hours") ?? 0 : 0, share: (turn(given.amount, given.unit, limit.unit) ?? limit.amount) / limit.amount });
  if (gap) return gap;
  // "Several glasses of 250 ml", where no total was told.
  if (cap && eaten && SEVERAL.test(f) && !said.amounts.some((a) => a.total && !a.aside)) return true;
  // "My insulin is two days past the limit."
  if (line.dir !== "less" && what !== "weight" && [...used].map((u) => /** @type {any} */ (u)).some((u) => { if (u.at === undefined) return false; const front = wordsBefore(f, u.at, 40), back = f.slice(u.at + (u.text ?? "").length, u.at + (u.text ?? "").length + 44); return EXCESS[0].test(front) ? !/^(?:도|만)? ?(?:안|못|남)/.test(back) && !/(?:\bno|not|n't|khong|chua|не|안|못|[沒不])(?: [a-z]+)? ?$/.test(front.slice(0, front.search(EXCESS[0]))) && (!/[가-힣] ?$/.test(front) || EXCESS[1].test(back)) : /^(?:정도 ?|쯤 ?|이?나 ?)?[을를이가은는도]? ?(?:초과|오버)/.test(back) || (EXCESS[1].test(back) && !/^[a-z가-힣]/.test(back) && !/[가-힣]/.test(back.slice(0, 4))); })) return true;
  // A pound and a half every day, for four days. Two episodes of two hours each. One whole night, and half a day on top.
  if (what === "weight" && last.amounts.some((a) => a.rate && !a.aside) && (given.days ?? 7) > 1 && meets(line, given.amount * (given.days ?? 7), given.unit) !== "no") return true;
  // "At noon it went out, two hours later it blinked, and then nothing for two hours and ten minutes": the two hours belong to it.
  if (measures(line.unit) === "time" && what !== "boil-time") {
    const own = last.spans.filter((s) => !s.aside && !s.day && !s.quoted && !s.again && !foreign(s, what)), i = own.findIndex((s) => s.later);
    if (i >= 0 && own.slice(i + 1).some((s) => !s.later) && meets(line, own.reduce((all, s) => all + s.n * HOURS[`${s.unit}s`][0], 0), "hours") !== "no") return true;
  }
  if (measures(line.unit) === "time" && what !== "boil-time" && said.spans.some((s) => (s.aside === "heard" && about(s) && meets(line, s.n, `${s.unit}s`) !== "no") || (!s.aside && !foreign(s, what) && ((s.times && meets(line, given.amount + s.n * (s.times - 1) * HOURS[`${s.unit}s`][0], "hours") !== "no") || (s.day && s.unit === "day" && /\d|[一整]|\b(?:one|a|an|una?|mot|whole|full|одн)/.test(s.text) && last.spans.some((b) => b !== s && !b.day && (b.more || b.added))))))) return true;
  // What was set aside for the way it was said is put back once. If the answer would then be another one, the words must have left no doubt.
  const back = [...said.amounts.map((a) => ({ a, value: a.value, unit: a.unit })), ...said.spans.map((s) => ({ a: s, value: s.n, unit: `${s.unit}s` }))].filter(({ a, unit }) => (a.aside === "back" || a.aside === "share") && !a.clear && unit && suits(what, unit, limit.unit) && about(a));
  if (back.length && (ASKED.has(what) ? back.some(({ value, unit }) => meets(line, value, /** @type {string} */ (unit)) !== "no") : meets(line, back.reduce((all, { value, unit }) => all + (turn(value, /** @type {string} */ (unit), given.unit) ?? 0), given.amount), given.unit) !== "no")) return true;
  const over = (/** @type {number} */ n, /** @type {string} */ unit) => meets(line, n, unit) === "yes", claimed = new Set([args.was, args.is, ...(args.amounts ?? []).map((a) => a?.amount)]);
  for (const [i, h] of whole.entries()) {
    const latest = i === whole.length - 1;
    for (const a of h.amounts) {
      if (a.advice) continue;
      if (a.aside) {
        // One of the family may be the one it is about, and yesterday may be what they mean.
        if (latest && ["heard", "then"].includes(a.aside) && !(a.aside === "then" && eaten && asksOfToday(f)) && a.unit && suits(what, a.unit, limit.unit) && result.word === "under" && !(what === "weight" && (convert(a.value, a.unit, "kg") ?? 0) >= 25) && over(a.value + (cap && a.aside === "heard" ? (turn(given.amount, given.unit, a.unit) ?? 0) : 0), a.unit)) return true;
        continue;
      }
      if (!latest || foreign(a, what) || a.quoted === true) continue;
      if (a.each && !a.covered && cap && !oneDish(f, h, what)) return true;
      if (used.has(a) || a.covered || !cap) continue;
      if (a.unit && suits(what, a.unit, limit.unit)) return true;
      // A bottle of unknown size: nobody can add it.
      // "One more pack of soy milk, 190 ml": one of them, and its size stands behind it.
      if (a.unit === "count" && a.value === 1 && what === "drinks" && a.at !== undefined && ITS_SIZE.test(f.slice(a.at + a.text.length)) && said.amounts.some((b) => used.has(b) && b.at !== undefined && b.at > /** @type {number} */ (a.at) && b.at - /** @type {number} */ (a.at) < 60)) continue;
      if (a.unit === "count" && what === "drinks") return true;
      // "890 mg a cup, 3 cups": a count that nobody multiplied.
      if (!a.counts && !h.loose.some((l) => l.at === a.at && (l.again || l.quoted)) && (a.unit === null || a.unit === "count" || (limit.unit.endsWith("g") && ["cups", "pills"].includes(a.unit))) && a.value < 25 && over(given.amount * (a.value < 1 ? (a.top ? 1 + a.value : 0) : a.value), given.unit)) return true;
    }
    for (const l of h.loose) if (!l.aside && !l.covered && !l.again && !h.amounts.some((a) => a.at === l.at && used.has(a)) && !(claimed.has(l.value) && !h.amounts.some((a) => a.unit && a.value === l.value)) && !(l.thing && !eaten) && !(l.value === limit.amount && l.quoted) && !(ASKED.has(what) && line.dir === "less" && l.value >= limit.amount) && !foreign(l, what) && !(what === "weight" && h.pair && l.whose?.includes("person"))) return true;
  }
  if (!cap) return false;
  // Salt is not sodium, and grams of it are left open. Nobody weighs salt in milligrams: those are read off a label, and there they are sodium. And whatever salt it is, there is less sodium in it. A drink that was named without its size is a mug of 350 mL, "a bit more" is a third of it all and "half of another" is half.
  if (what === "sodium" && last.topics.includes("salt") && !last.topics.includes("sodium") && last.amounts.some((a) => !a.aside && a.unit !== "mg" && suits(what, a.unit, limit.unit))) return true;
  if (what === "acetaminophen" && last.amounts.some((a) => a.unit === "pills")) return true;
  return (what === "drinks" && last.sips > 0 && over((turn(given.amount, given.unit, "mL") ?? 0) + last.sips * 350, "mL")) || (last.extra > 0 && meets(line, given.amount * last.extra, given.unit) !== "no");
}

/** "It's only been two hours" is said while it lasts, "only an hour, around three" when it is over. */
const GOES_ON = /\bbeen\b|\bstill\b|so far|\bllev|hasta ahora|todav[ií]a|째|아직|지금까지|已[經经]|到現在|到现在|還沒|还没|(?<![a-zà-ỹđ])đã(?![a-zà-ỹđ])|vẫn|уже|до сих пор|ещё не|еще не/i;
/** Ate or drank, so it is told and not asked. */
const TOOK = /\b(?:drank|had|ate|tom[eé]|beb[ií]|com[ií])\b|마[셨시]|먹|[喝吃]|uống|(?<![a-zà-ỹđ])ăn(?![a-zà-ỹđ])|выпи|съе/i;
/** Said of a gain: it took one day, whatever the scale showed last week. Folded text. */
const IN_A_DAY = /(?:since|from) (?:yesterday|last night)|than yesterday|overnight|\bin (?:just )?(?:a|one|1|a single) (?:day|night)\b(?!,? ?(?:and|\d|or|a half))|in (?:the last |the past )?24 hours|\b(?:de|desde) (?:ayer|anoche)\b|que ayer\b|\ben (?:solo )?(?:un|1) (?:solo )?dia\b(?! (?:y|o|\d))|\ben una noche\b|de un dia (?:para|a) otro|de la noche a la manana|(?:어제|간밤)(?:부터|보다|에서)|하루 ?(?:만에|사이|새)|밤새|[從比由自](?:昨天|昨晚)|一(?:天|夜|晚)(?:就|內|之內|之間|裡|多了)|(?:tu|so voi|hon) hom qua|\btrong (?:mot|1|vong mot|vong 1) (?:ngay|dem)\b(?! (?:ruoi|\d|va|hay))|\bqua (?:mot )?dem\b|(?<![а-я])со вчера|чем вчера|after (?:just |only )?(?:a|one) day|(?:than|compared (?:to|with)) (?:yesterday|the day before)|despues de (?:solo )?un dia|(?:que|con) el dia anterior|comparad[oa] con ayer|전날 ?(?:보다|대비)|[比跟和]前一天|\b(?:so voi|hon) (?:ngay )?hom (?:qua|truoc)\b|чем (?:накануне|днем раньше)|по сравнению с (?:предыдущим|прошлым) днем|하루 ?(?:뒤|차이|지나)|隔了?一天|才一天|過一天|\b(?:chi )?sau (?:chi )?(?:mot|1) ngay|за (?:один |одни |1 )?(?:день|сутки|ночь)(?! (?:и|\d|или))|по сравнению со вчера/;
/** Said of a gain: it took a week, or some days of one. Folded text. */
const IN_A_WEEK = /\b(?:since|from|than|over|in|for|all|per) (?:the |this |last |a |one |past |whole |entire )*(?:week|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|\b(?:this|last|all|whole|entire|for the) week\b|\b(?:weekly|for the week)\b|\b(?:en|de|desde|que) (?:toda )?(?:la |una |esta |el )?(?:semana|lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b|(?:지난|이번|한|일) ?주|일주일|주간|[월화수목금토일]요일(?:보다|부터|에 ?비해)|(?:上|這|一|本|整)個?(?:[週周]|禮拜|星期)|[週周](?:以來|內)|(?:за|с прошлой|на этой|за эту|за всю|в) недел[юиь]|(?<![а-я])с (?:понедельника|вторника|среды|четверга|пятницы|субботы|воскресенья)|\b(?:tuan (?:nay|truoc|qua)|(?:mot|ca|trong) tuan|(?:tu|so voi|hon) (?:thu (?:hai|ba|tu|nam|sau|bay)|chu nhat))\b/;
/** More on top of it, and no second reading. */
const AND_THEN_MORE = /\b(?:another|more|on top|plus|additional|extra|then)\b|\b(?:otr[oa]s?|mas|ademas|luego)\b|또|더(?= ?(?:늘|쪘|찌))|추가|거기에|又|再|另外|加上|\b(?:them|nua|roi)\b|(?<![а-я])(?:еще|потом|плюс еще)(?![а-я])/;
/** Two gains, one of a day and one of a week. @param {string} said @param {Claim[]} typed @returns {{ day: Claim, week: Claim } | null} */
function dayAndWeek(said, typed) {
  if (typed.length !== 2 || typed.some((c) => c.item?.at === undefined || c.item.aside || c.item.quoted)) return null;
  const { f } = plain(said), cuts = [...f.matchAll(/[.,;:!?。、](?!\d)| (?:and|but|y|e|pero|и|а|но|va|con|nhung|ma) |(?<=[가-힣](?:고|는데|지만|며)) /g)].map((m) => m.index), [a, b] = typed.map((c) => /** @type {number} */ (c.item?.at));
  if (AND_THEN_MORE.test(f.slice(Math.min(a, b), Math.max(a, b)))) return null;
  // "3 lb this week, and 2.5 lb more since yesterday": the word may stand behind it. "More than yesterday" and "어제보다 더" only compare.
  const later = /** @type {{ at: number, text: string }} */ ((a > b ? typed[0] : typed[1]).item), stop = Math.min(f.length, ...cuts.filter((x) => x >= later.at + later.text.length)), opens = Math.max(0, ...cuts.filter((x) => x < later.at));
  if (!/보다/.test(f.slice(opens, later.at)) && AND_THEN_MORE.test(f.slice(later.at + later.text.length, stop).replace(/\bmore than\b|\bmas (?:que|de)\b|\bhon\b.*$/g, " "))) return null;
  const of = (/** @type {Claim} */ c) => { const at = /** @type {number} */ (c.item?.at), from = Math.max(0, ...cuts.filter((x) => x < at)), to = Math.min(f.length, ...cuts.filter((x) => x >= at + (c.item?.text.length ?? 0))), own = f.slice(from, to); return typed.some((o) => o !== c && /** @type {number} */ (o.item?.at) >= from && /** @type {number} */ (o.item?.at) < to) ? "" : IN_A_DAY.test(own) ? "day" : IN_A_WEEK.test(own) ? "week" : ""; };
  const [x, y] = typed.map(of);
  return x === "day" && y === "week" ? { day: typed[0], week: typed[1] } : x === "week" && y === "day" ? { day: typed[1], week: typed[0] } : null;
}
/** The day a gain is counted from: what stands right before it, and right behind it. Folded text. */
const BASE_DAY = [/(?:\b(?:than|from|since|versus|vs\.?|over|compared (?:to|with))(?: (?:on|last|the|this|it was|i was))*|\b(?:que|desde|de|del|contra|comparad[oa] con)(?: (?:el|la|este|esta))?|[比從自跟](?:起|上|較)?(?:上?[週周個]|這)?|\b(?:hon|so voi|tu|ke tu)(?: (?:hom|ngay|luc))*|(?<![а-я])(?:чем|со?|от|по сравнению со?)(?: (?:в|во|прошл[а-я]+|было в))*) ?$/, /^ ?(?:에 ?)?(?:보다|대비|비해|부터|이후|에서)|^(?:以來|以後|起|之後)/];
/** Since something that has no date. Folded text. */
const SINCE_VISIT = /\bsince (?:(?:my|the|our|his|her|that) )?(?:last |previous |first )?(?:check-?up|visit|appointment|weigh-?in|doctor|discharge|surgery|operation|hospital|clinic|time|i (?:left|got|came|saw|went)|he|she|we)\b|\bdesde (?:mi |la |el |su |que )+(?:ultim[oa] )?(?:cita|consulta|visita|control|revision|chequeo|alta|cirugia|operacion|vez|sali|salio|vi\b|fui)|(?:지난|마지막|저번) ?(?:번 ?)?(?:검진|진료|방문|외래|병원|측정)[^.?!]{0,8}(?:이후|부터|뒤|후|보다)|퇴원(?:하고|한 ?(?:뒤|후|이후)|후| 이후)|(?:上次|最近一次|出院)[^,?!，。？！]{0,8}(?:以來|以来|之後|之后|以後|以后|後|到現在|到现在|開始)|\btu (?:lan |khi |hom |ngay )?(?:truoc |di )?(?:kham|tai kham|xuat vien|gap bac si|phau thuat)|(?<![а-я])(?:с|после) (?:моего |ее |его )?(?:прошл|последн|предыдущ)?[а-я]* ?(?:осмотр|визит|прием|выписк|операци|обследован|взвешиван)/;
/** A second question that goes on where the first one stopped. */
const ONTOP = /^\W*(?:(?:and|plus|also|then|another|more|y|más|mas|además|también|luego|otr[oa]s?|và|thêm|rồi|cộng|и|ещё|еще|плюс|потом|а потом)(?![\p{L}])|그리고|또|거기에|그 ?(?:다음|뒤|후)|추가|이어서|還有|还有|又|再|另外|後來|然後|和)/iu;

/** A unit on the next serving can finish a bare food list in the preceding turn.
 * Only use a unit actually typed there, and only on clearly labelled amounts.
 * @param {string[]} turns @param {string} what */
function continued(turns, what) {
  const last = turns[turns.length - 1], together = turns.join("; ");
  if (turns.length !== 2 || !ONTOP.test(last) || !["sodium", "drinks"].includes(what)) return together;
  const unit = what === "sodium" ? "mg" : "mL";
  if (!original(last).amounts.some((a) => a.unit === unit)) return together;
  const { f, raw, amounts } = original(turns[0]);
  if (!amounts.length || amounts.some((a) => a.unit || a.value < 50 || a.value >= 10000)) return together;
  if (!amounts.every((a, i) => {
    const name = f.slice(i ? amounts[i - 1].end : 0, a.at).trim();
    return name.search(FOODS) >= 0 || name.search(DRINKS) >= 0 || name.search(DRINKS_VI) >= 0;
  })) return together;
  const list = amounts.reverse().reduce((s, a) => s.slice(0, a.end) + " " + unit + s.slice(a.end), raw);
  return list + "; " + last;
}

/** @param {Sheet} sheet @param {Args} args @param {{ said: string | string[], now?: Date }} context @param {Set<object>} used takes in every number that went into the arithmetic @returns {Result} */
function compare(sheet, args, { said, now = new Date() }, used) {
  if (args.what === "generator-distance" && Array.isArray(said) && said.length > 1 && previousPlace(original(said.join("; ")).f)) said = said.join("; ");
  const what = args?.what, heard = listen(said, what), take = (/** @type {({ item?: Claim["item"], span?: Span | null } | Part)[]} */ all) => { for (const c of all) for (const one of "item" in c ? [c.item, ...(c.item?.parts ?? []), c.span] : [c]) if (one) used.add(one); }, aside = (/** @type {Parameters<typeof foreign>[0]} */ item) => foreign(item, what);
  now = moment(heard.last.now, now);
  let lines = limitsOf(sheet).filter((l) => l.what === what);
  // A question about the freezer alone is answered by the freezer's line.
  const place = ["fridge", "freezer"].filter((p) => heard.last.topics.includes(p)), near = lines.filter((l) => l.then?.from === place[0]);
  if (place.length === 1 && near.length) lines = near;
  const no = (/** @type {Reason} */ reason) => /** @type {Result} */ ({ ok: false, reason, ask: ASK[reason], lines: lines.map((l) => l.n), call: callFor(sheet, lines[0] ?? null) });
  if (!lines.length) return no("no-limit");
  // "172 this morning, 171 yesterday, 170 this time last week": the whole list says more than any two of its numbers.
  const list = what === "weight" ? listed(heard, args, now) : null;
  if (list) {
    const gains = lines.filter((l) => l.dir === "up" || l.dir === "down"), as = (/** @type {string} */ unit) => gains.map((line) => ({ line, ...change(list, unit, /** @type {any} */ (line)) })), heavy = list.every((e) => e.value >= 100), unit = list[0].unit ?? (heavy ? "lb" : "kg"), other = list[0].unit ? null : as(heavy ? "kg" : "lb");
    // They gave no unit. That matters only when pounds and kilos end on two sides, and what only one of them leaves open stays open.
    const judged = as(unit).map((j, i) => (j.met === "no" && other?.[i].met === "maybe" && other[i].days <= (j.line.span?.n ?? 0) * (j.line.span?.unit === "week" ? 7 : 1) ? { ...j, met: /** @type {Met} */ ("maybe") } : j));
    const side = (/** @type {typeof judged} */ all) => (all.some((j) => j.met === "yes") ? "yes" : all.some((j) => j.met === "maybe" && j.days <= (j.line.span?.n ?? 0) * (j.line.span?.unit === "week" ? 7 : 1)) ? "maybe" : "no");
    if (other && side(other) !== side(judged)) return no("need-unit");
    for (const { item } of list) used.add(item);
    if (judged.every(({ line, gain, met }) => met === "no" && (line.dir === "up" ? gain < 0 : gain > 0))) return no("no-limit");
    const days = list[list.length - 1].day - list[0].day, found = report(sheet, judged, { amount: 0, unit, days }, days), shown = judged.find((j) => found.ok && j.line.n === found.line);
    return found.ok && shown ? { ...found, given: { amount: shown.gain, unit, days: shown.days } } : found;
  }
  if (ASKED.has(what)) {
    const judged = judge(lines, args, heard);
    if (typeof judged === "string") return no(judged);
    take(judged.used);
    return report(sheet, judged.lines, judged.given);
  }

  const pool = [...heard.pool];
  /** @type {Claim[]} */ let claimed = [];
  for (const item of args.amounts ?? []) {
    const found = witness(pool, item?.amount, item?.unit, what);
    if (typeof found === "string") return no(found);
    claimed.push(found);
  }
  /** @type {(Time | Span)[]} */ let when = [];
  for (const claim of [args.since, args.over].filter(Boolean)) {
    const found = matchTime(heard, String(claim));
    if (!found) return no("not-said");
    when.push(...found);
  }
  // Six hours of sleep are no power cut: what was typed about something else is not compared, whoever asks.
  const claims = claimed.length + when.length;
  claimed = claimed.filter((c) => !(c.item && aside(c.item)) && !(c.span && aside(c.span))); when = when.filter((t) => !aside(t));
  if (!heard.named || (claims && !claimed.length && (!when.length && args.was === undefined))) return no("no-limit");

  if (measures(lines[0].unit) === "time") {
    if (claimed.some(({ unit }) => !HOURS[unit])) return no("need-unit");
    // The claims are witnessed by now. What counts is everything that was typed.
    const asked = [...when, ...claimed.map((c) => c.span)], earlier = heard.texts.filter((h) => h !== heard.last && asked.some((t) => t && ([...h.times, ...h.spans].includes(/** @type {any} */ (t)))));
    const all = [heard.held, ...earlier.filter((h) => h !== heard.held && !heard.held.periods.length)].reduce((sum, h) => ({ times: [...sum.times, ...h.times], spans: [...sum.spans, ...h.spans], periods: [...sum.periods, ...h.periods] }), /** @type {Said} */ ({ times: [], spans: [], periods: [] }));
    // "28 days is the limit, mine is 31": the limit said back is no length of anything.
    const limit = (/** @type {Span} */ s) => lines.some((l) => convert(s.n, `${s.unit}s`, l.unit) === l.amount), back = (/** @type {Span} */ s) => !!s.allowed || (!!s.quoted && limit(s)), own = all.spans.filter((s) => !back(s));
    const { lengths, clocks, days } = lasted(all, now, what !== "power-out", all.periods.length || all.times.some((t) => !t.ended) || own.some((s) => !s.day) ? back : () => false, limit);
    const first = lengths.length ? lengths : clocks.length ? clocks : days;
    if (!first.length) return no("need-time");
    if (first !== lengths) used.add(BY_CLOCK);
    const verdict = (/** @type {Line} */ line, /** @type {Reach} */ [lo, hi]) => (meets(line, lo, "hours") === "yes" ? "yes" : meets(line, hi, "hours") === "no" ? "no" : "maybe");
    // "Only an hour, around three" is over and done, so the clock says nothing more. Else one clock time is the second witness.
    // But "out from 8 to 9, and again at 10" goes on since 10. And insulin that has been out since last month is not judged by its two hours in a bag.
    const went = all.times.some((t) => t.began) && (all.periods.length > 0 || GOES_ON.test(heard.last.typed)), rest = [...((own.filter((s) => !s.day).every((s) => s.only) || all.periods.length) && !went ? [] : clocks), ...(what === "insulin-warm" && first !== days ? days.filter(([lo, hi]) => !first.some(([a, b]) => a <= hi && b >= lo)) : [])];
    // "The power is out tonight" does not say since when, so it is never enough for hours.
    const bare = first === days && lines[0].unit === "hours";
    const judged = lines.map((line) => {
      const mets = new Set(first.map((range) => verdict(line, range)));
      return { line, met: /** @type {Met} */ (mets.size > 1 ? "maybe" : mets.has("yes") ? "yes" : mets.has("no") && !bare && (first === clocks || rest.every((range) => verdict(line, range) === "no")) ? "no" : "maybe") };
    });
    take(all.spans.map((span) => ({ item: null, span })));
    return report(sheet, judged, { amount: Number(Math.min(...first.map((r) => r[2])).toFixed(1)), unit: "hours" });
  }

  const fits = (/** @type {string | null} */ unit) => suits(what, unit, lines[0].unit);
  const body = (/** @type {number} */ value, /** @type {string} */ unit) => what === "weight" && (convert(value, unit, "kg") ?? 0) >= 25;
  let unit = claimed[0]?.unit, value = 0, swapped = false;
  /** How much the change can be, when a weight was "over 152" or "148 to 150". @type {[number, number]} */ let reach = [0, 0];
  if (args.was !== undefined || args.is !== undefined) {
    if (args.was === undefined || args.is === undefined) return no("need-amount");
    if ([args.was, args.is].every((n) => { const all = heard.pool.filter((p) => p.value === n); return all.length > 0 && all.every((p) => p.item && aside(p.item)); })) return no("no-limit");
    const was = witness(pool, args.was, args.unit, what, heard.pool);
    if (typeof was === "string") return no(was);
    const is = witness(pool, args.is, args.unit ?? was.unit, what, heard.pool);
    if (typeof is === "string") return no(is);
    const { pair } = heard, turned = pair && args.was !== args.is && pair.was === args.is && pair.is === args.was;
    if (turned && pair.sure) return no("not-said");
    unit = is.unit; value = tidy(is.value - was.value);
    const [from, to] = [was, is].map(({ item, value: v }) => (item?.low !== undefined || ["more", "less", "most", "bit"].includes(item?.bound ?? "") ? (item?.bound === "bit" ? [v, v * 1.005] : ends({ ...item, value: v })) : [v, v]));
    reach = was.item?.jin && is.item?.jin && ![was, is].some(({ item }) => ["more", "less", "most"].includes(item?.bound ?? "")) ? [tidy(to[0] - from[0]), tidy(to[1] - from[1])] : [tidy(to[0] - from[1]), tidy(to[1] - from[0])];
    take([was, is]);
    // Falling weight that nobody called a loss may be two numbers in the wrong order.
    swapped = value < 0 && heard.dir !== "down" && !(pair?.sure && !turned);
    // Only a weight is judged by its change. A fever that was 101 and is 99 has been 101, and what someone drank so far is the later number.
    if (what !== "weight") claimed.push(...(lines[0].type === "cap" ? [is] : [was, is]));
  } else {
    if (!claimed.length) return no("need-amount");
    if (claimed.some((c) => !fits(c.unit))) return no("need-unit");
    if (claimed.some((c) => body(c.value, c.unit))) return no("need-amount");
    unit = claimed[0].unit;
  }
  if (!unit || !fits(unit)) return no("need-unit");
  const typed = heard.last.amounts.filter((a) => fits(a.unit) && !body(a.value, /** @type {string} */ (a.unit))).map((a) => ({ value: a.value, unit: /** @type {string} */ (a.unit), item: a }));

  if (what === "weight") {
    const paired = args.was !== undefined, gains = lines.filter((l) => l.dir === "up" || l.dir === "down");
    // "Up 1 lb since yesterday, 2 lb since Sunday": the second holds the first, and each of them has a line of its own.
    const both = paired || heard.dir === "down" ? null : dayAndWeek(heard.last.typed, typed);
    if (both && gains.every((l) => l.dir === "up")) {
      const weekly = (turn(both.week.value, both.week.unit, both.day.unit) ?? 0) >= both.day.value ? both.week : both.day, rows = gains.map((line) => ({ line, own: line.span.unit === "day" && line.span.n < 3 ? both.day : weekly }));
      // "4.5 lb this week, 1 lb since yesterday": the other 3.5 may have come on one day too.
      const rest = tidy((turn(both.week.value, both.week.unit, both.day.unit) ?? 0) - both.day.value), judged = rows.map(({ line, own }) => { const met = reaches(line, own); return { line, met: /** @type {Met} */ (met === "no" && own === both.day && rest > 0 && reaches(line, { ...both.day, value: rest }) !== "no" ? "maybe" : met), v: own.value }; }), near = (/** @type {typeof rows[number]} */ { line, own }) => (turn(own.value, own.unit, line.unit) ?? 0) / line.amount, row = rows.find((_, i) => judged[i].met === "yes") ?? rows.reduce((a, b) => (near(b) > near(a) ? b : a)), days = row.own === both.day && row.line.span.unit === "day" ? 1 : 7;
      take([...claimed, ...typed]);
      return report(sheet, judged, { amount: row.own.value, unit: row.own.unit, days }, days);
    }
    // Amounts that were typed but left out of the claim can only make it worse, never better.
    const mine = paired ? null : gains.map((line) => settle(line, claimed, gains)), all = paired || typed.length <= claimed.length ? mine : gains.map((line) => settle(line, typed, gains));
    take(paired ? [] : [...claimed, ...typed]);
    // They say how much it was, and it is not what lies between the two weights.
    const differs = paired && heard.last.pair ? typed.filter((c) => !c.item?.quoted) : [];
    if (mine) { value = mine[0].amount; unit = mine[0].unit; }
    if (!paired && heard.dir === "down") value = -value;
    // "Today" is when they stood on the scale, not how long it took. With two weights, nobody has said then since when.
    const today = (/** @type {Said} */ s) => !s.spans.length && !s.periods.length && s.times.every((t) => t.day === 0), whole = (/** @type {Said} */ s) => today(s) && s.times.every((t) => t.hi - t.lo > 1400);
    const held = paired && whole(heard.held) ? (heard.texts.findLast((h) => h.spans.length + h.times.length && !whole(h)) ?? { times: [], spans: [], periods: [] }) : heard.held;
    const named = { times: /** @type {Time[]} */ (when.filter((t) => "lo" in t)), spans: /** @type {Span[]} */ (when.filter((t) => "n" in t)), periods: [] }, apart = paired ? heard.pair?.days : undefined;
    // "175 last week, 180 yesterday, 184 today, so 4 pounds since yesterday."
    const daily = !paired && claimed.length === 1 && typed.length < 2 && claimed.every((c) => { const at = c.item?.at, { f } = plain(heard.last.typed); if (at === undefined) return false; const from = f.slice(0, at).search(/[^.,;:!?。，；：！？]*$/), to = f.slice(at).search(/[,;:!?。，；：！？]|\.(?!\d)|$/); return IN_A_DAY.test(f.slice(from, at + to)); });
    // "Thursday at 6 I stood on the scale, and Friday at 6 I was four pounds heavier": from the first day to the last.
    const on = [...new Set(held.times.filter((t) => t.weekday !== null).map((t) => /** @type {number} */ (t.weekday)))], days2 = held.times.filter((t) => t.weekday !== null), between = on.length === 2 ? plain(heard.last.typed).f.slice(/** @type {number} */ (days2[0].at), /** @type {number} */ (days2.find((t) => t.weekday === on[1])?.at)) : "";
    // "On Friday I was four pounds heavier than Thursday": from the second day to the first.
    const bases = on.map((w) => days2.some((t) => { const { f } = plain(heard.last.typed), at = /** @type {number} */ (t.at); return t.weekday === w && (BASE_DAY[0].test(wordsBefore(f, at, 34)) || BASE_DAY[1].test(f.slice(at + t.text.length))); })), across = paired || on.length !== 2 ? null : bases[0] !== bases[1] ? (bases[0] ? on[1] - on[0] : on[0] - on[1]) + (bases[0] ? (on[1] < on[0] ? 7 : 0) : (on[0] < on[1] ? 7 : 0)) : /\b(?:than|from|since|versus|compared)\b|\bque el|\bdesde\b|보다|[比跟]|\bso voi\b|\bhon\b|чем|(?<![а-я])со?(?![а-я])/.test(between) ? (on[0] - on[1] + 7) % 7 : (on[1] - on[0] + 7) % 7;
    const known = apart ?? (daily ? 1 : across ?? (held.spans.every((s) => s.quoted === true) && !held.times.length && !held.periods.length && SINCE_VISIT.test(plain(heard.last.typed).f) ? null : daysOf(held, now))), days = !when.length || today(named) ? known : daysOf(named, now);
    // A second or an hour without a dated weighing cannot establish a daily gain.
    // "Over a second period", "a second day": one more of them, no second on the clock.
    const nth = held.spans.some((s) => s.text === "a second" && /^ (?!ago|later|and|or|but|after|before|since|when|it|i|he|she|we|they)[a-z]/.test(plain(heard.last.typed).f.slice((s.at ?? 0) + s.text.length)));
    if (!paired && !nth && days !== null && days <= 1 / 24 + 1e-6 && !held.times.some((t) => t.day !== null || t.weekday !== null || t.on)) return no("need-time");
    const judged = gains.map((line, i) => {
      const v = line.dir === "up" ? value : -value, most = line.span.n * (line.span.unit === "week" ? 7 : 1);
      let met = mine && all ? (v < 0 ? "no" : mine[i].met === "no" && all[i].met !== "no" ? "maybe" : mine[i].met) : meets(line, v, /** @type {string} */ (unit));
      if (paired && reach.some((r) => meets(line, line.dir === "up" ? r : -r, /** @type {string} */ (unit)) !== met)) met = "maybe";
      if (met === "no" && swapped && meets(line, Math.abs(v), /** @type {string} */ (unit)) !== "no") met = "maybe";
      // Two gains may be two readings of one, or of two days: "1 kg since yesterday, 2 kg since Monday". Only one that passes alone is certain.
      if (met === "yes" && !paired && joinedUp(claimed).length > 1 && !joinedUp(claimed).some((c) => reaches(line, c) === "yes")) met = "maybe";
      if (met === "no" && differs.some((c) => reaches(line, c) === "yes")) met = "maybe";
      if (met === "yes" && days !== null && days > most) met = "maybe";
      // They named a shorter time than the one that was passed on.
      return { line, met: /** @type {Met} */ (met), v, ...(met === "maybe" && days !== null && known !== null && known < days && known <= most && { doubt: true }) };
    });
    if (judged.every((j) => j.v < 0 && j.met === "no")) return no("no-limit");
    if (days === null && judged.some((j) => j.met !== "no")) {
      // A direct report that the scale has crossed a threshold warrants its call line.
      // Do not invent an elapsed day in the amount we display.
      const current = /(?:체중계|저울)[이가은는]? ?\d+(?:\.\d+)? ?(?:파운드|킬로(?:그램)?|키로|lb|kg) ?이상 ?(?:올라갔|올랐|늘었|증가했)/;
      if (!current.test(plain(heard.last.typed).f) || !judged.some((j) => j.met === "yes")) return no("need-time");
    }
    return report(sheet, judged, { amount: value, unit, days }, days);
  }

  const cap = lines[0].type === "cap";
  if (!cap) {
    const values = what === "blood-pressure" ? [claimed.reduce((a, b) => (b.value > a.value ? b : a))] : claimed;
    const left = what === "blood-pressure" ? [] : typed.filter((a) => !claimed.some((c) => c.item === a.item || c.item?.parts?.includes(a.item)));
    const judged = lines.map((line) => {
      const met = values.map((c) => reaches(line, c)), rest = left.map((c) => reaches(line, c));
      return { line, met: /** @type {Met} */ (met.includes("yes") ? "yes" : met.includes("maybe") || rest.some((m) => m !== "no") ? "maybe" : "no") };
    });
    take([...values, ...left]);
    const top = judged.find((j) => j.met === "yes") ?? judged[0], shown = values.reduce((a, b) => ((top.line.dir === "at-most" ? b.value < a.value : b.value > a.value) ? b : a));
    return report(sheet, judged, { amount: shown.value, unit: shown.unit });
  }
  const since = SINCE.test(String((Array.isArray(said) ? said[said.length - 1] : said) ?? "")), long = heard.last.times.filter((t) => (t.day !== null && t.day < -1) || (since && (t.weekday !== null || t.on || (t.day === -1 && t.lo < 1080))));
  const days = daysOf({ times: [...long, ...when.filter((t) => "lo" in t)], spans: heard.last.spans.filter((s) => s.quoted !== true && !(s.day && s.unit === "day")), periods: heard.last.periods }, now) ?? 1, yesterday = since && long.some((t) => t.day === -1);
  const salts = plain(String((Array.isArray(said) ? said[said.length - 1] : said) ?? "")).f;
  const salted = (/** @type {Claim} */ c) => { const own = c.item?.whose?.filter((id) => id === "salt" || id === "sodium"); return own?.[0] === "salt"; };
  const salty = what === "sodium" && heard.last.topics.includes("salt") && (!heard.last.topics.includes("sodium") || (claimed.some(salted) && claimed.every((c) => salted(c) || c.item?.quoted === true))) && !claimed.every((c) => c.unit === "mg" && c.item?.at !== undefined && (c.item.quoted === true || SALT.test(clauseOf(salts, c.item.at, c.item.at + c.item.text.length)))), given = { amount: 0, unit };
  return report(sheet, lines.map((line) => {
    const mine = settle(line, claimed, lines, used), all = typed.length ? settle(line, typed, lines, used) : mine;
    // A cap is only ever passed: what one hearing finds over, the other cannot take back.
    let met = mine.met === all.met ? mine.met : mine.sure || all.sure ? "yes" : "maybe";
    given.amount = mine.amount; given.unit = mine.unit;
    // Salt is not sodium, and two days are not one: over by the number is not over for certain.
    if (met === "yes" && (salty || (line.per === "day" && (days > 1 || yesterday || ([0, -1].every((day) => heard.last.times.some((t) => t.day === day)) && claimed.some((c) => c.item?.total)))))) met = "maybe";
    return { line, met: /** @type {Met} */ (met) };
  }), given);
}

/** The weights that were typed day by day, when they are such a list, and when what a helper passed on belongs to it. Two that hear() took for a pair are judged as a pair. @param {ReturnType<typeof listen>} heard @param {Args} args @param {Date} now */
function listed({ last }, args, now) {
  const list = weighings(last, plain(last.typed).f, now);
  if (!list || (list.length === 2 && last.pair?.unit && last.pair.sure)) return null;
  const known = (/** @type {number | undefined} */ n) => n === undefined || list.some((a) => a.item.value === n || Math.abs(a.value - n) < 1e-6 || list.some((b) => Math.abs(Math.abs(a.value - b.value) - n) < 0.051));
  return [args.was, args.is, ...(args.amounts ?? []).map((a) => a?.amount)].every(known) ? list : null;
}

/** As much as the line allows. @param {Line} line @param {Claim} c */
const atLimit = (line, c) => { const v = turn(c.value, c.unit, line.unit); return v !== null && Math.abs(v - line.amount) <= (c.unit === line.unit ? 1e-6 : line.amount * 0.02); };

/** 2 lb 8 oz is one amount, and so are the bottles of one pack. @param {Claim[]} claims @returns {Claim[]} */
function joinedUp(claims) {
  /** @type {Claim[]} */ const lumps = [];
  for (const c of claims) {
    const pack = c.item?.pack, last = lumps[lumps.length - 1], lump = pack ? lumps.find((l) => l.item?.pack === pack) : c.item?.joined && !c.item.parts && last ? last : null;
    if (lump) { lump.value = tidy(lump.value + (turn(c.value, c.unit, lump.unit) ?? 0)); lump.items?.push(c.item); } else lumps.push({ ...c, items: [c.item] });
  }
  return lumps;
}

/** @typedef {{ lo: number, hi: number, amount: number, unit: string, met: Met }} Way  one way the amounts can go together: at least and at most, as said, and what that means for the line */

/** Adds amounts the way they were said. When there is more than one way, all of them must agree. An amount as large as the limit is a quotation when the words say so; when it only could be one, it is tried both ways.
 * @param {Line} line @param {Claim[]} claims @param {Line[]} [lines] every line whose number may be quoted @param {Set<object>} [used] takes in what was added up @returns {{ met: Met, amount: number, unit: string, sure: boolean }} sure: over whatever else was typed */
function settle(line, claims, lines = [line], used = new Set()) {
  const lumps = joinedUp(claims), but = (/** @type {(c: Claim) => boolean} */ drop) => { const rest = lumps.filter((c) => !drop(c)); return rest.length ? rest : lumps; };
  const limit = (/** @type {Claim} */ c) => lines.some((l) => atLimit(l, c));
  const own = but((c) => !!c.item?.advice || (c.item?.quoted === true && (limit(c) || !!c.item.whose?.some((id) => id === "others" || id === "person")))), told = own.filter((c, i) => !c.item?.quoted && !c.item?.unlikely && !(limit(c) && !c.item?.added && !own[i + 1]?.item?.added));
  const sets = [...(told.length ? [told] : []), ...(told.length === own.length ? [] : [own])].map((set) => waysOf(line, set, used)), all = sets.flat();
  const met = all.every((w) => w.met === all[0].met) ? all[0].met : "maybe";
  // Food and drink only add up, so one amount that is over by itself is over.
  const sure = line.type === "cap" && (told.some((c) => reaches(line, c) === "yes") && !told.some((c) => c.item?.total === "all" && reaches(line, c) !== "yes"));
  return { met: sure ? "yes" : met, amount: all[0].amount, unit: all[0].unit, sure };
}

/** @param {Line} line @param {Claim[]} claims @param {Set<object>} used @returns {Way[]} the likeliest first */
function waysOf(line, claims, used) {
  /** @typedef {{ lo: number, hi: number, value: number, unit: string, item: Claim["item"], items: Claim["items"], open: boolean }} Part  lo and hi in the unit of the line, value as it was said */
  const into = (/** @type {number} */ v, /** @type {string} */ unit) => turn(v, unit, line.unit) ?? 0;
  const sum = (/** @type {Part[]} */ parts) => {
    const own = parts.find((p) => p.unit === line.unit)?.unit ?? parts[0].unit, unit = parts.every((p) => p.unit === parts[0].unit) ? parts[0].unit : own, from = parts.find((p) => p.unit !== line.unit)?.unit;
    const [lo, hi] = /** @type {("lo" | "hi")[]} */ (["lo", "hi"]).map((end) => tidy(parts.reduce((all, p) => all + p[end], 0))), mets = [lo, hi].map((v) => meets(line, v, line.unit, from));
    return { lo, hi, amount: total(parts, unit), unit, met: mets[0] === mets[1] && !parts.some((p) => p.item?.doubt) ? mets[0] : /** @type {Met} */ ("maybe") };
  };
  /** Is it the sum of these, as people round? @param {Part} whole @param {Part[]} some */
  const adds = (whole, some) => some.length > 1 && Math.abs(whole.hi - some.reduce((all, p) => all + p.hi, 0)) <= whole.hi * 0.03;
  const take = (/** @type {{ items?: Claim["item"][] }[]} */ some) => { for (const { items } of some) for (const item of items ?? []) for (const one of item ? [item, ...(item.parts ?? [])] : []) used.add(one); };
  /** @type {Part[]} */ const parts = [];
  for (const c of claims) {
    const [lo, hi, size] = [...ends({ ...c.item, value: c.value }, c.unit), c.value].map((v) => into(v, c.unit)), part = { lo, hi, value: c.value, unit: c.unit, item: c.item, items: c.items, open: parts.length > 0 && !!c.item && (!c.item.added || !!c.item.again) };
    const last = parts[parts.length - 1], alike = (/** @type {Part} */ p, /** @type {number} */ off) => Math.abs(into(p.value, p.unit) - size) <= Math.max(into(p.value, p.unit), size) * off + 1e-6;
    // Said twice is not twice as much, unless they say so: "one cup and another cup".
    const twin = (c.item?.so || c.item?.again || c.item?.total) && adds(part, parts) ? undefined : c.item?.again && last && alike(last, 0.25) ? last : c.item?.added === "clear" && !c.item.total ? undefined : parts.find((p) => alike(p, p.unit === c.unit ? 0 : 0.02));
    if (!twin) { parts.push(part); continue; }
    take([c]);
    // Two bowls of 1,050 mg, or one that was named twice.
    // "Six cups of 250 ml, so 1.5 liters": that is what the six come to.
    if (!c.item?.again && !c.item?.total && !(c.item?.so && (twin.items?.length ?? 1) > 1) && !(c.item?.pack && twin.item?.pack === c.item.pack)) { parts.push({ ...part, open: true }); continue; }
    // In the line's own unit nothing had to be converted. Else both numbers have to hold.
    if (twin.unit !== c.unit && (twin.unit === line.unit || c.unit === line.unit)) { if (alike(twin, 0.02)) { if (c.unit === line.unit) Object.assign(twin, { lo, hi, value: c.value, unit: c.unit }); } else { twin.lo = Math.min(twin.lo, lo); twin.hi = Math.max(twin.hi, hi); } }
    else { if (hi > twin.hi) { twin.value = c.value; twin.unit = c.unit; } twin.lo = Math.min(twin.lo, lo); twin.hi = Math.max(twin.hi, hi); }
    if (c.item?.total) { take([twin]); twin.item = { .../** @type {any} */ (twin.item), total: c.item.total }; }
  }
  // A total is not one more helping. It is one when a word says so, or when it is the sum of the others.
  const at = parts.findLastIndex((p, i) => p.item?.total === "all" || ((p.item?.so || p.item?.again || p.item?.total) && adds(p, parts.slice(0, i)))), all = sum(parts);
  if (at >= 0) {
    const whole = parts[at], front = parts.slice(0, at), back = parts.slice(at + 1), listed = back.length > 1 && adds(whole, back), inside = back.filter((p) => whole.item?.all && !p.item?.top && !listed), rest = listed ? [] : back.filter((p) => p.item?.added === "clear" && !inside.includes(p));
    // What stands behind the total and was not added is left to open().
    take([...front, whole, ...inside, ...(listed ? back : rest)]);
    // A total that is less than its parts leaves it open which of them is wrong.
    // "In total: 900 mg of soup, 800 of pizza, 500 of chips": the word stands over the list.
    // "In total 1.5 liters: 1 liter of water and 1.2 liters of tea" cannot both be right.
    const named = inside.find((p) => { const some = inside.filter((o) => o !== p); return adds(p, some) || (some.length === 1 && (some[0].items?.length ?? 1) > 1 && Math.abs(p.hi - some[0].hi) <= p.hi * 0.03); });
    if (inside.length && sum(named ? [named] : inside).hi > whole.hi * 1.05) return [sum([whole, ...rest]), sum([...inside, ...rest]), sum([whole, ...inside, ...rest])];
    if (!listed && !front.length && back.length > rest.length + inside.length) return back.some((p) => p.lo > whole.hi) ? [all] : [all, sum([whole, ...rest])];
    return sum(listed ? back : [...front, whole]).lo - (listed ? 0 : whole.lo) > whole.hi * 1.05 ? [sum([whole, ...rest]), sum([...front, ...rest])] : [sum([whole, ...rest])];
  }
  take(parts);
  const twice = parts.findIndex((p, i) => i > 1 && p.item?.added !== "clear" && adds(p, parts.slice(0, i))), most = parts.reduce((a, b) => (b.hi > a.hi ? b : a));
  return [all, ...(twice > 0 ? [sum(parts.filter((_, i) => i !== twice))] : []), ...(parts.some((p) => p.open) ? [sum([most])] : [])];
}

// ---- how hot, how long, how far ------------------------------------------------------------------------------------

/** @typedef {{ value: number, unit: string | null, text?: string } & import("./hear.js").Shade} Part */

/** Right before a number that was read wrong, or that it would have been. Folded text. */
const NOT_SO = /(?:\bmisread (?:it )?(?:as|for)|\b(?:mis)?(?:read|took|mistook) (?:it )?(?:as|for)|\bif it (?:were|was|had been)|\bhad it been|\bwould have been|\blei mal|\bconfundi con|\bsi (?:fuera|hubiera sido)(?: de)?|(?:以為|看成|看錯成|如果|要)是?|(?:doc|nhin|xem) (?:lon|nham)(?: thanh| la)?|\bneu (?:la|len)|(?<![а-я])(?:был[оаи]? бы?|показалось,?(?: что)?|принял[аи]? за|будь|будет))(?: (?:at first|like|de|a|la|об|там))? ?$/;
/** Words that go with a rule that is read out. Folded text. */
const RULE = /sheet|paper|\brules?\b|limit|instructions|manual|\bhoja\b|\bpapel|\breglas?\b|instruccion|종이|안내|규정|기준|적혀|쓰여|써 ?있|紙|單子|規定|上面寫|寫著|\bgiay\b|quy dinh|лист|памятк|бумаг|правил|написано|указано/;
/** Moved away once more. */
const FARTHER = /farther|further|(?:moved?|pushed?|dragged|rolled|carried|pulled|wheeled)[^.?!]{0,40}(?:another|more|back)|más (?:lejos|atrás|allá)|(?:mov[íi]|alej|empuj|corr)[^.?!]{0,40}(?:más|otr[oa]s)|더 (?:뒤로|멀리|떨어|밀|옮)|(?:옮|밀|떨어)[^.?!]{0,16}더|(?:再|又)[^,，。]{0,8}(?:移|搬|推|拉|往|挪|遠|远)|(?:移|搬|推|拉|挪)[^,，。]{0,8}(?:再|多|遠|远)|xa (?:thêm|hơn)|(?:dời|đẩy|kéo|chuyển)[^.?!]{0,30}(?:thêm|nữa)|дальше|(?:отв[её]|отодвин|оттащ|перен[её]с|передвин)[^.?!]{0,40}ещ[её]|ещ[её] на/iu;

/** So far from where it stood, and not from the house: "15 feet closer", "pulled it 10 feet back". Folded text, before the number and right behind it. */
const MOVED = [/(?:\b(?:moved|pulled|pushed|dragged|shifted|rolled|scooted|slid)(?: \S+){0,3}|\b(?:movi|movimos|jale|jalamos|empuj[a-z]+|arrastr[a-z]+|corri|corrimos|acerque|aleje|recorri)(?: \S+){0,3}|(?:移|搬|推|拉|挪|靠近|退)(?:了|近了?|遠了?|後了?)?|\b(?:doi|keo|day|chuyen|dich|lui)(?: \S+){0,4}|(?:двин|тащ|тянул|перен[её]с|перест)[а-я]*(?: \S+){0,3} на) ?$/, /^ ?(?:closer|nearer|farther|further|(?:toward|back|more) (?:to|from|toward|and|so|the|of)|away (?:from (?:where|there|its|that|the (?:old|first))|and|so)\b|(?:mas )?(?:hacia|cerca|lejos|atras|adelante)|(?:쯤|정도)? ?(?:더 )?(?:가까|뒤로|멀리|안으로|이동|옮|밀|당겼|당겨|끌)|(?!太|很|夠|够)\S{0,2}(?:近|遠|過去|回來)|(?:nua |them )?(?:gan|xa|ra xa|vao|lai gan|ve phia)|ближе|дальше|назад|вглубь|в сторону)/];
/** What a text holds for one of the three: lists of parts that add up, such as 5 feet 6 inches. @param {string} what @param {Heard & { typed?: string }} heard @returns {Part[][]} */
function readings(what, heard) {
  const about = heard.topics.includes(what), sizes = what === "boil-time" ? ["seconds", "minutes", "hours"] : what === "insulin-temp" ? ["F", "C"] : ["feet", "m", "yards", "inches", "cm"];
  const all = what === "boil-time" ? heard.spans.filter((s) => s.of === "boil" || (!about && !s.of)).map((s) => ({ ...s, value: s.n, unit: `${s.unit}s` })) : heard.amounts;
  /** @type {Part[][]} */ const groups = [];
  const { f } = plain(heard.typed ?? ""), moved = (/** @type {Part & { text?: string }} */ p) => what === "generator-distance" && p.at !== undefined && ((MOVED[0].test(wordsBefore(f, p.at, 40)) && !/ (?:to|at|within|con|den|cach|a|hasta|до|в)(?: (?:about|only|unos|solo|cua|cua so|nha|khoang|примерно))? ?$/.test(wordsBefore(f, p.at, 22)) && !/^ (?:away )?(?:from|de (?:l[ao]s?|mi)|del|от) /.test(f.slice(p.at + (p.text ?? "").length))) || (MOVED[1].test(f.slice(p.at + (p.text ?? "").length)) && f[p.at - 1] !== "比"));
  for (const part of all.filter((a) => sizes.includes(a.unit ?? ""))) {
    const last = groups[groups.length - 1];
    if (part.joined && last) last.push(part);
    // "15 feet from the door, and then 12 feet farther", "40 seconds, and then 25 more": it may be both together, and there may have been a step back.
    else if (last && !part.aside && !last[0].aside && ((what === "boil-time" && part.more) || (what === "generator-distance" && !previousPlace(f) && ((part.top && FARTHER.test(heard.typed ?? "")) || moved(part))))) last.push({ ...part, doubt: true });
    else groups.push([part]);
  }
  // "72 F in the house, then the car hit 95": the bare one is in the same degrees.
  if (what === "insulin-temp" && groups.length) for (const bare of heard.amounts) if (bare.unit === null && !bare.aside && bare.value >= 20 && bare.value <= 130 && !foreign(bare, what) && !(bare.at !== undefined && NOT_SO.test(wordsBefore(f, bare.at, 40)))) groups.push([{ ...bare, ...(groups[0][0].quoted === true || groups[0][0].guess || (groups[0][0].unit === "F" && groups[0][0].value === 86 && bare.value <= 50) || (groups[0][0].value < 20 && !/cels|cent|fah|섭씨|화씨|[攝摄華华]|цельс|фарен|° ?[cf]/i.test(groups[0][0].text ?? "")) ? { guess: true } : { unit: groups[0][0].unit }) }]);
  // Hours beside minutes belong to something else that lasted, and so do the hours of a power cut in which nobody could boil anything.
  const short = groups.filter((g) => g[0].unit !== "hours");
  if (what === "boil-time" && !short.length && heard.topics.includes("power-out")) return [];
  if (groups.length) return short.length ? short : groups;
  const bare = about ? heard.amounts.filter((a) => a.unit === null && !(a.value === 28 && a.quoted && what === "insulin-temp") && (what === "insulin-temp" ? a.value >= 20 && a.value <= 130 : a.guess && a.value <= 300)) : [];
  return what === "insulin-temp" || bare.length === 1 ? bare.map((a) => [a]) : [];
}

/** How people count degrees where they do not say so. In English in Fahrenheit, in Spanish either way. A room that people live in is never at 70 C. */
const CELSIUS = /[а-яё가-힣一-龥]|[ăâđêôơưạ-ỹ]/i, SPANISH = /[ñ¿¡]|\b(?:la|el|en|está|esta|grados|insulina)\b/i, LIVED_IN = /(?<![가-힣])(?:안|큰|작은|옆|제|내|우리)? ?방(?![가-힣])|(?<![가-힣])(?:안|큰|작은)?방(?:은|이|에|안|의|도|온도|에서)|(?<![가-힣])집(?:은|이|에|안|의|도|에서)?(?![가-힣])|거실|창(?:가|문|틀)|침대|부엌|주방|침실|실내|에어컨|房|窗|床|桌|客廳|廚房|家裡|室(?!外)|冷氣|(?<!dự )phòng|nhà|bếp|комнат|(?<!\p{L})дом[аеу]?(?!\p{L})|квартир|кухн|спальн/iu;
/** Named, or written behind a number. */
const FAHRENHEIT = /fah?ren|화씨|[華华]氏|фаренгейт|độ f(?![a-z])|\d ?°? ?f(?![a-z])/i;
/** A closed car in the sun does get to 70 C. */
const HOT_CAR = /\b(?:coche|carro|auto|camioneta|cajuela|guantera|maletero|al sol|car|truck|trunk)\b|차 ?안|자동차|트렁크|(?<![가-힣])차(?:에|가|는|를)|車|车|\bxe\b|машин|багажник|бардачк/i;
/** So may a place beside a heater, on a stove or in the sun. Anywhere else 72 of no named scale is Fahrenheit, in any language: nobody lives at 72 C. */
const HOT_SPOT = /(?<!\p{L})(?:radiator|heater|stove|oven|microwave|boiler|dryer|hot water|shed|garage|attic|in the sun|sunlight|sunny|bajo el sol|calentador|calefactor|estufa|horno|agua caliente|cochera|garaje|[aá]tico|azotea|secadora)(?!\p{L})|난로|히터|라디에이터|오븐|보일러|전자레인지|가스레인지|뜨거운|햇[볕빛]|땡볕|양지|드라이기|창고|베란다|다락|옥상|차고|暖[爐炉氣气]|烤箱|[爐炉]|微波|[熱热]水|太[陽阳]|[陽阳]光|[曬晒]|倉庫|仓库|[車车]庫|车库|[閣阁][樓楼]|[陽阳]台|(?<![a-zà-ỹđ])lò(?![a-zà-ỹđ])|\bsưởi\b|nước (?:nóng|sôi)|\bnắng\b|nhà kho|\bkho\b|gác (?:mái|xép)|ban công|печк|печ[иь]|батаре|обогрев|духовк|плит[аеуы]|кипят|горяч|солнц|солнеч|гараж|сарай|чердак|балкон/iu;
/** The number of the paper, and not somebody's weight or years. */
const PAPER_86 = /(?<!\d)86(?!\d| ?(?:kg|lb|k[iy]\b|kilos?|pounds?|libras|years|años|tuổi|킬로|키로|살|세(?![가-힣])|公斤|磅|歲|кг|фунт|лет|год))/i;
const PAPERS_OWN = /(?:화씨|[華华]氏) ?86(?: ?[도度])?|(?<!\d)86 ?(?:°|º|도|度|degrees?|grados?|độ|градус[а-я]*)? ?(?:по )?(?:f(?![a-z])|fah?ren[a-z]*|фаренгейт[а-я]*|화씨|[華华]氏)/gi;
/** The units a number may have: what was typed, or else every one it could make sense in. @param {string} what @param {Part} part @param {string} typed @returns {string[]} */
function unitsOf(what, { value, unit, guess, at }, typed) {
  if (unit && !guess) return [unit];
  if (what === "insulin-temp") {
    // Where one of them is told in Fahrenheit, and none in Celsius, so are the others.
    if (value > 30 && FAHRENHEIT.test(typed) && !/celsius|centigrad|섭씨|[攝摄]氏|цельси|\d ?°? ?c(?![a-z])/i.test(typed)) return value <= 50 && !FAHRENHEIT.test(typed.replace(PAPERS_OWN, " ")) ? ["F", "C"] : ["F"];
    // The words around the number itself: a room that was named somewhere else is not the car.
    const { raw } = plain(typed), start = at === undefined ? 0 : Math.max(0, ...[...raw.slice(0, at).matchAll(/[.,;!?。，](?!\d)|(?<=[가-힣](?:는데|지만|니까|고|서)) /g)].map((m) => m.index + 1)), near = at === undefined ? raw : raw.slice(start, at + 24).replace(/(?<=\d.{0,24}[.;!?。])\s.*$/s, ""), lived = value > 60 && LIVED_IN.test(near) && !HOT_CAR.test(near) && !HOT_SPOT.test(near), own = at === undefined ? raw : raw.slice(Math.max(0, ...[...raw.slice(0, at).matchAll(/[.;!?。](?!\d)/g)].map((m) => m.index + 1)), at) + near.slice(at - start), where = LIVED_IN.test(own) ? own : [...raw.matchAll(/(?:[^.?!。？！\n]|[.](?=\d))+/g)].filter((s) => !LAST_TIME.test(plain(s[0]).f)).map((s) => s[0]).join(". ");
    // "It says 78 and the paper says 86": in the unit of the paper.
    if (value !== 86 && value <= 100 && value > 45 && PAPER_86.test(typed)) return CELSIUS.test(typed) && !lived ? ["F", "C"] : ["F"];
    if (SPANISH.test(typed) && value > 60 && !HOT_CAR.test(typed) && !HOT_SPOT.test(typed)) return ["F"];
    return CELSIUS.test(typed) ? (value > 60 && value < 100 ? (lived || !(HOT_CAR.test(where) || HOT_SPOT.test(where)) ? ["F"] : HOT_CAR.test(near) && !LIVED_IN.test(typed) ? ["C"] : ["C", "F"]) : ["C"]) : SPANISH.test(typed) || value <= 60 ? ["C", "F"] : ["F"];
  }
  return what === "boil-time" ? ["minutes", "seconds"] : ["feet", "m"];
}

/** @param {Line} line @param {Part[]} parts @param {string} unit of a lone part @returns {Met} */
function holds(line, parts, unit) {
  const sum = (/** @type {(p: Part) => number} */ of) => (parts.length === 1 ? convert(of(parts[0]), unit, line.unit) : tidy(parts.reduce((t, p) => t + (convert(of(p), /** @type {string} */ (p.unit), line.unit) ?? 0), 0))) ?? 0;
  const v = sum((p) => p.value), least = sum((p) => p.low ?? p.value), { bound } = parts[0], at = line.amount;
  // Enough by one of them alone, or too little even together: then the steps do not matter.
  if (parts.some((p) => p.doubt)) return line.dir === "less" && !parts[0].doubt && (v < at || (convert(parts[0].value, parts[0].unit ?? unit, line.unit) ?? 0) >= at && line.what === "boil-time") ? (v < at ? "yes" : "no") : "maybe";
  if (line.dir === "less") {
    if (v < at || (v === at && bound === "less")) return bound === "more" || (bound === "bit" && v * 1.25 >= at) ? "maybe" : "yes";
    return least < at || bound === "less" || bound === "most" || ((bound === "about" || bound === "almost") && v < at * 1.1) ? "maybe" : "no";
  }
  if (v < at) return bound === "more" || (line.what === "insulin-temp" && (bound === "about" || bound === "almost") && v + 2 >= at) || (bound === "bit" && (line.what === "insulin-temp" ? v + 4 : v * 1.25) >= at) || (unit !== line.unit && v > at - 0.09) ? "maybe" : "no";
  if (bound === "less") return v > at ? "maybe" : "no";
  if (bound === "most") return "maybe";
  return least < at || ((bound === "about" || bound === "almost") && v === at) ? "maybe" : "yes";
}

/** Compares degrees, boiling time or distance with its line. @param {Line[]} lines @param {Args} args @param {ReturnType<typeof listen>} said @returns {{ lines: Judged[], given: { amount: number, unit: string }, used: Part[] } | Reason} */
function judge(lines, args, said) {
  const { what } = args, heard = said.texts.map((h) => ({ groups: readings(what, h), typed: h.typed }));
  const missing = what === "boil-time" ? "need-time" : "need-amount";
  const claims = [...(args.amounts ?? []), ...[args.was, args.is].filter((n) => n !== undefined).map((amount) => ({ amount, unit: args.unit })), ...hear(String(args.over ?? "")).spans.map((s) => ({ amount: s.n, unit: `${s.unit}s` }))];
  const { groups, typed } = heard.findLast((h) => h.groups.length) ?? { groups: [], typed: "" };
  /** @type {Set<Part[]>} */ const claimed = new Set();
  let aside = false;
  for (const claim of claims) {
    if (typeof claim?.amount !== "number" || !Number.isFinite(claim.amount)) return missing;
    const unit = claim.unit ? unitOf(claim.unit) : null;
    const group = heard.flatMap((h) => h.groups).find((g) => g.some((p) => (p.value === claim.amount || p.low === claim.amount) && (!claim.unit || !p.unit || p.guess || p.unit === unit || unit === "deg")));
    if (group) claimed.add(group); else if (!said.pool.some((p) => p.value === claim.amount && (!unit || p.unit === unit) && foreign(p.item ?? p.span ?? {}, what))) return "not-said"; else aside = true;
  }
  // Two feet of flood water is not a distance: with no model to say so, the words must name the thing.
  const named = said.texts.some((h) => h.topics.includes(what)), used = claimed.size ? [...claimed] : named ? groups : [];
  // A number about something else is not compared, and neither is one about nothing the sheet names.
  if (!said.named || (aside && !claimed.size)) return "no-limit";
  if (!used.length) return missing;
  /** "The sheet says less than 20 feet is too close": the rule in their own words, and not how far it is. @param {Part} p */
  const readOut = (p) => { const { f } = plain(typed ?? ""), at = p.at ?? 0, end = at + (p.text ?? "").length; const own = f.slice(f.slice(0, at).search(/[^.,;?!。，；？！]*$/), end + (/[.,;?!。，；？！](?!\d)|$/.exec(f.slice(end))?.index ?? 0)); return RULE.test(own) && NO_GOOD.test(own); };
  // "C", typed alone after we asked for the unit.
  const answer = unitOf(said.last.typed);
  let given = { amount: used[0][0].value, unit: used[0][0].unit ?? lines[0].unit }, best = -1;
  /** @type {Judged[]} */ const judged = [];
  for (const line of lines) {
    /** @type {Met[]} */ const mets = [];
    let open = false;
    // "It is 80, the paper says 86": the second is the line, not the room.
    const quoted = (/** @type {Part[]} */ g) => ((g[0].quoted === true && (!(line.dir === "less" && (g[0].bound === "less" || g[0].bound === "most")) || readOut(g[0]))) || (what === "boil-time" && g !== groups[0] && g[0].low === undefined && !["less", "most", "almost", "about"].includes(g[0].bound ?? ""))) && g.length === 1 && (convert(g[0].value, g[0].unit ?? line.unit, line.unit) === line.amount) && groups.some((o) => o !== g && (o[0].value !== line.amount || (o[0].unit ?? line.unit) !== line.unit));
    for (const parts of [...used, ...groups.filter((g) => !used.includes(g))].filter((g) => !quoted(g))) {
      const units = unitsOf(what, parts[0], typed), fit = answer && units.includes(answer) ? [answer] : units, found = fit.map((unit) => holds(line, parts, unit));
      if (new Set(found).size > 1) { open = true; continue; }
      // A number that was typed but not passed on can only leave it open.
      const met = !used.includes(parts) && found[0] === "yes" ? "maybe" : found[0], rank = ["no", "maybe", "yes"].indexOf(met);
      mets.push(met);
      if (rank > best) { best = rank; given = { amount: parts.length > 1 ? tidy(parts.reduce((t, p) => t + (convert(p.value, /** @type {string} */ (p.unit), line.unit) ?? 0), 0)) : parts[0].value, unit: parts.length > 1 ? line.unit : fit[0] }; }
    }
    if (open && !mets.includes("yes")) return "need-unit";
    // Two different boiling times: one of them may be for something else.
    const mixed = what === "boil-time" && mets.includes("yes") && mets.includes("no");
    judged.push({ line, met: mixed ? "maybe" : mets.includes("yes") ? "yes" : mets.includes("maybe") || !mets.length ? "maybe" : "no" });
  }
  return { lines: judged, given, used: [...used, ...groups].flat() };
}

/** @param {{ value: number, unit: string }[]} items @param {string} unit */
const total = (items, unit) => tidy(items.reduce((sum, item) => sum + (turn(item.value, item.unit, unit) ?? 0), 0));

/** Picks the line to name. @param {Sheet} sheet @param {Judged[]} judged @param {{ amount: number, unit: string, days?: number | null }} given @param {number | null} [days] @returns {Result} */
function report(sheet, judged, given, days = null) {
  const length = (/** @type {Judged} */ { line }) => (line.span ? line.span.n * (line.span.unit === "week" ? 7 : 1) : 0);
  const strict = (/** @type {Judged} */ { line }) => (line.dir === "at-most" ? -1 : 1) * line.amount;
  const passed = judged.filter((j) => j.met === "yes").sort((a, b) => length(a) - length(b) || strict(b) - strict(a));
  // Not passed: name a line that could really be compared, the next one ahead. Only when there is none, name an unsure one.
  const open = judged.filter((j) => j.met === "no").sort((a, b) => Number(length(a) < (days ?? 0)) - Number(length(b) < (days ?? 0)) || length(a) - length(b) || strict(a) - strict(b));
  const unsure = judged.filter((j) => j.met === "maybe");
  // A line about a shorter time is open by nature. Any other open line means that not over cannot be said.
  const shorter = (/** @type {Judged} */ j) => !j.doubt && days !== null && !!j.line.span && days > length(j), doubt = unsure.find((j) => !shorter(j));
  // "4 lb in 3 days", with a line for a day and one for a week: too little for the week, and enough for a day if it came in one. Nobody can know that, so the answer is open and both lines are shown.
  const oneDay = passed.length || doubt || days === null ? undefined : unsure.find((j) => j.line.what === "weight" && days > length(j) && open.some((o) => o.line.dir === j.line.dir && length(o) > length(j)));
  if (oneDay) return { ok: true, line: /** @type {number} */ (oneDay.line.n), passed: false, word: "unsure", unsure: unsure.map((j) => /** @type {number} */ (j.line.n)), why: "span", also: open.filter((o) => o.line.dir === oneDay.line.dir && length(o) > length(oneDay)).map((o) => /** @type {number} */ (o.line.n)), given, limit: { amount: oneDay.line.amount, unit: oneDay.line.unit, span: oneDay.line.span ?? null }, then: null, call: callFor(sheet, { ...oneDay.line, then: oneDay.line.then?.who ? oneDay.line.then : null }) };
  const { line } = passed[0] ?? doubt ?? open[0] ?? unsure[0], over = passed.length > 0, less = line.dir === "less";
  // At the number itself a line that says "below" is reached, not yet passed.
  const exact = line.what === "insulin-temp" && turn(given.amount, given.unit, line.unit) === line.amount;
  const n = (/** @type {Judged} */ j) => /** @type {number} */ (j.line.n);
  return {
    ok: true, line: /** @type {number} */ (line.n), passed: over,
    word: over ? (less ? "short" : line.dir === "at-most" || exact ? "reached" : "over") : !open.length || doubt ? "unsure" : less ? "notShort" : "under",
    unsure: unsure.map(n), ...(unsure.length && { why: /** @type {"span" | "number"} */ (doubt ? "number" : "span") }), also: passed.slice(1).map(n), given, limit: { amount: line.amount, unit: line.unit, span: line.span ?? null },
    then: over ? (line.then?.do ?? null) : null, call: callFor(sheet, over ? line : { ...line, then: line.then?.who ? line.then : null }),
  };
}

/** What else is told as "120 today, 118 yesterday". */
const LIKE_WEIGHTS = ["blood-pressure", "pulse", "blood-sugar", "fever", "oxygen"];

/** Which limit of this sheet a question is about, or null. When two fit equally well, the one that is broken. @param {Sheet} sheet @param {string | string[]} said @param {Date} [now] @returns {string | null} */
export function limitAsked(sheet, said, now = new Date()) {
  const limits = limitsOf(sheet), broken = (/** @type {string} */ w) => { const r = checkSaid(sheet, w, { said, now }); return r.ok ? (r.passed ? 3 : r.unsure.length ? 2 : 1) : r.reason === "need-unit" ? 2 : 0; };
  /** @type {[string, number]} */ let best = ["", 1];
  /** @type {string[]} */ const named = [];
  for (const what of measured(sheet)) {
    if (what === "power-out") { const { last } = listen(said, what); if (!last.topics.includes("power-out") && last.amounts.some((a) => a.unit === "F" || a.unit === "C")) continue; }
    const { last, whole, pair } = listen(said, what), topics = last.topics.length || !numbered(last) ? last.topics : whole.flatMap((h) => h.topics), aside = whole[whole.length - 1]?.amounts.filter((a) => a.unit === "mg").length ?? 0, exact = last.periods.length > 0 || last.spans.some((s) => !s.day) || last.times.some((t) => t.hi - t.lo < 120 || t.on), lasting = exact ? 1 : last.spans.length + last.times.length > 0 ? 0.5 : 0;
    const { unit } = /** @type {Line} */ (limits.find((l) => l.what === what)), asked = ASKED.has(what), kind = asked ? "" : measures(unit), fit = asked ? readings(what, last).length > 0 : last.amounts.some((a) => suits(what, a.unit, unit));
    const eaten = what === "sodium" && last.amounts.some((a) => a.unit === "mg") && !((topics.includes("pills") || last.amounts.every((a) => a.unit !== "mg" || a.value <= 200)) && !topics.includes("sodium") && !topics.includes("salt") && A_DOSE.test(plain(last.typed).f) && !EATABLE.test(plain(last.typed).f) && plain(last.typed).f.search(FOODS) < 0) && (!last.topics.includes("pills") || last.amounts.some((a) => a.unit === "mg" && a.value >= 1000) || last.amounts.length < aside || new Set(last.amounts.filter((a) => a.unit === "mg").map((a) => a.at)).size > 1);
    const score = (topics.includes(what) ? 2 : 0) + (fit ? 1 : kind === "time" ? lasting : 0) + (eaten ? 1 : 0) + (what === "weight" && fit && last.dir ? 1 : 0) + (what === "weight" && pair && last.amounts.length ? 2 : 0) + (what === "weight" && !pair && !fit && (topics.includes("weight") || (!limits.some((l) => LIKE_WEIGHTS.includes(l.what)) && !topics.some((t) => LIKE_WEIGHTS.includes(t)))) && weighings(last, plain(last.typed).f, now) ? 3 : 0)
      // "The power went out 2 days ago, and the insulin has been out for 30": no food is named, and the insulin has days of its own.
      + (what === "insulin-warm" && topics.includes("power-out") && last.spans.some((s) => !s.day && s.unit !== "hour" && s.unit !== "minute" && s.whose?.[0] === "insulin-warm") && !EATABLE.test(plain(last.typed).f) ? 1 : 0)
      + (what === "power-out" && (exact || !topics.includes("insulin-warm")) && topics.some((t) => t === "fridge" || t === "freezer") && !(topics.includes("pills") && !topics.includes("power-out")) ? 1 : 0);
    if ((topics.includes(what) || eaten) && (fit || (kind === "time" && exact))) named.push(what);
    if (score < best[1] || score < 2) continue;
    if (score > best[1] || broken(what) > broken(best[0]) || (what.startsWith("insulin-") && broken(what) === broken(best[0]))) best = [what, score];
  }
  // Two things were named with their numbers, and one of them is over: that one is the answer, whichever they asked about.
  const worst = named.length > 1 && best[0] && broken(best[0]) < 3 ? named.find((what) => what !== best[0] && broken(what) === 3) : null;
  return worst || best[0] || null;
}

/** Milligrams of a tablet, a capsule or half of one, and none of sodium. Folded text. */
const A_DOSE = /\b(?:tablet|pill|capsule|dose)s?\b|\b(?:split|cut|broke|snapped)\b[^.?!]{0,30}\b(?:half|two)\b|\bhalf (?:a |of (?:a |the |my )?)?(?:tablet|pill)|\b(?:pastilla|tableta|comprimido|capsula|dosis)s?\b|\bpart[ií]\w*\b[^.?!]{0,30}\b(?:mitad|dos)\b|쪼개|반 ?(?:알|정)|(?:한|두|세|반|\d) ?(?:알|정|캡슐)(?![가-힣]{2})|복용|용량|剝|掰|切半|半[顆粒片]|[一二兩三\d][顆粒片]|劑量|\b(?:vien|be doi|be lam|nua vien|lieu)\b|таблет|капсул|половинк|раздел|разлом|пополам|доз[аыу]/;

// Only open an existing low result. None of these words gives us a new amount to report.
const WHOLE_DAY = /(?<!\p{L})(?:(?:one|a) (?:whole |full |entire |complete )?day|(?:all|the whole) day|(?:un |todo un )?dia (?:entero|completo)|todo el dia|(?:ca|tron|suot|mot) (?:mot )?ngay(?: troi)?|(?:целые |полные |ровно )?сутки|(?:весь|целый|полный|один) день)(?!\p{L})|(?:꼬박 ?|만 ?)?하루(?: ?(?:종일|꼬박|내내))?|[一1]?整(?:整[一1])?[天日]|[一1]天(?:[又再還多加]|半)/u;
const EXTRA_TIME = /(?<!\p{L})(?:half (?:an? )?hour|media hora|nua (?:tieng|gio)|полчаса|полтора часа)(?!\p{L})|(?:\d+|one|two|three|thirty|una?|dos|treinta|mot|hai|ba|один|два|три) ?(?:hours?|minutes?|horas?|minutos?|gio|tieng|phut|час\p{L}*|минут\p{L}*|시간|분|小時|分[鐘钟])|(?:한|두|세|반) ?시간|[半一兩二三四五六七八九十]個?(?:小時|分[鐘钟])/u;
const MORNING = /(?<!\p{L})(?:morning|dawn|sunrise|(?:la |esa )?manana|madrugada|sang|утр(?:о|ом|а)|рассвет\p{L}*)(?!\p{L})|아침|새벽|오전|早[上晨]|清晨|上午/u;
const AFTERNOON = /(?<!\p{L})(?:afternoon|noon|midday|tarde|mediodia|chieu|trua|днем|день|полдень|обед\p{L}*)(?!\p{L})|낮|점심|오후|中午|下午/u;
const EVENING = /(?<!\p{L})(?:evening|night|tonight|sunset|noche|anochecer|toi|dem|вечер(?:а|ом)?|ночь|ночью)(?!\p{L})|저녁|밤|晚[上間]?|傍晚|夜[裡間]?/u;
/** "21 hours, not a whole day yet" and a forecast of 48 hours are not extra time.
 * @param {string} f */
function dayPlusTime(f) {
  const day = WHOLE_DAY.exec(f);
  if (!day) return false;
  const before = f.slice(Math.max(0, day.index - 36), day.index);
  if (/(?:not|less than|half|under|no|menos de|medio|chua|khong|не|меньше) $|不到|還沒|채 ?$/u.test(before)) return false;
  const after = f.slice(day.index + day[0].length, day.index + day[0].length + 42);
  const extra = EXTRA_TIME.exec(after);
  // In "they said a day, but I checked" the hours correct the report.
  const bridge = after.slice(0, extra?.index);
  const adds = /(?:plus|another|additional|and|more|extra|mas|ademas|otra|y|them|cong|nua|еще|плюс|и)(?!\p{L})|[+又再還多加]|더|추가|지나/u;
  return !!(extra && extra.index <= 20 && !/[.?!。;]/.test(bridge) && (bridge.trim().length <= 1 || adds.test(bridge))) ||
    (EXTRA_TIME.test(before) && /(?:plus|past|beyond|mas|despues de|hon|сверх|плюс) $|再加|더해서 ?$/u.test(before));
}
/** @param {string} f */
function laterInDay(f) {
  const morning = MORNING.exec(f), afternoon = AFTERNOON.exec(f);
  // The first part of the day can be on either side of "28 days ago".
  const after = (/** @type {RegExpExecArray} */ m) => f.slice(m.index + m[0].length);
  return !!((morning && (AFTERNOON.test(after(morning)) || EVENING.test(after(morning)))) || (afternoon && EVENING.test(after(afternoon))));
}

const SECOND_HALF = /(?<!\p{L})(?:(?:the )?(?:other|second|remaining|last|rest of the) half|(?:la )?(?:otra|segunda|ultima) mitad|(?:la )?mitad (?:restante|que quedaba)|nua (?:kia|con lai|thu hai|sau)|phan con lai|(?:втор\p{L}+|остальн\p{L}+|оставш\p{L}+|друг\p{L}+) половин\p{L}*)(?!\p{L})|(?:나머지|남은|다른|남겨 ?둔|남았던) ?(?:절?반|반쪽)|(?:另[外一]?一?|剩下的?|其餘的?|後)[一1]?半/u;
const SET_ASIDE = /(?<!\p{L})(?:left|saved|gave away|didn'?t eat|did not eat|guarde|deje|no comi|de danh|khong an|оставил\p{L}*|не (?:ел\p{L}*|съел\p{L}*))(?!\p{L})|남겨 ?뒀|남겼|안 ?먹|沒吃|沒喝|留[給著]/u;
/**
 * "I ate the other half" can apply a second discount to the amount that follows it.
 * Only doubt the sum if restoring the undiscounted sizes could cross the printed cap.
 * @param {string} f @param {Heard["amounts"]} amounts
 * @param {{ amount: number, unit: string }} given @param {{ amount: number, unit: string }} limit
 */
function anotherHalf(f, amounts, given, limit) {
  const half = SECOND_HALF.exec(f);
  if (!half || SET_ASIDE.test(f.slice(Math.max(0, half.index - 24), half.index + half[0].length + 14))) return false;
  const parts = amounts.filter((a) => !a.aside && !a.again && a.quoted !== true && a.whole && a.whole > a.value);
  const missing = parts.reduce((sum, a) => sum + (turn((a.whole ?? a.value) - a.value, a.unit ?? given.unit, limit.unit) ?? 0), 0);
  return missing > 0 && (turn(given.amount, given.unit, limit.unit) ?? 0) + missing > limit.amount;
}

/** The same check straight from the typed words, for answers without a model. @param {Sheet} sheet @param {string} what @param {{ said: string | string[], now?: Date }} context @returns {Result} */
export const checkSaid = (sheet, what, context) => checkLimit(sheet, typedArgs(sheet, what, context), context);

/** What this check has counted, in the order it was typed: "yesterday", "1.2 liters". @param {Sheet} sheet @param {string} what @param {{ said: string | string[], now?: Date }} context
 * @returns {{ turn: number, at: number, end: number, raw: string }[]} turn: which of the messages. at, end: the place in `raw`, which is that message the way hear() takes it */
export function countedWords(sheet, what, context) {
  /** @type {Set<object>} */ const used = new Set();
  counted(sheet, typedArgs(sheet, what, context), context, used);
  const { held } = listen(context.said, what), timed = measures(limitsOf(sheet).find((l) => l.what === what)?.unit ?? "") === "time";
  const parts = /** @type {{ at?: number, text?: string }[]} */ ([...used, ...(timed && (held.periods.length || used.has(BY_CLOCK)) ? [...held.times, ...held.now] : what === "weight" ? held.spans : [])]);
  const turns = (Array.isArray(context.said) ? context.said : [context.said]).map(plain);
  const found = parts.flatMap(({ at = -1, text = "" }) => {
    if (at < 0 || !text.trim()) return [];
    let turn = turns.findLastIndex(({ f }) => f.startsWith(text, at));
    if (turn < 0) { turn = turns.findLastIndex(({ f }) => f.includes(text)); at = turns[turn]?.f.indexOf(text) ?? -1; }
    if (turn < 0) return [];
    return [{ turn, at: at + (text.length - text.trimStart().length), end: at + text.trimEnd().length, raw: turns[turn].raw }];
  });
  // One inside the other is said once.
  return found.sort((a, b) => a.turn - b.turn || a.at - b.at || b.end - a.end).filter((w, i, all) => !all.slice(0, i).some((o) => o.turn === w.turn && o.end > w.at));
}

/** What was typed about a measure, in the form a helper would pass it on. @param {Sheet} sheet @param {string} what @param {{ said: string | string[], now?: Date }} context @returns {Args} */
function typedArgs(sheet, what, context) {
  const { last, texts, pair: both } = listen(context.said, what), line = limitsOf(sheet).find((l) => l.what === what);
  if (!line || ASKED.has(what) || measures(line.unit) === "time") return { what };
  // A unitless pair inferred from a longer diary must not replace an explicit daily gain.
  const dailyGain = what === "weight" && !last.pair?.unit && last.dir === "up"
    && last.amounts.filter((a) => a.unit === null && a.value >= 35).length > 2
    && last.amounts.some((a) => a.at !== undefined && !a.aside && (a.unit === "lb" || a.unit === "kg") && a.value < 25
      && IN_A_DAY.test(clauseOf(plain(last.typed).f, a.at, a.at + a.text.length)));
  const pair = what === "weight" && !dailyGain ? (last.pair ?? (last.amounts.some((a) => a.unit === null || (convert(a.value, a.unit, "kg") ?? 0) >= 25) ? both : null)) : null;
  if (pair) return { what, was: pair.was, is: pair.is, unit: pair.unit ?? undefined };
  const all = last.amounts.length ? last.amounts : (texts.findLast((h) => h.amounts.length)?.amounts ?? []);
  const fits = all.filter((a) => suits(what, a.unit, line.unit)), large = fits.filter((a) => a.unit !== "g"), fit = what === "weight" && large.length ? large : fits;
  const gains = fit.filter((a) => what !== "weight" || (convert(a.value, /** @type {string} */ (a.unit), "kg") ?? 0) < 25);
  // Two weights that are no pair, and "is that more than 3 pounds": the limit is not what they gained.
  if (gains.length < fit.length && gains.length && gains.every((a) => a.quoted === true)) return { what };
  const amounts = (gains.length ? gains : fit.length ? fit : all.filter((a) => a.unit === null).slice(0, 1)).map((a) => ({ amount: a.value, unit: a.unit ?? undefined }));
  return { what, amounts };
}

// ---- pills by time of day ----------------------------------------------------------------------------------------

/**
 * @param {Sheet} sheet @param {string} slot morning, noon, evening, bedtime or now @param {Date} [now]
 * @returns {{ slot: string, lines: number[], next?: { slot: string, lines: number[] }, ifNeeded?: number[] }} next: the next time of day that has pills
 */
export function dosesAt(sheet, slot, now = new Date()) {
  const hour = now.getHours(), at = slot === "now" ? (hour >= 4 && hour < 11 ? "morning" : hour >= 11 && hour < 15 ? "noon" : hour >= 15 && hour < 20 ? "evening" : "bedtime") : slot;
  const i = SLOTS.indexOf(at);
  if (i < 0) throw Object.assign(new RangeError(`There is no time of day called "${slot}".`), { code: "bad-slot" });
  const meds = sheet.lines.filter((l) => l.type === "med"), due = (/** @type {string} */ s) => meds.filter((l) => l.doses[s] > 0).map((l) => /** @type {number} */ (l.n));
  const next = [1, 2, 3].map((step) => SLOTS[(i + step) % 4]).find((s) => due(s).length), needed = meds.filter((l) => l.need).map((l) => /** @type {number} */ (l.n));
  return { slot: at, lines: due(at), ...(next && { next: { slot: next, lines: due(next) } }), ...(needed.length && { ifNeeded: needed }) };
}
