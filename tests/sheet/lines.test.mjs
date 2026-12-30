// The phrase book as a whole: every pattern, every value it allows, every language.
import test from "node:test";
import assert from "node:assert/strict";
import board from "../../site/sheet/board-phrases.js";
import { near, parseHead, parseLine, PATTERNS, say, sayHead } from "../../site/sheet/lines.js";
import { DO_GROUPS, EXTRAS, FOODS, FROM, HOURS, MEASURES, PLACES, PURPOSES, SENTENCES, SIGNS, THENS, TOPICS, VISITS, HEADS } from "../../site/sheet/book.js";
import { LANGS, ui, UI } from "../../site/sheet/words.js";

const OTHERS = LANGS.map((l) => l.id).filter((id) => id !== "en");

/** A small seeded generator, so a failure can be run again. */
function dice(seed) {
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  const int = (a, b) => a + Math.floor(next() * (b - a + 1)), one = (list) => list[int(0, list.length - 1)];
  const some = (list, most) => { const left = [...list]; return Array.from({ length: int(1, Math.min(most, left.length)) }, () => left.splice(int(0, left.length - 1), 1)[0]); };
  return { next, int, one, some };
}

const WHO = ["911", "Ward 5 West", "Harbor Electric", "Dr. Ruiz", "555-0142", "Nurse Kim", "City Help Line"];
const DRUGS = ["Furosemide", "Metoprolol ER", "Vitamin B12", "metFORMIN", "Insulin-like Test", "Co-trimoxazole"];
const key = (table, d) => d.one(Object.keys(table));
const fraction = (d, [min, max, places]) => { const f = 10 ** places; return d.int(Math.ceil(min * f), Math.floor(max * f)) / f; };

/** One line of a pattern, with values from all of the range it allows. */
function make(id, d) {
  const [type, about, dir] = id.split(" ");
  const then = (allow) => { const what = d.one(allow); return what === "go" ? { do: what } : what === "throw-out" ? { do: what, what: d.some(Object.keys(FOODS), 6), from: key(FROM, d) } : { do: what, who: d.one(WHO) }; };
  const med = () => ({ type, group: "medicines", name: d.one(DRUGS), strength: d.one(["40 mg", "0.5 mg", "1,000 mg", "2.5 mg", "50 mcg", "10,000 units", "1 g"]), purpose: key(PURPOSES, d) });
  if (id === "med need") { const pills = d.int(1, 8); return { ...med(), doses: {}, need: { pills, hours: d.int(1, 24), max: d.int(1, 8) } }; }
  if (type === "med") { const slots = d.some(["morning", "noon", "evening", "bedtime"], 4); return { ...med(), doses: Object.fromEntries(["morning", "noon", "evening", "bedtime"].filter((s) => slots.includes(s)).map((s) => [s, d.int(1, 8)])) }; }
  if (type === "stop") return { type, group: "medicines", items: d.some([{ name: "ibuprofen", brands: ["Advil", "Motrin"] }, { name: "naproxen", brands: ["Aleve"] }, { name: "aspirin", brands: [] }, { name: "vitamin K2", brands: [] }], 4) };
  if (type === "do") { const { group, values = [] } = DO_GROUPS[about]; return { type, group, id: about, values: values.map(([, min, max]) => d.int(min, max)) }; }
  if (type === "urgent") return { type, group: "emergency", signs: d.some(Object.keys(SIGNS), 5), then: then(["call", "leave-then-call", "go"]) };
  if (type === "visit") return { type, group: "next", what: d.one([...Object.keys(VISITS), "Dr Lee", "Sleep study"]), at: `${new Date(Date.UTC(2026, 0, d.int(1, 1400))).toISOString().slice(0, 10)}T${String(d.int(0, 23)).padStart(2, "0")}:${String(d.int(0, 59)).padStart(2, "0")}`, place: d.one(["Room 210", "Building B, Floor 2", "St. Mary Annex"]) };
  if (type === "place") return { type, group: "where-to-go", kind: key(PLACES, d), name: d.one(["Marrow Point High School", "St. Anne Church", "Pier 7"]), address: d.one(["40 Harbor Road", "1200 5th Avenue, Marrow Point"]), extra: d.one([null, ...Object.keys(EXTRAS)]) };
  if (type === "call") { const topic = key(TOPICS, d); return { type, group: ["questions", "refills", "change-visit", "interpreter", "nurse", "ride"].includes(topic) ? "questions" : "who-to-call", topic, hours: d.one([null, ...Object.keys(HOURS)]), who: d.one(WHO), tel: d.one(["555-0142", "211", "1-800-555-0100"]) }; }
  const m = MEASURES[about], unit = key(m.units, d), amount = fraction(d, m.units[unit]);
  if (type === "cap") return { type, group: m.group, what: about, amount, unit, per: m.per };
  const week = d.next() < 0.4;
  return { type, group: m.group, what: about, dir, amount, unit, span: m.span ? { n: d.int(1, week ? 12 : 30), unit: week ? "week" : "day" } : null, then: then(m.then) };
}

const generated = [];
{ const d = dice(20261223); for (let i = 0; i < 130; i++) for (const id of Object.keys(SENTENCES)) generated.push([id, make(id, d)]); }

test("5,000 lines and more: reading what was said gives the same line", () => {
  assert.ok(generated.length >= 5000, `${generated.length}`);
  for (const [id, line] of generated) {
    const { text, source } = say(line, "en"), back = parseLine(text);
    assert.equal(source, "printed");
    assert.deepStrictEqual(back, { n: null, ...line, text }, `${id}: ${text}`);
    assert.deepStrictEqual(parseLine(`7. ${text}`), { n: 7, ...line, text });
  }
});

test("every end of every range is printable, and one step past it is not", () => {
  for (const [what, m] of Object.entries(MEASURES)) for (const [unit, [min, max, places]] of Object.entries(m.units)) for (const dir of m.dirs ?? [undefined]) {
    const step = 10 ** -places, line = (amount) => ({ type: m.type, what, dir, amount: Number(amount.toFixed(places)), unit, per: m.per, span: m.span ? { n: 1, unit: "day" } : null, then: { do: "call", who: "911" } });
    for (const n of [min, max]) assert.ok(parseLine(say(line(n), "en").text), `${what} ${n} ${unit}`);
    for (const n of [min - step, max + step]) assert.equal(parseLine(say(line(n), "en").text), null, `${what} ${n} ${unit}`);
  }
});

// Written apart from units.js on purpose.
const CONVERT = { lb: (n) => n * 0.45359237, F: (n) => ((n - 32) * 5) / 9, cups: (n) => n * 0.24, oz: (n) => n * 0.03, foot: (n) => n * 0.3048, gallon: (n) => n * 3.785412, "mg/dL": (n) => n / 18.016 };
const DO_UNITS = { "keep-insulin-below": "F", "generator-outside": "foot", "store-water": "gallon" };
const HAN = Object.fromEntries([..."一兩三四五六七八"].map((c, i) => [c, i + 1]));
const numbers = (text) => (text.replace(/(\d),(?=\d{3}(?!\d))/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number).sort((a, b) => a - b);
const untouched = (line) => [line.name, line.strength, line.address, line.tel, line.who, line.then?.who, line.place, ...(line.items ?? []).flatMap((i) => [i.name, ...i.brands]), VISITS[line.what] ? null : line.type === "visit" ? line.what : null].filter(Boolean).sort((a, b) => b.length - a.length);

test("in every language a line keeps its numbers and names and nothing else", () => {
  for (const [id, line] of generated) for (const lang of OTHERS) {
    const said = say(line, lang), where = `${lang} ${id}: ${said?.text}`;
    assert.ok(said && said.text.length > 3 && !/undefined|null|NaN|[{}#;]|  /.test(said.text), where);
    let rest = said.text;
    for (const name of untouched(line)) { assert.ok(rest.includes(name) || said.text.includes(name), `${where} lost ${name}`); }
    if (lang === "zh") rest = rest.replace(/([一兩三四五六七八])粒/g, (_, c) => ` ${HAN[c]} `);
    const wanted = numbers(say(line, "en").text);
    if (line.type === "visit" && ["ko", "zh", "vi"].includes(lang)) wanted.push(+line.at.slice(5, 7));
    const unit = line.unit ?? DO_UNITS[line.id], n = line.amount ?? line.values?.[0];
    if (CONVERT[unit] && !(unit === "mg/dL" && !["zh", "vi", "ru"].includes(lang))) wanted.push(Number(CONVERT[unit](n).toFixed(1)));
    assert.deepEqual(numbers(rest), wanted.sort((a, b) => a - b), where);
    for (const name of untouched(line)) rest = rest.split(name).join(" ");
    const latin = rest.match(/[A-Za-z]{2,}/g) ?? [], allowed = ["kg", "lb", "mg", "mL", "oz", "dL", "mmol", "CO", "Acetaminophen", "Tylenol"];
    if (["ko", "zh", "ru"].includes(lang)) assert.deepEqual(latin.filter((w) => !allowed.includes(w)), [], where);
    else {
      const english = new Set((say(line, "en").text.toLowerCase().match(/[a-z]{3,}/g) ?? []));
      assert.deepEqual((rest.normalize("NFC").toLowerCase().match(/[\p{L}]{3,}/gu) ?? []).filter((w) => english.has(w) && !["alcohol", "diabetes", "gas", "use", "pus", "hospital", "insulin", "acetaminophen", "tylenol", "mmol"].includes(w)), [], where);
    }
  }
});

test("every table has six filled columns", () => {
  for (const [name, table] of Object.entries({ DO: SENTENCES, EXTRAS, FOODS, FROM, HOURS, PLACES, PURPOSES, SIGNS, THENS, TOPICS, VISITS, HEADS, UI })) {
    for (const [id, row] of Object.entries(table)) {
      const slots = (s) => (s.match(/\{\w+\}/g) ?? []).map((x) => x.replace("{to}", "{who}")).sort();
      for (const { id: lang } of LANGS) { assert.ok(row[lang], `${name} ${id} ${lang}`); assert.deepEqual(slots(row[lang]), slots(row.en), `${name} ${id} ${lang}`); }
    }
  }
});

test("pill directions the Board has are the Board's, word for word", () => {
  const SLOT = { m: "morning", n: "noon", e: "evening", b: "bedtime" }, bare = (s) => s.toLowerCase().replace(/[\s，]/g, "");
  let checked = 0;
  for (const lang of OTHERS) for (const [code, pieces] of Object.entries(board[lang])) {
    const doses = Object.fromEntries([...code.matchAll(/(\d)(\w)/g)].map(([, n, s]) => [SLOT[s], +n]));
    const said = say({ type: "med", name: "Test", strength: "1 mg", purpose: "pain", doses }, lang);
    assert.equal(said.source, "board");
    assert.equal(said.parts.map((p) => p.text).join(""), said.text);
    assert.equal(bare(said.parts.find((p) => p.source === "board").text), bare(pieces.join("")), `${lang} ${code}`);
    checked++;
  }
  assert.equal(checked, 75);
  assert.equal(say({ type: "med", name: "Test", strength: "1 mg", purpose: "pain", doses: { evening: 1 } }, "ko").source, "ours");
  assert.equal(say({ type: "do", id: "weigh-morning", values: [] }, "es").source, "ours");
});

test("a dose is written the way pharmacists ask", () => {
  for (const [, line] of generated) for (const { id } of LANGS) {
    const { text } = say(line, id);
    assert.doesNotMatch(untouched({ ...line, strength: null }).reduce((s, name) => s.replace(name, ""), text).replace(/20\d\d/g, ""), /\d{4}|\.0(?!\d)|(?<!\d)\.\d|\d(?:mg|mcg|mL|kg|lb)\b|µg|\bcc\b|(?<!\p{L})U(?!\p{L})/u, text);
  }
  assert.equal(say(parseLine("Sodium: no more than 2000 mg a day."), "en").text, "Sodium: no more than 2,000 mg a day.");
  for (const lang of OTHERS) assert.match(say(parseLine("Sodium: no more than 2,000 mg a day."), lang).text, /2,000 (mg|мг)/);
  for (const bad of ["Metoprolol 50.0 mg", "Digoxin .125 mg", "HCT 25 mg", "Insulin 10 U", "Digoxin 125 µg", "Metoprolol 50mg", "Metoprolol 1,00 mg"]) assert.equal(parseLine(`${bad}, for the heart: take 1 pill in the morning.`), null, bad);
  assert.equal(parseLine("Metformin 1000 mg, for blood sugar: take 1 pill at noon.").strength, "1,000 mg");
});

test("samples of the wording", () => {
  const says = (text, lang) => say(parseLine(text), lang).text;
  assert.equal(says("Weight up 3 lb or more in 1 day: call Ward 5 West.", "ko"), "1일 사이에 체중이 3 lb(1.4 kg) 이상 늘면 Ward 5 West에 전화하세요.");
  assert.equal(says("Weight up 3 lb or more in 1 day: call Ward 5 West.", "es"), "Si sube 3 lb (1.4 kg) o más de peso en 1 día, llame a Ward 5 West.");
  assert.equal(says("Smell gas: leave the house, then call 911.", "es"), "Olor a gas: salga de la casa y luego llame al 911.");
  assert.equal(says("Chest pain or smell gas: call 911.", "es"), "Dolor de pecho u olor a gas: llame al 911.");
  assert.equal(says("Power out 21 hours or more: call 911.", "ru"), "Нет света 21 час или дольше: позвоните по номеру 911.");
  assert.equal(says("Keep insulin below 86 F.", "vi"), "Giữ insulin ở nhiệt độ dưới 86 °F (30 °C).");
  assert.equal(says("Heart clinic: Friday, January 15, 2027, 10:30 am, Room 210.", "zh"), "心臟門診：2027 年 1 月 15 日星期五上午 10:30，Room 210。");
  assert.equal(says("Furosemide 40 mg, for extra water: take 2 pills in the morning.", "ru"), "Furosemide 40 mg, от лишней жидкости: Принимать по 2 таблетки утром.");
});

test("the head in six languages keeps its names and numbers", () => {
  const head = parseHead("Going home. Sheet 5W-0108-07 from Marrow Point General, Ward 5 West. Printed January 8, 2027. Good until April 8, 2027.");
  for (const lang of OTHERS) {
    const { title, meta } = sayHead(head, lang);
    assert.ok(title && [head.id, head.from, head.unit, "2027", "8"].every((part) => meta.includes(part)), meta);
    assert.doesNotMatch(meta, /[{}]|undefined/);
  }
});

test("every pattern has an example that reads as itself", () => {
  assert.ok(PATTERNS.length >= 50);
  for (const { id, type, group, example, fields } of PATTERNS) {
    const line = parseLine(example);
    assert.equal(line?.type, type, id); assert.equal(line.group, group); assert.equal(line.text, example);
    assert.ok(fields.every((f) => f.hint && f.kind && f.name));
    assert.deepEqual(near(example), { pattern: id, example, why: "This line is right." });
  }
});

test("near names the pattern, shows an example and says what is off", () => {
  for (const [text, pattern, why, fix] of [
    ["Weight up 3 pounds or more in 1 day: call Ward 5 West", "limit weight up", /exactly/, "Weight up 3 lb or more in 1 day: call Ward 5 West."],
    ["sodium: no more than 2000 mg per day", "cap sodium", /exactly/, "Sodium: no more than 2,000 mg a day."],
    ["Drinks: no more than .5 liters a day.", "cap drinks", /exactly/, "Drinks: no more than 0.5 liters a day."],
    ["Metoprolol 50.0 mg, for the heart: take 1 pill at bedtime.", "med", /exactly/, "Metoprolol 50 mg, for the heart: take 1 pill at bedtime."],
    ["Metoprolol 50 mg, for the hart: take 1 pill at bedtime.", "med", /"the hart" does not fit/],
    ["Weight up 300 lb or more in 1 day: call Ward 5 West.", "limit weight up", /1 to 50 lb/],
    ["Weight up 3 lb or more in 1 day", "limit weight up", /needs ":"/],
    ["Heart clinic: Monday, January 15, 2027, 10:30 am, Room 210.", "visit", /Friday, January 15/],
    ["Chest pain or dizziness: call 911.", "urgent", /warning signs/],
    ["Metformin 1000 mg, for blood sugar: take 1 pill in the morning and at bedtime.", "med", /"take 1 pill in the morning and at bedtime" does not fit here/], // the second time is never lost without a word
    ["Furosemide 40 mg, for extra water: take 0.5 pills in the morning.", "med", /1 to 8 whole pills/], ["Furosemide 40 mg, for extra water: take 1/2 pill in the morning.", "med", /"take 1\/2 pill in the morning" does not fit/],
    ["Furosemide 40 mg, for extra water: take 1 pill with food.", "med", /and when/], ["Tylenol 500 mg, for pain: take 1 pill only when needed.", "med need", /only when you need it/],
    ["Do not take ibuprofen (Advil) and naproxen (Aleve) or aspirin.", "stop", /does not fit here/],
    ["Fever 101 degrees or higher: call Ward 5 West.", "limit fever at-least", /exactly/, "Fever 101 F or higher: call Ward 5 West."], ["Fever 38.50 degrees Celsius or higher: call Ward 5 West.", "limit fever at-least", /exactly/, "Fever 38.5 C or higher: call Ward 5 West."],
    ["Fever 100.0 F or higher: call Ward 5 West.", "limit fever at-least", /exactly/, "Fever 100 F or higher: call Ward 5 West."], ["Heart clinic: Friday, January 15, 2027, 2:30 P.M., Room 210.", "visit", /exactly/, "Heart clinic: Friday, January 15, 2027, 2:30 pm, Room 210."],
    ["Shelter: Marrow Point High School, Pier 7. Pets are welcome.", "place", /This line is right/],
    ["Eat more vegetables.", "note", /Note:/], ["", "note", /Note:/],
  ]) {
    const found = near(text);
    assert.equal(found.pattern, pattern, text); assert.match(found.why, why, text); assert.equal(found.fix, fix, text);
    assert.ok(parseLine(found.example));
  }
});

test("hostile lines end quickly", () => {
  const start = performance.now();
  for (const text of ["A ".repeat(150), "A".repeat(300), `A${" 1 mg".repeat(58)}`, "a,".repeat(150), `Do not take ${"a or ".repeat(55)}`, `Shelter: ${"A, ".repeat(90)}`, "1,".repeat(149), "x".repeat(1e6), "Weight up 3 lb or more in 1 day: call A\nB."]) { assert.equal(parseLine(text), null); near(text); }
  assert.ok(performance.now() - start < 2000, `${performance.now() - start} ms`);
});

test("interface words", () => {
  const wanted = "ask askHint listen stop asPrinted tonight now morning noon evening bedtime noPills pillsDue over under short notShort nothingAbout unsure ifWorse callNow callQuestion call notNow notOnSheet needAmount needUnit needTime signedBy signedUnchecked notSigned changed pastDate helperWords heldBack noModel offline scan openPicture language lines consentTitle consentBody consentYes consentNo ourTranslation boardTranslation medicines every-day call-if emergency next questions food-medicine stay-safe where-to-go who-to-call".split(" ");
  for (const key of wanted) for (const { id } of LANGS) assert.ok(ui(key, id, { n: 9, who: "Ward 5 West", tel: "555-0142", span: { n: 1, unit: "week" }, site: "Marrow Point General", date: "x" }).length > 0, `${key} ${id}`);
  assert.equal(ui("over", "en", { n: 9 }), "Over the limit on line 9");
  assert.equal(ui("callNow", "es", { who: "911" }), "Llamar al 911");
  assert.match(ui("unsure", "ko", { n: 10, span: { n: 1, unit: "week" } }), /1주/);
  assert.match(ui("unsure", "ko", { n: 10, span: "1주" }), /1주/);
  assert.throws(() => ui("nothing", "en"), RangeError);
});
