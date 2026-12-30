// Weights written down day by day: "172 this morning, 171 yesterday, 170 this time last week."
// The sheet asks people to step on the scale every morning, and this is how they tell it. One
// number and one day belong together. When a number has no day, or a day two numbers, it is no list,
// and nothing is guessed.
import { convert, tidy } from "./units.js";

/** @typedef {{ value: number, unit: string | null, day: number, item: any }} Weighing day: 0 is today, -1 yesterday */

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** Mon 170.2, Tue 170.8: a short day right beside a number. "I sat 2 hours in the sun" has none. Folded text. */
const SHORT = /\b(sun|mon|tue|wed|thu|fri|sat)(?:s|r|rs|nes|urs)?\b(?=\.?:? ?\d)|(?<=\d ?(?:lbs?|pounds?|kg|kilos?)? ?\(?)\b(sun|mon|tue|wed|thu|fri|sat)(?:s|r|rs|nes|urs)?\b/g;
/** The units a scale has, by name. Folded text. */
const NAMES = { lb: /\b(?:lbs?|pounds?|libras?)\b|파운드|磅|(?<![а-я])фунт/, kg: /\b(?:kgs?|kilos?|kilograms?|kilogramos?|ky)\b|킬로|키로|公斤|(?<![а-я])(?:кг|кило)/ };
/** Where one entry ends. A comma inside a number is none. */
const ENDS = /[;；、，。\n|/]|,(?!\d)|\.(?!\d)| (?:and|then|y|luego|va|roi|и|а|потом) |(?<=[가-힣](?:고|이고|였고|에요|예요|어요)) /g;

/**
 * @param {import("./hear.js").Heard} h @param {string} f the folded text it was heard in @param {Date} now
 * @returns {Weighing[] | null} two or more, the oldest first; null when it is no such list
 */
export function weighings(h, f, now) {
  const heavy = h.amounts.filter((a) => a.at !== undefined && !a.aside && (a.unit === null || a.unit === "lb" || a.unit === "kg") && a.value >= 35 && a.value < 700);
  if (heavy.length < 2) return null;
  const ago = (/** @type {number} */ weekday) => -((now.getDay() - weekday + 7) % 7), marks = /** @type {{ at: number, day: number, named?: boolean }[]} */ ([]);
  for (const t of h.times) if (t.at !== undefined && (t.day !== null || t.weekday !== null)) marks.push({ at: t.at, day: t.day ?? ago(/** @type {number} */ (t.weekday)), named: t.day === null });
  for (const s of h.spans) if (s.ago && s.at !== undefined && (s.unit === "day" || s.unit === "week")) marks.push({ at: s.at, day: -s.n * (s.unit === "week" ? 7 : 1) });
  for (const m of f.matchAll(SHORT)) if (!marks.some((x) => Math.abs(x.at - m.index) < 3)) marks.push({ at: m.index, day: ago(DAYS.indexOf(m[1] ?? m[2])), named: true });
  if (marks.length < 2) {
    // "From 170 to 174 since yesterday": the first of them on that day, and the second now. With a unit, any two numbers and a day will do without this.
    const { pair } = h, span = h.spans.find((s) => (s.unit === "day" || s.unit === "week") && s.quoted !== true && !s.aside), back = marks[0]?.day ?? (span ? -span.n * (span.unit === "week" ? 7 : 1) : 0);
    if (!pair?.sure || heavy.length !== 2 || heavy.some((a) => a.unit !== null) || back >= 0 || pair.was === pair.is) return null;
    const two = [{ value: pair.was, day: back }, { value: pair.is, day: 0 }].map((e) => ({ ...e, item: heavy.find((a) => a.value === e.value) })), named = Object.entries(NAMES).filter(([, name]) => name.test(f)).map(([unit]) => unit);
    if (two.some((e) => !e.item) || named.length > 1 || Math.max(pair.was, pair.is) > Math.min(pair.was, pair.is) * 1.15) return null;
    return two.map((e) => ({ ...e, unit: named[0] ?? (two.every((o) => o.value <= 88) ? "kg" : null) }));
  }
  // Monday to Sunday, written on a Sunday: the first Sunday of a list is a week ago when today has a number of its own, or when the days after it lie before it.
  marks.sort((a, b) => a.at - b.at);
  const inside = (/** @type {number} */ i) => heavy.some((a) => i > /** @type {number} */ (a.at) && i < /** @type {number} */ (a.at) + a.text.length), cuts = [0, ...[...f.matchAll(ENDS)].map((m) => m.index + 1).filter((i) => !inside(i - 1)), f.length + 1];
  const entries = /** @type {(Weighing & { named: boolean })[]} */ ([]);
  /** @type {{ day: number, named: boolean } | null} */ let waiting = null; // a day that stands alone waits for its number: "This morning: 172."
  for (let i = 0; i + 1 < cuts.length; i++) {
    const within = (/** @type {{ at?: number }} */ x) => /** @type {number} */ (x.at) >= cuts[i] && /** @type {number} */ (x.at) < cuts[i + 1], numbers = heavy.filter(within), days = marks.filter(within);
    if (!numbers.length) { if (days.length === 1) waiting = { day: days[0].day, named: !!days[0].named }; else if (days.length) waiting = null; continue; }
    // Several in one breath: number, day, number, day, or the other way round, and never two of a kind in a row.
    if (numbers.length > 1) {
      const all = [...numbers.map((n) => ({ at: n.at, n, d: null })), ...days.map((d) => ({ at: d.at, n: null, d }))].sort((a, b) => /** @type {number} */ (a.at) - /** @type {number} */ (b.at));
      if (days.length !== numbers.length || all.some((x, k) => k > 0 && !!x.n === !!all[k - 1].n)) return null;
      for (let k = 0; k < all.length; k += 2) { const n = all[k].n ?? all[k + 1].n, d = all[k].d ?? all[k + 1].d; if (n && d) entries.push({ value: n.value, unit: n.unit, day: d.day, named: !!d.named, item: n }); }
      waiting = null;
      continue;
    }
    // "This morning, Saturday": two names of one day.
    const some = new Set(days.map((d) => d.day)), on = some.size === 1 ? { day: days[0].day, named: days.every((d) => d.named) } : some.size > 1 ? null : waiting;
    if (!on) return null;
    entries.push({ value: numbers[0].value, unit: numbers[0].unit, ...on, item: numbers[0] });
    waiting = null;
  }
  if (entries.length !== heavy.length) return null;
  // "Friday 77, Saturday 77.3, Sunday 78.75", typed on a Saturday: they stand in the order in which they came, or all in the other one, whatever day it is today.
  if (entries.length > 2 && entries.every((e) => e.named)) {
    const steps = entries.slice(1).map((e, i) => (((e.day - entries[i].day) % 7) + 7) % 7);
    // "Monday, Friday, Tuesday", typed on a Tuesday: that one is today, and the others came before it.
    if (steps.every((s) => s > 0 && s < 5) && (steps.every((s) => s < 4) || entries.at(-1)?.day === 0)) for (let i = entries.length - 2; i >= 0; i--) while (entries[i].day >= entries[i + 1].day) entries[i].day -= 7;
    else if (steps.every((s) => s > 3) && (steps.every((s) => s > 4) || entries[0].day === 0)) for (let i = 1; i < entries.length; i++) while (entries[i].day >= entries[i - 1].day) entries[i].day -= 7;
  }
  // A weekday that is today's, with a number of today's own beside it, was a week ago.
  const same = entries.filter((e) => e.day === 0), old = same.filter((e) => e.named), [, ...rest] = entries;
  if (same.length > 1) { if (old.length !== 1 || same.length > 2) return null; old[0].day = -7; }
  // Typed on a Sunday: "Sun 170, Mon 173" goes on from last Sunday, "Sun 173, Sat 172" goes back from today, and "Sun 173, Thu 170" may be either.
  else if (old[0] && old[0] === entries[0] && rest.length) {
    const on = rest.every((e, i) => !i || e.day > rest[i - 1].day), back = rest.every((e, i) => !i || e.day < rest[i - 1].day);
    if (on && (!back || rest[0].day === -6)) old[0].day = -7; else if (!back || (on && rest[0].day !== -1)) return null;
  }
  if (new Set(entries.map((e) => e.day)).size !== entries.length) return null;
  // One unit for all of them, beside a number or somewhere else: "all in pounds".
  const units = new Set(entries.map((e) => e.unit).filter(Boolean));
  if (!units.size) for (const [unit, name] of /** @type {[string, RegExp][]} */ (Object.entries(NAMES))) if (name.test(f)) units.add(unit);
  if (units.size > 1) {
    // Two dated readings can be in different units. Keep the typed items as witnesses.
    if (entries.length !== 2 || entries.some((e) => !e.unit)) return null;
    for (const e of entries) {
      e.value = /** @type {number} */ (convert(e.value, /** @type {string} */ (e.unit), "lb"));
      e.unit = "lb";
    }
    units.clear(); units.add("lb");
  }
  // A grown person of 35 to 88 is weighed in kilos.
  const unit = [...units][0] ?? (entries.every((e) => e.value <= 88) ? "kg" : null);
  // The same person all along: nobody changes by a tenth in a month.
  const all = entries.map((e) => e.value); if (Math.max(...all) > Math.min(...all) * 1.15) return null;
  return entries.map(({ value, day, item }) => ({ value, unit, day, item })).sort((a, b) => a.day - b.day);
}

/** @typedef {{ met: "yes" | "no" | "maybe", gain: number, days: number }} Found gain: up is above zero */

/**
 * What the list says about "up so much or more in so many days". Every two days of it are held against the line.
 * @param {Weighing[]} list the oldest first, all in one unit @param {string} unit @param {{ amount: number, unit: string, dir: string, span?: { n: number, unit: string } | null }} line @returns {Found}
 */
export function change(list, unit, line) {
  const most = line.span ? line.span.n * (line.span.unit === "week" ? 7 : 1) : Infinity, need = /** @type {number} */ (convert(line.amount, line.unit, unit)), sign = line.dir === "down" ? -1 : 1, last = list[list.length - 1];
  const from = (/** @type {Weighing} */ a, /** @type {Weighing} */ b) => ({ gain: tidy(b.value - a.value), days: b.day - a.day }), enough = (/** @type {number} */ gain) => sign * gain >= need - 1e-6;
  const today = list.slice(0, -1).map((e) => from(e, last)), close = today.filter((x) => x.days <= most);
  const hit = close.filter((x) => enough(x.gain)).sort((a, b) => a.days - b.days)[0];
  if (hit) return { met: "yes", ...hit };
  // It was reached on one of the days before. Still up by as much: it is reached. Come down again: that is for the ward to say.
  for (const [i, a] of list.entries()) for (const b of list.slice(i + 1, -1)) { const x = from(a, b); if (x.days <= most && enough(x.gain)) return { met: enough(last.value - a.value) ? "yes" : "maybe", ...x }; }
  // Between two entries that lie further apart than the line's days, nobody was on the scale.
  const blind = list.slice(1).map((e, i) => from(list[i], e)).find((x) => x.days > most && enough(x.gain));
  const shown = (close.length ? close : today).reduce((a, b) => (sign * b.gain > sign * a.gain ? b : a));
  return { met: blind ? "maybe" : "no", ...(blind ?? shown) };
}
