// The page of the press. It holds the table together: the note, the lines, the paper, the clerk and the one thing that cannot be undone.
import { READER } from "../config.js";
import { warm } from "../ink/ink.js";
import { Models } from "../reader/models.js";
import { calm, el } from "../ui/dom.js";
import { Receipt } from "../ui/receipt.js";
import { modelSettings } from "../ui/settings.js";
import { ask } from "./ask.js";
import { Clerk } from "./clerk.js";
import { add, BOOK, day, edit, GROUPS, headTrouble, move, newDraft, notYet, propose, ready, remove, setHead, setNote, tick } from "./draft.js";
import { askDraft, readAsks } from "./family.js";
import { findGaps } from "./gaps.js";
import { NoteView } from "./note-view.js";
import { NOTES } from "./notes.js";
import { PaperView } from "./paper-view.js";
import { pictureOf, save } from "./picture.js";
import { RowsView } from "./row-view.js";
import { desk, Table } from "./table.js";

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const table = new Table();
desk.table = table;

const GROUP_NAMES = /** @type {Record<string, string>} */ ({ medicines: "Medicines", "every-day": "Every day", "call-if": "Call if", emergency: "Emergency", notes: "In your own words", next: "Next", questions: "Questions" });

// ---- the parts ----

const models = new Models();
const paper = new PaperView({ bed: $("bed"), host: $("paper"), place: $("place"), block: $("block") });
const note = new NoteView($("note"), $("marks"), (text) => table.change(setNote(table.draft, text)));
const receipt = new Receipt($("log"));
const rows = new RowsView($("rows"), {
  tick: (key, on) => table.change(tick(table.draft, key, on)),
  move: (key, by) => { table.change(move(table.draft, key, by)); tell(`Moved ${by < 0 ? "up" : "down"}.`); },
  remove: (key) => takeAway(key),
  edit: (key, text) => { const before = table.draft; table.change(edit(before, key, text)); if (table.draft === before) draw(); },
  now: () => marks(),
});
const clerk = new Clerk({ route: async () => ({ kind: (kind = await models.current()), options: models.engineOptions(kind) }), confirm: askToPress });

/** What family_at_home asked, and which of it the draft had a line for. lines: what the draft said then. @type {{ asks: string[], answers: import("./family.js").Asked[], lines: string, stop: AbortController } | null} */
let family = null;
/** @type {any} */
let sheet = null;
let busy = false;
/** Why the clerk stopped the last time, until it is asked again or another note is laid out. */
let stopped = "";
/** It has read this note, and there is still no line on the table. */
let nothing = false;
const NO_LINE = "The clerk put no new line on the table. You can add one from the book.";
/** One of the first buttons was pressed, and no line has come yet. */
let started = false;
/** Which model would read the note now. Null: not known yet, and the page keeps the words it came with. @type {import("../reader/models.js").Kind | null} */
let kind = null;

const tell = (/** @type {string} */ text) => { $("live").textContent = text; };
/** On a small screen the lines lie below the note. When some arrive, go there. */
const toLines = () => { if ($("lines-title").getBoundingClientRect().top > innerHeight * 0.6) $("lines-title").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); };
const count = (/** @type {number} */ n, /** @type {string} */ one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// ---- drawing ----

function draw() {
  const { draft, pressed, pressing } = table;
  const still = pressing;
  const trouble = headTrouble(draft.head);
  $("head-trouble").textContent = trouble ?? "";
  if (trouble) $("head").open = true;
  let long = null;
  if (!trouble && !pressed && !pressing) {
    const shown = paper.show(draft);
    sheet = shown.sheet;
    long = shown.trouble;
    rows.numbers = shown.numbers;
  }
  rows.draw(draft, rows.numbers ?? new Map(), still);
  for (const field of [$("note"), ...$("head").querySelectorAll("input")]) field.readOnly = still;
  $("add").disabled = still;
  marks();

  const ticked = draft.rows.filter((r) => r.ticked).length;
  $("count").textContent = draft.rows.length ? `${ticked} of ${draft.rows.length} ticked` : "";
  $("legend").hidden = Boolean(pressed) || ticked === draft.rows.length; // nothing is in pencil any more, or yet

  const state = ready(draft);
  $("why").textContent = long ?? (draft.rows.length ? (state.ok ? "Every line is ticked. Pressing asks you first." : state.say) : "");
  $("dock").hidden = Boolean(pressed) || !draft.rows.length;
  $("press").className = state.ok && !long ? "button" : "button quiet"; // ink when it can be done
  $("press").disabled = pressing || Boolean(long) || !draft.rows.length;
  $("press").textContent = pressing ? "Pressing" : "Press this sheet";
  $("after").hidden = !pressed;

  drawGaps();
  drawWho();
}

/** Pen marks in the note: a thin line under words that are on the paper, a thick one under the words of the line in hand. */
function marks() {
  note.mark(table.draft.rows.map((r) => r.from), table.draft.rows.find((r) => r.key === rows.current)?.from ?? "");
}

function drawGaps() {
  const { draft } = table;
  const gaps = draft.rows.length && !table.pressed ? findGaps(sheet, draft, notYet(draft)) : [];
  const asked = draft.rows.length && !table.pressed ? familyView() : [];
  $("gaps").hidden = !gaps.length && !asked.length;
  $("gaps").replaceChildren(
    ...(gaps.length ? [el("h3", {}, "What a family would miss"), el("ul", { role: "list" }, ...gaps.map((gap) => el("li", {}, gap.say, " ",
      gap.from && el("button", { type: "button", on: { click: () => { rows.show(null); note.mark(draft.rows.map((r) => r.from), gap.from); } } }, `\u201C${gap.from}\u201D`))))] : []),
    ...asked);
}

/** The questions of the first night at home: first the ones this sheet has no line for. */
function familyView() {
  if (!family) return [];
  const { asks, answers, lines, stop } = family;
  const open = answers.filter((a) => a.open), met = answers.filter((a) => !a.open), done = answers.length === asks.length;
  const old = done && lines !== said(table.draft);
  const list = (/** @type {import("./family.js").Asked[]} */ all) => el("ul", { class: "asked", role: "list" }, ...all.map(({ ask, lines: at, open: no }) => el("li", {}, `\u201C${ask}\u201D`, !no && at.length > 0 && el("span", { class: "by" }, ` ${at.length > 1 ? "Lines" : "Line"} ${at.join(", ")}`))));
  return [
    el("h3", {}, "What a family would ask tonight"),
    el("p", { class: "by" }, !done ? `The agents of this sheet are answering ${count(asks.length, "question")}.`
      : open.length ? `An agent asked this sheet ${count(asks.length, "question")}. It has no line for ${open.length === asks.length ? "any of them" : open.length === 1 ? "this one" : `these ${open.length}`}.`
        : `An agent asked this sheet ${count(asks.length, "question")}. It has a line for each.`),
    ...(open.length ? [list(open)] : []),
    ...(met.length && done ? [el("details", {}, el("summary", {}, `The ${met.length === 1 ? "one" : met.length} it answers`), list(met))] : []),
    ...(old && !stop.signal.aborted ? [el("button", { type: "button", class: "again", on: { click: () => askFamily(asks) } }, "The lines have changed. Ask again")] : []),
  ];
}
const said = (/** @type {import("./draft.js").Draft} */ draft) => draft.rows.map((r) => r.text).join("\n");

/** Put the family's questions to the sheet as it stands. @param {string[]} asks */
async function askFamily(asks) {
  family?.stop.abort();
  if (!asks.length || headTrouble(table.draft.head)) { family = null; return; }
  const mine = (family = { asks, answers: /** @type {import("./family.js").Asked[]} */ ([]), lines: said(table.draft), stop: new AbortController() });
  draw();
  try {
    const all = await askDraft(table.draft, asks, models, { signal: mine.stop.signal, each: (one) => { if (family === mine) { mine.answers.push(one); drawGaps(); } } });
    if (family !== mine) return;
    family = all.length ? { ...mine, asks: all.map((a) => a.ask), answers: all } : null;
  } catch (error) {
    if (family === mine) family = null; // the sheet is no worse for not having been asked
    console.error(error);
  }
  draw();
}

/** The first answer takes a moment, because the site's model is asked whether it is there. */
async function whoAnswers() {
  kind = await models.current();
  document.documentElement.dataset.ready = kind;
  drawWho();
}

const WHERE = { site: "The note goes to this site's model.", own: "The note goes to the model you have a key for.", device: "The model is in this browser, so the note stays here.", none: "" };

function drawWho() {
  const sample = NOTES.find((n) => n.text === table.draft.note);
  const none = kind === "none";
  const { rows: laid } = table.draft, lines = laid.length > 0;
  // The first button stands where the lines will be. Once there are some, it is a small one under the note.
  $("start").hidden = lines;
  $("after-note").hidden = !lines;
  if (lines && started) {
    // The button that was pressed is gone. Whoever has not moved on since goes to the lines.
    if (!document.activeElement || document.activeElement === document.body || $("start").contains(document.activeElement)) $("lines-title").focus({ preventScroll: true });
    started = false;
  }
  for (const [id, says] of [["turn", "Turn the note into lines"], ["again", "Read the note again"]]) {
    $(id).hidden = none;
    $(id).textContent = busy ? "The clerk is reading" : says;
    $(id).disabled = busy || table.pressing || !table.draft.note.trim();
  }
  $("by-hand").hidden = !none || !sample;
  $("tell").hidden = none || !lines || Boolean(table.pressed);
  const left = !lines ? (sample ? "We wrote the lines for this note by hand, so you can still try the rest." : "Pick lines from the book and fill them in.")
    : laid.some((r) => r.by === "clerk") ? "The lines on the table stay, and more can be added from the book." : laid.some((r) => r.by === "hand") ? "These lines were written by hand." : "Lines can be added from the book.";
  const who = !busy && nothing && !lines && !none ? NO_LINE : busy || !stopped ? (none ? `No model is answering here. ${left}` : `An agent named press_clerk reads the note. ${WHERE[kind ?? "site"]}`)
    : `The clerk could not finish: ${stopped} ${none || lines ? left : "Lines can still be added from the book."}`;
  for (const place of document.querySelectorAll(".who")) place.textContent = who;
  for (const button of $("notes").children) {
    button.setAttribute("aria-pressed", String(button.dataset.note === (sample?.id ?? "own")));
    button.disabled = busy || table.pressing;
  }
}

// ---- the note ----

const today = (/** @type {number} */ plus = 0) => {
  const day = new Date();
  day.setDate(day.getDate() + plus);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
};
/** The head for a note of the visitor's own. @returns {import("./notes.js").Head} */
const ownHead = () => ({ from: "Practice Ward", unit: "", id: "PRACTICE-1", printed: today(), until: today(90) });

/** @param {{ text: string, head: import("./notes.js").Head }} next */
async function lay(next) {
  if (busy || table.pressing) return;
  if (table.draft.rows.length && !(await ask({ title: "Clear the table?", body: ["The lines and their ticks go away with this note."], yes: "Clear it", no: "Keep them" }))) return;
  family?.stop.abort();
  family = null;
  rows.current = rows.mending = null;
  receipt.clear();
  nothing = false;
  $("clerk-said").textContent = stopped = "";
  note.text = next.text;
  table.change({ ...newDraft(next.head, next.text), version: table.draft.version + 1, next: table.draft.next });
  fillHead();
  if (!next.text) $("note").focus();
}

for (const button of $("notes").children) button.addEventListener("click", () => {
  const one = NOTES.find((n) => n.id === button.dataset.note), text = one?.text ?? "";
  if (text !== table.draft.note || !text) lay({ text, head: one?.head ?? ownHead() });
});

// ---- lines ----

/** @param {number} key */
function takeAway(key) {
  const at = table.draft.rows.findIndex((r) => r.key === key);
  table.change(remove(table.draft, key));
  const next = table.draft.rows[Math.min(at, table.draft.rows.length - 1)];
  if (next) rows.focus(next.key, '[data-part="tick"]:not([disabled]), [data-part="edit"], [data-part="fix"]');
  else $("add").focus();
  tell("Removed.");
}

function openBook() {
  const words = note.selection;
  const book = $("book");
  const pick = (/** @type {string} */ text) => {
    book.close();
    const { draft, key } = add(table.draft, { text, from: words });
    rows.mend(key);
    table.change(draft);
    rows.focus(key, "textarea");
    /** @type {HTMLTextAreaElement} */ (document.activeElement).select?.();
  };
  book.replaceChildren(
    el("div", { class: "book-head" }, el("h2", { id: "book-title", tabindex: "-1" }, "The book of sentences"), el("button", { type: "button", class: "text-button", on: { click: () => book.close() } }, "Close")),
    el("p", {}, words ? `Pick the closest one, then change its names and numbers. It will be linked to these words of the note: \u201C${words.slice(0, 120)}\u201D` : "Pick the closest one, then change its names and numbers. If you select words in the note first, the line will be linked to them."),
    ...GROUPS.flatMap((group) => [
      el("h3", {}, GROUP_NAMES[group]),
      el("ul", { role: "list" }, ...BOOK.filter((p) => p.group === group).map((p) => el("li", {}, el("button", { type: "button", on: { click: () => pick(p.example) } }, p.example)))),
    ]));
  book.showModal();
  $("book-title").focus();
}

function fillHead() {
  const { head } = table.draft;
  for (const input of $("head").querySelectorAll("input")) input.value = head[/** @type {keyof typeof head} */ (input.name)];
  $("head-said").textContent = `Sheet ${head.id} from ${[head.from, head.unit].filter(Boolean).join(", ")}, good until ${headTrouble(head) ? "a day you still have to give" : day(head.until)}.`;
}

// ---- the clerk ----

/** What the clerk says in words is not shown: what it did is on the table. @param {string} title @param {() => Promise<void>} work */
async function withClerk(title, work) {
  if (busy || table.pressing) return;
  busy = true;
  stopped = "";
  nothing = false;
  heard = performance.now();
  receipt.start(title);
  $("clerk-said").textContent = "";
  draw();
  tell("The clerk is reading the note.");
  const before = new Set(table.draft.rows.map((r) => r.text));
  try {
    await work();
    const fresh = table.draft.rows.filter((r) => !before.has(r.text)).length;
    nothing = !table.draft.rows.length;
    if (!nothing) receipt.foot.textContent = "Drafted by agents. A person ticks every line.";
    if (!table.pressed) $("clerk-said").textContent = fresh ? `The clerk put ${count(fresh, "line")} on the table.` : NO_LINE;
    tell(nothing ? NO_LINE : `${count(table.draft.rows.length, "line")} on the table. None is ticked for you.`);
  } catch (error) {
    receipt.end(null);
    models.failed(kind ?? "none", performance.now() - heard);
    stopped = /** @type {Error} */ (error).message || "It stopped.";
    $("clerk-said").textContent = `The clerk could not finish: ${stopped}`;
    tell("The clerk could not finish.");
  } finally {
    busy = false;
    draw();
  }
}

/** When the clerk was last heard of. A no that comes at once is about that one question; after a long silence the model is taken to be gone. */
let heard = 0;
clerk.addEventListener("step", (/** @type {any} */ { detail }) => { heard = performance.now(); receipt.step(detail); });
clerk.addEventListener("asks", (/** @type {any} */ { detail }) => { askFamily(readAsks(detail)); });

function byHand() {
  const sample = NOTES.find((n) => n.text === table.draft.note);
  if (!sample) return;
  const { draft } = propose(table.draft, sample.byHand, "hand");
  table.change(draft);
  toLines();
  tell(`${count(draft.rows.length, "line")} on the table. None is ticked for you.`);
}

// ---- the press ----

/** The question before the press, for the button and for the agent alike. Throws the reason when there is nothing to ask yet. */
async function askToPress() {
  const no = table.refusal();
  if (no) throw new Error(no);
  const { draft } = table;
  const yes = await ask({
    title: "Press this sheet?",
    body: [
      "Paper cannot be recalled. If a line is wrong, or changes next week, the sheet on the fridge will still say it.",
      `${count(draft.rows.length, "line")}, each one ticked by you. From ${[draft.head.from, draft.head.unit].filter(Boolean).join(", ")}, good until ${day(draft.head.until)}.`,
    ],
    yes: "Press it", no: "Not yet",
  });
  if (yes) desk.agreed = draft.version;
  return yes;
}

async function pressIt() {
  const state = ready(table.draft);
  if (!state.ok) {
    tell(state.say);
    if (state.why === "head") { $("head").open = true; $("head").querySelector("input").focus(); }
    else if (state.keys.length) rows.focus(state.keys[0], '[data-part="tick"]:not([disabled]), [data-part="fix"], [data-part="edit"]');
    return;
  }
  if (!(await askToPress())) return;
  const result = await table.press(desk.agreed);
  if (result.reason) { $("why").textContent = result.reason; tell(result.reason); }
}

/** @type {Promise<void>} */
let down = Promise.resolve();
table.addEventListener("pressing", () => {
  draw();
  if (matchMedia("(max-width: 759px)").matches) $("bed").scrollIntoView({ block: "center" });
  down = paper.down();
});
table.addEventListener("pressed", async () => {
  await down;
  const { pressed } = table;
  await paper.up(pressed);
  if (pressed) drawAfter(pressed);
  draw();
  if (pressed) { showReady(); tell(`Ready. Number of this square: ${pressed.digest}.`); }
});
table.addEventListener("change", (/** @type {any} */ { detail }) => {
  if (detail?.put) queueMicrotask(toLines);
  if (detail?.off) { paper.said = ""; tell("A line changed, so the square came off the paper. Press again when you are ready."); }
  draw();
  fillHead();
});

/** The focus goes to the result. The page moves only when some of it is out of sight. */
function showReady() {
  $("ready-title").focus({ preventScroll: true });
  const { top, bottom } = $("after").getBoundingClientRect();
  if (top < 0 || bottom > innerHeight + 1) $("after").scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
}

const inFours = (/** @type {string} */ digest) => (digest.match(/.{1,4}/g) ?? []).join(" ");

/** @param {NonNullable<Table["pressed"]>} pressed */
function drawAfter(pressed) {
  const picture = el("button", { type: "button", class: "button quiet" }, "Save as picture");
  picture.addEventListener("click", async () => {
    picture.setAttribute("disabled", "");
    picture.textContent = "Drawing it";
    try {
      const { blob } = await pictureOf(/** @type {HTMLElement} */ (paper.paper));
      save(blob, `sheet-${pressed.sheet?.id ?? ""}-${pressed.digest.slice(0, 4)}.png`);
      tell("The picture is saved.");
    } catch (error) {
      console.error(error);
      tell("This browser could not make the picture. Print to a PDF instead.");
      $("ready-note").textContent = "This browser could not make the picture. Print to a PDF instead.";
    } finally {
      picture.removeAttribute("disabled");
      picture.textContent = "Save as picture";
    }
  });
  $("after").replaceChildren(
    el("h3", { id: "ready-title", tabindex: "-1" }, "Ready"),
    el("p", { class: "small" }, `The square was read back from its own dots before you saw it, all ${pressed.sizes.ink} bytes. Change any line and it comes off.`),
    el("p", { class: "number" }, "Number of this square: ", el("b", {}, inFours(pressed.digest))),
    el("p", { class: "small", id: "ready-note" }, `Signed with key ${pressed.keyId}, made in this page a moment ago. It is a practice key. No hospital has listed it, and the reader will say so.`),
    el("div", { class: "go" },
      el("button", { type: "button", class: "button", on: { click: () => print() } }, "Print"),
      picture,
      el("a", { class: "button quiet", href: `..${READER}#${pressed.text}` }, "Open in the reader")));
}

// ---- wiring ----

$("start").addEventListener("click", () => { started = true; }, true);
for (const id of ["turn", "again"]) $(id).addEventListener("click", () => {
  if (table.pressed) table.change({ ...table.draft, version: table.draft.version + 1 });
  withClerk("Turn this note into lines", () => clerk.read(table.draft.note));
});
$("by-hand").addEventListener("click", byHand);
$("add").addEventListener("click", openBook);
$("press").addEventListener("click", pressIt);
$("tell").addEventListener("submit", (/** @type {Event} */ event) => {
  event.preventDefault();
  const text = $("tell-text").value.trim();
  if (!text || busy || table.pressing) return; // the words stay in the box
  $("tell-text").value = "";
  withClerk(text, () => clerk.tell(text, { note: table.draft.note, lines: table.draft.rows.map((r) => `${r.text}${r.ticked ? " (ticked)" : ""}`) }));
});
$("head").addEventListener("change", (/** @type {Event} */ event) => {
  const { name, value } = /** @type {HTMLInputElement} */ (event.target);
  table.change(setHead(table.draft, { [name]: value.trim() }));
  fillHead(); // the fields say what the sheet says, also when the change came too late
});
for (const button of document.querySelectorAll(".settings-of")) button.addEventListener("click", () => {
  const box = $("settings");
  box.replaceChildren(el("h2", { id: "settings-title" }, "Model settings"), modelSettings(models, { onChange: () => { nothing = false; whoAnswers(); } }), el("button", { type: "button", class: "button quiet close", on: { click: () => box.close() } }, "Done"));
  box.showModal();
});
models.addEventListener("change", whoAnswers);

note.text = NOTES[0].text;
table.change({ ...newDraft(NOTES[0].head, NOTES[0].text), version: 2 });
whoAnswers();
warm().catch((error) => console.error(error));
