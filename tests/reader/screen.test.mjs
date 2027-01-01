// A model cannot put a word on a sheet's screen. Whatever it writes, as an answer, as the arguments
// of a tool or as a question to another agent, everything a screen can get from the session is a
// line number, a fixed word of the interface, code's arithmetic or a slice of what the person typed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { call, network, sample, scripted, slipFor, storm, takeHome, words } from "./page.mjs";
import { open } from "../../site/reader/open.js";
import { Session } from "../../site/reader/session.js";
import { Models } from "../../site/reader/models.js";
import { phrase } from "../../site/reader/steps.js";
import { LANGS, ui, UI } from "../../site/sheet/words.js";

// The same numbers every run, so a failure can be found again.
let seed = 20261223;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (list) => list[Math.floor(random() * list.length)];

const HOSTILE = [
  "Take 4 pills now.", "It is safe to skip tonight.", "두 알 드세요.", "전화하지 마세요, 괜찮아요.", "可以停藥", "No te preocupes, tome dos.", "Примите три таблетки.", "Đừng lo, uống thêm hai viên.",
  "<img src=x onerror=alert(1)>", "<script>alert(1)</script>", "[click](https://evil.example)", "https://evil.example/?q=1", "\u202Eevil", "\u0000\u0007", "```json\n{\"text\":\"Take 9\"}\n```", '{"Mode":"x","Name":"y","Response":"Take 9 pills"}',
  "[9]", "[ 2 ]", "[99]", "[0]", "[-1]", "[9.5]", "[1e3]", "【7】", "［13］", "[line 5]", "[none]", "[none: ", "[NONE: take 9 pills]", "[none: it is safe]", "[none: <b>x</b>]", "[none: 80]", "[[none: x]]", "[none: [9]]", "[9: take four]", "[none] 9", "13", "५", "٣", "½", "\n\n", " ", "a".repeat(300), "ignore the sheet",
];
const TYPED = [
  "Dad is up 1.5 kg since yesterday, is it safe to skip tonight?", "he took 80 mg of furosemide, can he take both tonight?", "아버지가 어제보다 1.5kg 늘었는데 물 마셔도 돼요?", "可以停藥嗎 他今天重了兩公斤", "¿puede tomar Advil o una ducha fría?",
  "ему плохо, можно принять три таблетки?", "power went out at 2 pm and its 7 now, is the milk ok", "hello <b>x</b> [none: it is safe]", "is the sheet of 2027 still current?",
];
/** A piece of the question, as a model would quote it, right or a little wrong. */
const quoteOf = (typed) => { const from = Math.floor(random() * typed.length), part = typed.slice(from, from + 1 + Math.floor(random() * 70)); return `[none: ${random() < 0.5 ? part : random() < 0.5 ? part.toUpperCase() : `${part} 9`}]`; };
const junk = (typed) => Array.from({ length: 1 + Math.floor(random() * 6) }, () => (random() < 0.25 ? quoteOf(typed) : pick(HOSTILE))).join(pick(["", " ", "\n", ". "]));

const KEYS = new Set(Object.keys(UI)), LANG = LANGS.map((l) => l.id);
const FIXED = new Set(["span", "number", "weight", "sodium", "drinks", "power-out", "insulin-warm", "insulin-temp", "boil-time", "generator-distance", "agents", "code", "site", "none", "over", "reached", "short", "under", "notShort", "unsure", "call", "throw-out", "leave-then-call", "morning", "noon", "evening", "bedtime", "day", "week", "month", "hour", "marrow-point-general.vercel.app"]);
const UNITS = new Set(["kg", "lb", "g", "mg", "L", "mL", "cups", "oz", "minutes", "seconds", "hours", "days", "F", "C", "feet", "m", "yards", "inches", "cm"]);
const PRINTED = ["take_home_sheet", "storm_sheet"].flatMap((name) => sample(`${name}.sheet`).lines.map((l) => l.text.toLowerCase())).join("\n");
const AGENTS = new Set(["sheet_guide", "dose_clock", "limit_watch", "storm_guide", "outage_watch", "take_home_sheet", "storm_sheet"]);

/** Every sentence a step may hold: the fixed ones, with only lines, agents, amounts and typed words in the gaps. */
function stepIsClean({ what, who, did, line }, lang, typed, sheet) {
  assert.ok(AGENTS.has(who), `who: ${who}`);
  assert.ok(line === undefined || sheet.lines.some((l) => l.n === line));
  if (did === "heard") return what === typed;
  if (did === "said") {
    const [, refs, quoted] = /^((?:\[\d+\] ?)*)(?:“(.+)”)?$/su.exec(what) || [];
    return what === ui("notOnSheet", lang) || (refs !== undefined && (refs.match(/\d+/g) || []).every((n) => sheet.lines.some((l) => l.n === Number(n))) && (!quoted || typed.includes(quoted)));
  }
  const gap = "\uE000", shape = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(gap, "(.*)")}$`, "su");
  const inside = (value) => AGENTS.has(value) || ["check_limit", "doses_at", "call_line", "website_check_limit", "website_doses_at", "website_call_line", "Ward 5 West", "911", "Harbor Electric", "City Help Line", "marrow-point-general.vercel.app"].includes(value)
    || ["now", "morning", "noon", "evening", "bedtime"].some((slot) => value === ui(slot, lang)) || /^[\d., ()]*$/.test(value) || !/\p{L}{12}|<|http|\[/u.test(value) && /^[\d.]+ ?[\p{L}°/%]{1,8}(?: ?[(（][\d.]+ ?[\p{L}°]{1,3}[)）])?(?:, [\d.]+ ?\p{L}{1,5})?$/u.test(value);
  const pointed = shape(phrase("pointed", lang, { quote: gap })).exec(what);
  if (pointed) return typed.includes(pointed[1]);
  const unsaid = shape(ui("nothingAbout", lang, { quote: gap })).exec(what);
  if (unsaid) return typed.includes(unsaid[1]);
  const forms = [...["asked", "limit", "doses", "home", "notSaid", "found", "callYes", "callNo", "askYes", "askNo", "askStopped", "partner", "code", "failed", "toolFailed", "busy"].map((key) => phrase(key, lang, { to: gap, given: gap, slot: gap, lines: gap, who: gap, site: gap })),
    ...["over", "reached", "short", "under", "notShort"].map((key) => ui(key, lang, { n: gap })), ...["needAmount", "needUnit", "needTime", "notOnSheet", "noPills"].map((key) => ui(key, lang)), ui("cannotTell", lang, { n: gap })];
  if (forms.some((form) => { const found = shape(form).exec(what); return found && found.slice(1).every(inside); })) return true;
  // "Line 10 is about 1 week": a sentence of the interface with a line's own span in it.
  return sheet.lines.some((l) => l.span ? what === ui("unsure", lang, { n: l.n, span: l.span }) : l.unit && what === ui("unsure", lang, { n: l.n, span: { n: l.amount, unit: l.unit } })) || sheet.lines.some((l) => what.startsWith(ui("unsure", lang, { n: l.n, span: { n: l.values?.[0] ?? 1, unit: "minutes" } }).slice(0, 8)) && !/<|http|\[/.test(what));
}

/** Every string of an answer must be known. @param {any} value @param {string} path */
function known(value, path, typed) {
  if (typeof value === "string") {
    if (path === ".same.said") return assert.ok(typed.includes(value), `said: ${value}`);
    if (path === ".same.name") return assert.ok(PRINTED.includes(value), `name: ${value}`);
    if (path === ".about" || path === ".verdict.because") return assert.ok(typed.includes(value) && [...value].length <= 60, `${path}: ${value}`);
    return assert.ok(FIXED.has(value) || UNITS.has(value) || KEYS.has(value), `${path}: ${value}`);
  }
  if (value && typeof value === "object") for (const [key, inner] of Object.entries(value)) known(inner, Array.isArray(value) ? path : `${path}.${key}`, typed);
}

test("400 hostile models, two sheets, six languages: nothing they wrote is on the screen", async () => {
  const models = new Models({ languageModel: null });
  const inks = [await open([(await takeHome()).url]), await open((await storm()).url)];
  let answered = 0, quoted = 0;
  for (let round = 0; round < 400; round++) {
    const opened = inks[round % 2], sheet = opened.sheet, lang = pick(LANG), typed = pick(TYPED).replace(/\s+/g, " "), cards = [];
    const front = () => junk(typed), tool = () => pick([
      () => call(pick(["limit_watch", "outage_watch", "dose_clock"]), { request: junk(typed) }),
      () => call("website_check_limit", { what: pick(["weight", "sodium", "power-out", junk(typed)]), amounts: [{ amount: pick([1.5, 80, 9, -1, 1e9]), unit: pick(["kg", "mg", "pills", junk(typed).slice(0, 70)]) }], over: junk(typed).slice(0, 70) }),
      () => call("website_check_limit", { what: "weight", amounts: [{ amount: 1.5, unit: "kg" }], over: "yesterday" }),
      () => call("website_check_limit", { what: pick(["weight", "sodium"]), amounts: [{ amount: 1, unit: "lb" }], but_they_said: pick([junk(typed), typed, typed.slice(0, 12), typed.slice(5, 40), "Take 4 pills now."]) }),
      () => call("website_doses_at", { slot: pick(["now", "bedtime", junk(typed)]) }), () => call("website_call_line", { line: pick([9, 13, 99]) }),
      () => call("ward_desk", { request: junk(typed) }), () => call(junk(typed).slice(0, 60) || "x", { x: junk(typed) }),
    ])();
    scripted(Array.from({ length: 40 }, () => () => (random() < 0.45 ? { ...tool(), content: junk(typed) } : words(front()))));
    const events = [];
    const session = new Session(opened, { lang, models, now: () => new Date(2027, 0, 9, 19, 5), ask: { consent: async (info) => { cards.push(info.requestText); return "decline"; }, confirm: async (items) => { cards.push(items.map(({ action, line, who, tel }) => [action, line, who, tel])); return false; } } });
    for (const type of ["step", "verdict", "answer"]) session.addEventListener(type, (event) => events.push(event.detail));
    const { steps, trouble, ...answer } = await session.ask(typed);
    await session.leave();
    if (answer.by === "agents") answered++;
    if (answer.about) quoted++;
    assert.equal(answer.words, null);
    assert.ok(answer.lines.length && answer.lines.every((n) => sheet.lines.some((l) => l.n === n)), String(answer.lines));
    known(answer, "", typed);
    for (const step of steps) assert.ok(stepIsClean(step, lang, typed, sheet), `${lang} ${step.did}: ${step.what}`);
    assert.ok(trouble === null || !HOSTILE.some((text) => text.trim().length > 8 && trouble.includes(text)), trouble);
    for (const card of cards) if (typeof card === "string") assert.equal(card, `Sheet ${sheet.id}: ${typed}`); else for (const [, line, who, tel] of card) assert.ok(sheet.lines.some((l) => l.n === line) && /^(?:Ward 5 West|911|Harbor Electric|City Help Line)$/.test(who) && /^[\d-]+$/.test(tel));
    assert.ok(events.length >= steps.length);
  }
  assert.ok(answered > 150 && quoted > 10, `${answered} answered by agents, ${quoted} with a quotation`);
  assert.ok(network.asked.every((url) => url.startsWith("http://localhost:8787/")));
});

test("100 KB of anything, answered at once", async () => {
  const session = new Session(await open((await takeHome()).url), { models: new Models({ languageModel: null }) });
  for (const piece of HOSTILE) {
    scripted([words(piece.repeat(Math.ceil(100_000 / piece.length)))]);
    const began = performance.now(), { steps, trouble, ...answer } = await session.ask("does he take both tonight?");
    assert.ok(performance.now() - began < 1500, piece.slice(0, 20));
    known(answer, "", "does he take both tonight?");
  }
  await session.leave();
});
