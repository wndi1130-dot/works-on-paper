// The door: the papers, the phone, the notes and the receipt, and what happens between them.
// Every reading goes through look.js, every answer through site/reader/session.js. This file only decides who moves and what is shown.
import { gate, dayOf, troubleOf } from "../r/state.js";
import { withSlip } from "../reader/open.js";
import { warm as warmInk } from "../ink/ink.js";
import { warm as warmScan } from "../scan/scan.js";
import { LANGS, ui } from "../sheet/words.js";
import { answerAloud, answerLines, answerMarks, answerView, lineView, NOTHING, partnerView, reads, sayLine, typedWords } from "../ui/answer.js";
import { afterPaint, calm, el, htmlLang } from "../ui/dom.js";
import { askConfirm, askConsent } from "../ui/dialogs.js";
import { Receipt } from "../ui/receipt.js";
import { canSpeak, speak } from "../ui/speak.js";
import { sayDate, t } from "../ui/words.js";
import { Glass } from "./glass.js";
import { buildLens, fitLens } from "./lens.js";
import { lookAt, readPicture } from "./look.js";
import { NAME_CODE, Paper } from "./papers.js";
import { clamp, has, holds, meet, nearestLine, overCode, overLine, overLines, riseTo, roomBeside, sideOf, sideUnder } from "./place.js";
import { DOOR, NAMES, ON_GLASS, onPhone, QUESTIONS, SHORT, tongueOf } from "./words.js";

/** @typedef {import("./place.js").Box} Box */
/** @typedef {import("./look.js").Seen} Seen */
/** @typedef {{ text: string, told: boolean, partner: any[], early?: any, said?: string }} Asked told: its agents have answered, and the phone is on its way to the line. partner: what other sites have said so far. early: what was shown before they had finished. said: what a screen reader was given */

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
const FACTS_MS = 1900; // long enough to read four short facts
const SLIDE_MS = 440;  // a paper changing places, a little longer than its transition

export class Door {
  /** @param {{ lang: string, me: string }} options lang: the phone's language. me: the visitor's own, for questions put to them */
  constructor({ lang, me }) {
    this.root = $("door");
    this.lang = lang;
    this.me = me;
    this.turn = 0; // every new intention raises it; what was under way before then stops at its next step
    this.papers = new Map([...this.root.querySelectorAll(".thing")].map((node) => { const p = new Paper(/** @type {HTMLElement} */ (node)); return [p.name, p]; }));
    this.phone = $("phone");
    this.panel = $("panel");
    this.brackets = $("brackets");
    this.host = $("lens-host");
    this.how = $("how");
    this.notes = /** @type {HTMLElement[]} */ ([...this.root.querySelectorAll("button.note")]);
    this.question = /** @type {HTMLTextAreaElement} */ ($("question"));
    this.sticky = new Image();
    this.sticky.src = "ui/props/sticky.webp";
    this.receipt = new Receipt($("receipt"), { lang: "en" });
    this.narrow = matchMedia("(max-width: 699px)");
    this.unit = 1; // pixels in one printed inch; this and the sizes below are read in measure()
    this.room = { w: 0, h: 0 };
    this.corner = { x: 0, y: 0 };
    this.card = { zoom: 1, cardX: 0, cardY: 0 };
    this.foot = 0; // the height of the language bar
    this.noteInk = { x: 0, y: 0, w: 0, h: 0 };
    this.k = 1;
    this.rest = { w: 0, h: 0 };
    this.pinned = false; // the phone was sent to a line, so the side it shows stays
    this.goal = 0;       // the line the strip was sent to, when another one stands beside it
    /** @type {number[]} */ this.marked = [];
    /** The question that is open. An answer to any other one is not shown. @type {Asked | null} */ this.asked = null;
    /** @type {{ from: "top" | "bottom", height: number }} */ this.where = { from: "bottom", height: 0 };
    /** @type {(() => (Node | null)[]) | null} */ this.inPanel = null;
    this.passing = false; // what is in the panel goes by itself
    /** @type {{ session: any, paper: Paper } | null} */ this.talk = null;
    /** @type {HTMLElement | null} */ this.lens = null;
    this.line = 0;
    this.speech = null;
    /** @type {Promise<import("../reader/models.js").Models> | undefined} */ this.models = undefined;
    this.glass = new Glass(this.phone, {
      window: $("pane"),
      onTake: () => { this.turn++; this.pinned = false; this.goal = 0; },
      onMove: (at) => this.#moved(at),
      onDrop: () => this.#dropped(),
    });
    this.#tongues();
    this.#listen();
    // On a small screen what rises stands on the notes, and their words may need more room than usual.
    new ResizeObserver(() => this.root.style.setProperty("--notes", `${$("notes").offsetHeight}px`)).observe($("notes"));
    this.measure();
    this.glass.put(this.#start());
  }

  get front() { return /** @type {Paper} */ ([...this.papers.values()].find((p) => p.front)); }

  // ---- places ----

  /** Read the sizes of the stage. Called at the start and when the window changes, never while something moves. */
  measure() {
    const origin = $("origin");
    this.unit = parseFloat(getComputedStyle(this.root).getPropertyValue("--in"));
    this.room = { w: this.root.clientWidth, h: this.root.clientHeight };
    this.corner = { x: origin.offsetLeft, y: origin.offsetTop };
    const card = (/** @type {string} */ name) => parseFloat(getComputedStyle(origin).getPropertyValue(name));
    this.card = { zoom: card("--card-zoom"), cardX: card("--card-x"), cardY: card("--card-y") };
    this.foot = $("tongues").offsetHeight;
    const sticky = (/** @type {string} */ name) => parseFloat(getComputedStyle(this.root).getPropertyValue(`--sticky-${name}`));
    this.noteInk = { x: sticky("l"), y: sticky("t"), w: sticky("w"), h: sticky("h") }; // the picture of a note, in inches from the note's corner
    this.glass.measure(this.room, this.narrow.matches);
    this.phone.classList.toggle("strip", this.narrow.matches);
    this.k = this.narrow.matches ? 1 : clamp(this.glass.slab.w / 300, 1, 1.25);
    this.phone.style.setProperty("--k", String(this.k));
    this.#home(this.narrow.matches ? "rise" : "pane");
    // Notes that lie under the paper stay readable: the phone rests above them.
    const under = this.corner.y + 11 * this.unit, notes = $("notes");
    // Beside the paper stand the words, and the phone leaves them free as well.
    const beside = notes.getBoundingClientRect().left - this.root.getBoundingClientRect().left;
    this.rest = { w: !this.narrow.matches && beside > this.corner.x + 8 * this.unit ? beside + 4 : this.room.w, h: !this.narrow.matches && notes.offsetTop >= under ? notes.offsetTop + 8 : this.room.h };
  }

  /** Where the panel lives. Only when it changes: moving it would end a selection or a focus in it. @param {string} id */
  #home(id) { if (this.panel.parentElement?.id !== id) $(id).append(this.panel); }

  /** @param {Paper} paper */
  laid(paper) { return paper.laid({ unit: this.unit, ...this.corner, ...this.card }); }

  /** The phone comes from below, half out of the picture, until it moves by itself. */
  #start() {
    if (this.narrow.matches) return this.#overStrip({ x: 0, y: 6.75, w: 8.5, h: 0.42 });
    const { w, h } = this.glass.slab;
    return { x: this.corner.x + 8.5 * this.unit - w * 0.62, y: this.room.h - h * 0.13 };
  }

  /** @param {Box} boxIn */
  #overStrip(boxIn) {
    const paper = this.laid(this.front), { h } = this.glass.slab;
    return { x: 0, y: Math.round(clamp(paper.y + (boxIn.y + boxIn.h / 2) * paper.unit - h / 2, 0, this.room.h - h)) };
  }

  /** @param {{ x: number, y: number }} at */
  #moved(at) {
    if (!this.lens) return;
    const paper = this.laid(this.front);
    if (this.narrow.matches) {
      const middle = (at.y + this.glass.slab.h / 2 - paper.y) / paper.unit;
      this.#stripLine(nearestLine(this.front.boxes, middle, this.goal));
      return;
    }
    this.host.style.transform = `translate3d(0, ${paper.y - at.y - this.glass.slab.glass.y}px, 0)`;
    if (!this.pinned) this.#side(sideUnder(at.x, this.glass.slab, paper));
  }

  /** @param {"left" | "right"} side */
  #side(side) { if (this.lens && this.lens.dataset.side !== side) this.lens.dataset.side = side; }

  /** @param {string} modes any of: camera, lens, panel */
  #show(modes) { this.phone.dataset.shows = modes; }

  /** One sentence on the enamel. @param {string} text @param {{ label: string, act: () => void } | null} [offer] */
  say(text, offer = null) {
    if (this.narrow.matches) text = ON_GLASS[text] ?? text;
    this.how.replaceChildren(text, ...(offer ? [" ", el("button", { type: "button", class: "text-button", on: { click: offer.act } }, offer.label)] : []));
  }

  // ---- reading ----

  /** Everything the first reading needs, loaded ahead of it, once the door is on the screen and answers to a hand. */
  async warm() {
    const scan = warmScan(), image = this.front.image.decode().catch(() => {});
    await afterPaint();
    await Promise.all([scan, warmInk(), image]);
  }

  /** Go to the square and read it. @param {boolean} [passing] what is found shows for a moment only @returns {Promise<number>} as look() */
  async read(passing = false) {
    const turn = ++this.turn, paper = this.front;
    this.#closePanel();
    this.pinned = false;
    this.goal = 0;
    this.#show("camera");
    this.say(DOOR.reading);
    this.#bracket(null);
    await Promise.all([this.glass.glide(this.narrow.matches ? this.#overStrip(paper.code) : overCode(paper.code, this.glass.slab, this.laid(paper), this.rest)), paper.image.decode().catch(() => {})]);
    if (turn !== this.turn) return 0;
    return this.look(passing);
  }

  /** What lies on the paper and is not part of it. */
  #covers() {
    const door = this.root.getBoundingClientRect();
    return this.notes.map((note) => {
      const r = note.getBoundingClientRect(), w = note.offsetWidth, h = note.offsetHeight;
      const box = { x: r.x - door.x + (r.width - w) / 2, y: r.y - door.y + (r.height - h) / 2, w, h };
      const s = w / 2.6, ink = this.noteInk; // a note is 2.6 in square
      return { box, turn: parseFloat(getComputedStyle(note).rotate) || 0, color: "#FFE98A", image: this.sticky, imageBox: { x: -w / 2 + ink.x * s, y: -h / 2 + ink.y * s, w: ink.w * s, h: ink.h * s } };
    });
  }

  /** Give what is under the glass to the reader. @param {boolean} [passing] @returns {Promise<number>} the turn in which an agent came out of it, or 0 */
  async look(passing = false) {
    const turn = ++this.turn, paper = this.front, { x, y, unit } = this.laid(paper);
    const view = this.glass.window();
    const box = { x, y, w: paper.size.w * unit, h: paper.size.h * unit };
    const { canvas, scale } = lookAt(view, { image: paper.image, box, folded: paper.folded }, this.#covers(), getComputedStyle(this.root).getPropertyValue("--enamel"));
    this.#show("camera");
    const seen = await readPicture(canvas);
    if (turn !== this.turn) return 0;
    if (seen.kind === "nothing") { this.#nothing(paper, view, seen); return 0; }
    await this.#bracket(seen.corners.map((c) => ({ x: c.x / scale, y: c.y / scale })));
    if (turn !== this.turn) return 0;
    if (seen.kind === "refused") { this.#refuse(paper, troubleOf(seen.error), seen); return 0; }
    if (seen.kind === "slip") { await this.#named(paper, seen); return paper.opened ? turn : 0; }
    const held = seen.opened.sheet ? gate(seen.opened, dayOf(new Date())) : "agent";
    if (held === "past" || held === "unsigned") { this.#refuse(paper, held, seen); return 0; }
    this.#take(paper, seen);
    for (const other of seen.others) if (other.kind === "slip") await this.#named(paper, other, { quiet: true });
    if (turn !== this.turn) return 0; // somebody has asked already, and that goes first
    this.#facts(paper, seen, passing);
    return turn;
  }

  /** @param {Paper} paper @param {Extract<Seen, { kind: "opened" }>} seen */
  #take(paper, seen) {
    if (paper.opened?.digest === seen.opened.digest) return;
    this.#leave(paper);
    paper.opened = seen.opened;
    paper.ink = seen.text;
    if (seen.opened.sheet) paper.write(seen.opened.sheet);
    this.#buildLens();
    this.prepare();
  }

  /** The agent is gone when its square is. @param {Paper} paper */
  #leave(paper) {
    if (this.front === paper) { this.#takeBack(); this.marked = []; this.lens = null; this.host.replaceChildren(); }
    if (this.talk?.paper === paper) { this.talk.session.leave(); this.talk = null; }
    paper.opened = null;
    paper.unmark();
  }

  /** @param {Paper} paper @param {Extract<Seen, { kind: "slip" }>} seen @param {{ quiet?: boolean }} [options] */
  async #named(paper, seen, { quiet = false } = {}) {
    if (!paper.opened) { if (!quiet) this.say(DOOR.hold); return; }
    try { await withSlip(paper.opened, seen.text); } catch { return; }
    this.#buildLens();
    if (quiet) return;
    this.#rise(() => [el("h2", { tabindex: "-1" }, t("forPerson", this.lang, { person: seen.person }))], { from: "bottom", height: 200 }, { read: true });
    this.#show("camera panel");
  }

  /** @param {Paper} paper @param {Box} view @param {Extract<Seen, { kind: "nothing" }>} seen */
  #nothing(paper, view, seen) {
    const square = this.#onPage(paper, paper.code);
    if (holds(view, square, 6)) {
      this.#leave(paper);
      this.#trouble("noSquare");
      const note = this.#noteOver(square);
      if (note) this.say(DOOR.covered, { label: "Take it off", act: () => this.uncover() });
      this.#printed([["phone", "failed", "found no square in this picture", seen.ms.scan]], "No square was found, so there is no agent to answer.");
    } else if (holds(view, this.#onPage(paper, NAME_CODE), 6) && paper.folded) {
      this.#rise(() => [el("h2", { tabindex: "-1" }, onPhone("nameGone", this.lang))], { from: "bottom", height: 200 }, { read: true });
      this.#show("camera panel");
    } else if (!paper.opened) this.say(DOOR.hold);
  }

  /** @param {Paper} paper @param {string} kind @param {any} seen */
  #refuse(paper, kind, seen) {
    this.#leave(paper);
    this.#trouble(kind, seen.opened?.sheet?.until);
    this.say(DOOR.refused);
    this.#printed([["phone", "found", "found a square", seen.ms.scan], ["reader", "failed", kind === "changed" ? "refused it: the words are not the words that were signed" : "refused it", seen.ms.scan + seen.ms.open]], "Refused. No agent was started.");
  }

  /** @param {string} kind @param {string} [until] the last day of a sheet that is past it */
  #trouble(kind, until) {
    const date = () => (until ? sayDate(until, this.lang) : "");
    const title = () => (kind === "changed" ? ui("changed", this.lang) : kind === "past" ? ui("pastDate", this.lang, { date: date() }) : kind === "unsigned" ? ui("notSigned", this.lang) : t(kind, this.lang));
    this.#rise(() => [el("h2", { tabindex: "-1", class: kind === "changed" ? "stop-word" : "" }, title()), el("p", {}, t(`${kind}How`, this.lang, { date: date() }))], this.#beside(this.front.code), { read: true });
    this.#show("camera panel");
  }

  /** What came out of the picture, all of it measured. @param {Paper} paper @param {Extract<Seen, { kind: "opened" }>} seen @param {boolean} passing */
  #facts(paper, seen, passing) {
    const { opened, ms } = seen, { card, sheet, sizes, seal } = opened;
    const n = (/** @type {number} */ v) => new Intl.NumberFormat("en").format(v);
    const signer = () => (seal.state === "good" && sheet ? ui("signedBy", this.lang, { name: sheet.from, who: sheet.from, from: sheet.from }) : ui("notSigned", this.lang));
    this.#rise(() => [el("dl", { class: "facts" },
      el("div", {}, el("dt", {}, onPhone("bytes", this.lang)), el("dd", {}, n(sizes.ink))),
      el("div", {}, el("dt", {}, onPhone("helpers", this.lang)), el("dd", {}, n(card.agents.length))),
      sheet ? el("div", {}, el("dt", {}, onPhone("lines", this.lang)), el("dd", {}, n(sheet.lines.length))) : null),
      el("p", { class: "signer" }, signer())], this.#beside(paper.code), { read: true, passing });
    this.#show("camera panel");
    this.#printed([
      ["phone", "found", `found a square, version ${seen.version}`, ms.scan],
      ["reader", "found", `unpacked ${n(sizes.ink)} bytes into ${n(sizes.rows)}`, ms.scan + ms.open],
      ["reader", "found", `found ${card.agents.length === 1 ? "1 agent" : `${card.agents.length} agents`}: ${card.agents.join(", ")}`, ms.scan + ms.open],
      ...(seal.state === "good" && sheet ? [["seal", "found", `is ${sheet.from}'s, and unbroken`, ms.scan + ms.open]] : [["seal", "found", "is not there: nobody signed this", ms.scan + ms.open]]),
    ], `Read from the picture in ${Math.round(ms.scan + ms.open)} ms. Nothing was sent.`);
  }

  /** The receipt of a reading. @param {any[]} rows who, did, what, milliseconds @param {string} end */
  #printed(rows, end) {
    this.receipt.start("Read this square");
    for (const [who, did, what, at] of rows) this.receipt.step({ who, did, what, at: 1 + at, depth: 0 });
    this.receipt.foot.textContent = end;
  }

  /** Close the brackets on four corners, or open them wide. @param {{ x: number, y: number }[] | null} corners inside the glass */
  async #bracket(corners) {
    const { w, h } = this.glass.slab.glass, legs = this.brackets.querySelectorAll("path");
    const pad = 9, arm = 26, low = h - 22 - (this.narrow.matches ? 0 : this.foot);
    const wide = [{ x: 22, y: 22 }, { x: w - 22, y: 22 }, { x: w - 22, y: low }, { x: 22, y: low }];
    const at = corners ? corners.map((c, i) => ({ x: c.x + (i === 0 || i === 3 ? -pad : pad), y: c.y + (i < 2 ? -pad : pad) })) : wide;
    at.forEach((c, i) => {
      const dx = i === 0 || i === 3 ? arm : -arm, dy = i < 2 ? arm : -arm;
      legs[i].setAttribute("d", `M${dx} 0H0V${dy}`);
      /** @type {SVGElement} */ (legs[i]).style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
    });
    if (corners && !calm()) await wait(260);
  }

  // ---- the lens ----

  #buildLens() {
    const paper = this.front, sheet = paper.opened?.sheet;
    this.lens = null;
    if (this.narrow.matches) {
      this.host.style.transform = "";
      this.lens = sheet ? el("div", { class: "strip-line" }) : null;
      this.line = 0;
      this.host.replaceChildren(...(this.lens ? [this.lens] : []));
      this.#moved(this.glass.at);
      return;
    }
    if (!sheet || !paper.text) { this.host.replaceChildren(); return; }
    this.lens = buildLens(sheet, paper.text, this.lang, {
      person: paper.opened.slip?.person,
      onLine: (n) => this.showLine(n),
      onFocus: (n) => { if (this.lens?.contains(document.activeElement) && document.activeElement?.matches(":focus-visible")) this.toLine(n); },
    });
    this.host.replaceChildren(this.lens);
    fitLens(this.lens, this.k);
    if (this.marked.length) this.#markLens(this.marked);
    this.lens.dataset.side = "right";
    this.#moved(this.glass.at);
  }

  /** The strip on a real phone shows one line, large. @param {number} n */
  #stripLine(n) {
    if (!n || n === this.line || !this.lens) return;
    this.line = n;
    const line = this.front.opened?.sheet?.lines.find((/** @type {any} */ l) => l.n === n);
    if (!line) return;
    const row = lineView(line, this.lang, { decided: this.marked.includes(n), onLine: () => this.showLine(n) });
    const { lens } = this, held = lens.contains(document.activeElement);
    lens.replaceChildren(el("ol", { class: "answer-lines", role: "list" }, row));
    if (held) /** @type {HTMLElement | null} */ (row.querySelector("button"))?.focus({ preventScroll: true }); // whoever stands on the line goes along to the next one
    lens.dataset.kind = line.type === "urgent" ? "urgent" : "";
    // As large as it fits. A long sentence in a long language steps down once or twice.
    const room = lens.clientHeight - 8;
    for (const size of ["1.25rem", "1.125rem", "1rem", ".9375rem", "max(15px, .75rem)", "max(15px, .6rem)"]) { lens.style.setProperty("--said", size); if (row.offsetHeight <= room) break; }
  }

  /** Slide up to the lines and stay there as a lens. */
  async toLens() {
    const turn = ++this.turn, paper = this.front;
    this.pinned = false;
    this.goal = 0;
    if (!paper.opened) return;
    if (!paper.opened.sheet) { this.#cardView(paper); return; }
    this.#closePanel();
    this.#show("lens");
    if (this.lens) this.lens.dataset.side = "right";
    this.say(DOOR.lens);
    const first = paper.boxes.get(1);
    await this.glass.glide(this.narrow.matches && first ? this.#overStrip(first) : overLines(this.glass.slab, this.laid(paper), this.rest, this.foot));
    if (turn === this.turn && !this.narrow.matches && !paper.folded && !paper.opened.slip) this.#readName(paper);
  }

  /** The name corner is in the glass now, so it is read like the rest: from the picture. @param {Paper} paper */
  async #readName(paper) {
    const { x, y, unit } = this.laid(paper), code = this.#onPage(paper, NAME_CODE);
    const { canvas } = lookAt({ x: code.x - 6, y: code.y - 6, w: code.w + 12, h: code.h + 12 }, { image: paper.image, box: { x, y, w: paper.size.w * unit, h: paper.size.h * unit }, folded: paper.folded }, this.#covers(), "#E8EDEB");
    const seen = await readPicture(canvas);
    if (seen.kind === "slip" && paper.opened && !paper.folded) await this.#named(paper, seen, { quiet: true });
  }

  /** @param {number} n */
  toLine(n) {
    const box = this.front.boxes.get(n);
    if (!box) return Promise.resolve();
    this.turn++;
    this.line = this.narrow.matches ? this.line : n;
    this.goal = n;
    if (this.narrow.matches) return this.glass.glide(this.#overStrip(box));
    const side = sideOf(box);
    this.pinned = side !== "both";
    if (side !== "both") this.#side(side);
    return this.glass.glide(overLine(box, this.glass.slab, this.laid(this.front), this.rest));
  }

  /** @param {number} step */
  nextLine(step) {
    const lines = [...this.front.boxes.keys()];
    if (!this.front.opened?.sheet || !lines.length) return;
    const at = lines.indexOf(this.goal || this.line); // the strip may still be on its way to the one before
    const n = lines[clamp(at < 0 ? 0 : at + step, 0, lines.length - 1)];
    this.#closePanel();
    this.#show("lens");
    this.toLine(n);
    if (!this.narrow.matches) this.lens?.querySelectorAll(".near").forEach((row) => row.classList.remove("near"));
    const row = /** @type {HTMLElement | null | undefined} */ (this.lens?.querySelector(`.lens-row[data-n="${n}"]`));
    row?.classList.add("near");
    // Somebody who stands on a line goes along to the next one, or the focus would be lost when the phone changes columns.
    if (row && document.activeElement?.matches(".lens-row")) row.focus({ preventScroll: true });
    else this.#aloud(n);
  }

  /** Say a line to a screen reader. @param {number} n */
  #aloud(n) {
    const line = this.front.opened?.sheet?.lines.find((/** @type {any} */ l) => l.n === n);
    if (line) $("live").replaceChildren(el("span", { lang: htmlLang(this.lang) }, `${n}. ${sayLine(line, this.lang)}`));
  }

  /** One line, large, with the printed words under it. @param {number} n */
  showLine(n) {
    const line = this.front.opened?.sheet?.lines.find((/** @type {any} */ l) => l.n === n), box = this.front.boxes.get(n);
    if (!line || !box) return;
    const covered = this.narrow.matches && this.phone.contains(document.activeElement);
    this.#takeBack();
    this.#rise(() => [el("ol", { class: "answer-lines", role: "list" }, lineView(line, this.lang)), this.#listenButton([sayLine(line, this.lang)])].filter(Boolean), this.#beside(box));
    this.#show("lens panel");
    if (covered) /** @type {HTMLElement | null} */ (this.panel.querySelector(".panel-close"))?.focus({ preventScroll: true }); // the button that was pressed lies under it now
  }

  /** @param {string[]} texts */
  #listenButton(texts) {
    return canSpeak(this.lang) ? el("button", { type: "button", class: "text-button", on: { click: () => { this.speech?.stop(); this.speech = speak(texts, this.lang); } } }, ui("listen", this.lang)) : null;
  }

  // ---- the panel in the phone ----

  /**
   * @param {() => (Node | null)[]} fill makes the content in the language of the moment @param {{ from: "top" | "bottom", height: number }} where
   * @param {{ read?: boolean, passing?: boolean }} [what] read: it was read just now, so on a small screen it stands on the strip that read it. passing: it goes by itself, so there is nothing to close
   */
  #rise(fill, where, { read = false, passing = false } = {}) {
    this.inPanel = fill;
    this.passing = passing;
    if (this.narrow.matches) this.#home(read ? "phone" : "rise");
    this.panel.hidden = false;
    this.panel.dataset.from = this.narrow.matches ? "bottom" : where.from;
    this.where = where;
    this.#fillPanel();
    this.#sizePanel();
  }

  /** As high as its content, within its room, and never ending in the middle of a row of the lens. */
  #sizePanel() {
    const { style } = this.panel, { from, height } = this.where;
    style.minHeight = "";
    style.maxHeight = this.narrow.matches ? "" : `${height}px`;
    if (this.narrow.matches || !this.lens) return;
    const { side } = this.lens.dataset, above = this.laid(this.front).y - this.glass.at.y - this.glass.slab.glass.y, most = this.glass.slab.glass.h - this.foot;
    const rows = /** @type {HTMLElement[]} */ ([...this.lens.querySelectorAll("li")]).filter((row) => ["both", side].includes(row.dataset.side)).map((row) => {
      const top = above + row.offsetTop - 1, end = top + row.offsetHeight;
      return /** @type {[number, number]} */ (from === "bottom" ? [most - end, most - top] : [top, end + 2]);
    });
    const needs = this.panel.scrollHeight + 2, high = riseTo(height, needs, rows, most);
    if (high !== Math.min(needs, height)) style.minHeight = style.maxHeight = `${high}px`;
  }

  #fillPanel() {
    if (!this.inPanel) return;
    this.panel.lang = htmlLang(this.lang);
    // The same button stays while the panel is open, so that a press is not lost when an answer comes in the middle of it.
    const kept = this.passing ? null : /** @type {HTMLElement | null} */ (this.panel.querySelector(":scope > .panel-close"));
    const close = this.passing ? null : kept ?? el("button", { type: "button", class: "text-button panel-close", on: { click: () => this.dismiss() } });
    if (close) close.textContent = t("close", this.lang);
    const inside = /** @type {Node[]} */ (this.inPanel().filter(Boolean));
    for (const old of [...this.panel.childNodes]) if (old !== kept) old.remove();
    this.panel.append(...(close && !kept ? [close] : []), ...inside);
    this.panel.scrollTop = 0;
  }

  /** The phone was moved away from what it had just read. From then on it is a lens. */
  #movedOn() {
    if (!this.passing || !this.front.opened) return;
    this.#closePanel();
    if (this.front.opened.sheet) this.#show("lens"); else this.#cardView(this.front);
  }

  /** The question that is open is not wanted any more: its agents stop, and its answer is not shown. What they had done already stays on the receipt. */
  #takeBack() {
    if (!this.asked) return;
    const { told } = this.asked;
    this.asked = null;
    if (told) return;
    this.talk?.session.stop();
    this.receipt.end(null);
  }

  #closePanel() {
    this.#takeBack();
    this.speech?.stop();
    this.inPanel = null;
    this.passing = false;
    this.panel.hidden = true;
    this.panel.replaceChildren();
  }

  /** Close what rose and go on with the lens. */
  dismiss() {
    const inside = this.panel.contains(document.activeElement);
    this.#closePanel();
    if (this.front.opened?.sheet) this.#show("lens"); else if (this.front.opened) this.#cardView(this.front); else this.#show("camera");
    if (inside) $("grip").focus({ preventScroll: true });
  }

  /** Where the panel rises beside something on the paper. @param {Box} boxIn */
  #beside(boxIn) { return roomBeside(boxIn, this.glass.at, this.glass.slab, this.laid(this.front), this.foot); }

  /** @param {Paper} paper @param {Box} boxIn @returns {Box} */
  #onPage(paper, boxIn) {
    const { x, y, unit } = this.laid(paper);
    return { x: x + boxIn.x * unit, y: y + boxIn.y * unit, w: boxIn.w * unit, h: boxIn.h * unit };
  }

  // ---- questions ----

  /** Who can answer. One for the whole page, so that a choice in the settings counts everywhere. */
  modelsReady() {
    this.models ??= import("../reader/models.js").then(({ Models }) => new Models());
    this.models.catch(() => { this.models = undefined; });
    return this.models;
  }

  /** The runtime is large, so it comes after the first picture. */
  async #engine() {
    const [{ Session }, models] = await Promise.all([import("../reader/session.js"), this.modelsReady()]);
    return { Session, models };
  }

  /** The two questions that are put to the visitor before anything leaves the page or cannot be undone. @param {any} opened */
  asks(opened) {
    const { sheet } = opened;
    return {
      consent: (/** @type {any} */ info) => askConsent(info, { lang: this.me, sheet, person: opened.slip?.person ?? null }),
      confirm: (/** @type {any[]} */ items, /** @type {{ signal?: AbortSignal }} */ { signal } = {}) => askConfirm(items, { lang: this.me, sheet, signal }),
    };
  }

  /** @returns {Promise<any>} */
  async session() {
    const paper = this.front;
    const { Session, models } = await this.#engine();
    if (!paper.opened) return null;
    if (this.talk?.paper === paper) return this.talk.session;
    const session = new Session(paper.opened, { lang: "en", models, ask: this.asks(paper.opened) });
    session.addEventListener("step", (/** @type {any} */ e) => this.receipt.step(e.detail));
    session.addEventListener("verdict", (/** @type {any} */ e) => this.#verdict(paper, e.detail));
    session.addEventListener("passed", (/** @type {any} */ e) => this.#passed(paper, e.detail));
    session.addEventListener("partner", (/** @type {any} */ e) => { this.#partner(paper, e.detail); });
    this.talk = { session, paper };
    return session;
  }

  /** Get ready for the first question while nothing else is going on. */
  prepare() {
    const go = () => this.session().then((s) => s?.ready()).catch(() => {});
    if ("requestIdleCallback" in globalThis) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 800);
  }

  /** Ask the paper in front. Reads it first when nobody has. @param {string} typed */
  async ask(typed) {
    const text = typed.trim();
    if (!text) { this.question.focus(); return; }
    if (!this.front.opened && !(await this.read())) return;
    /** @type {Asked} */ const mine = { text, told: false, partner: [] };
    const paper = this.front;
    this.turn++;
    this.#takeBack();
    this.asked = mine;
    this.#pending(paper, text);
    this.receipt.start(text);
    try {
      const session = await this.session();
      if (this.asked !== mine) return;
      const answer = await session.ask(text);
      if (this.asked !== mine) return;
      mine.told = true;
      this.receipt.end(answer);
      await this.#answered(paper, answer, mine);
    } catch (error) {
      if (this.asked !== mine) return;
      console.error(error);
      if (mine.early) { this.receipt.end(mine.early); await this.#answered(paper, mine.early, mine); return; }
      this.#takeBack();
      this.#rise(() => [el("h2", { tabindex: "-1" }, t("notFinished", this.lang))], { from: "bottom", height: 260 });
    }
  }

  /** @param {Paper} paper @param {string} text */
  #pending(paper, text) {
    this.speech?.stop();
    this.marked = [];
    paper.unmark();
    this.#markLens([]);
    this.#waiting(text);
    this.#show(paper.opened.sheet ? "lens panel" : "panel");
  }

  /** The question, and that the helpers are looking. What other sites have answered is shown at once. @param {string} text @param {any[]} [said] */
  #waiting(text, said = []) {
    const from = this.panel.hidden ? "bottom" : /** @type {"top" | "bottom"} */ (this.panel.dataset.from);
    this.#rise(() => [el("p", { class: "asked", dir: "auto", lang: "" }, text), ...said.map(partnerView), el("p", { class: "waiting", role: "status" }, onPhone("working", this.lang))], { from, height: said.length ? 320 : 200 });
  }

  /** Code has compared; the line is marked before the helper has finished talking. @param {Paper} paper @param {any} verdict */
  #verdict(paper, verdict) {
    if (this.front === paper && this.asked) this.#decide(paper, [verdict.line]);
  }

  /** What another site has answered is shown at once, under what is there already. @param {Paper} paper @param {any} said */
  #partner(paper, said) {
    const mine = this.asked;
    if (this.front !== paper || !mine) return;
    mine.partner.push(said);
    if (!mine.early) { this.#waiting(mine.text, [...mine.partner]); return; }
    mine.early = { ...mine.early, partner: [...mine.partner] };
    this.#tell(paper, mine.early, mine, true);
  }

  /** A limit is passed for sure. It is said at once, with the call under it; the helper may finish in peace. @param {Paper} paper @param {any} verdict */
  async #passed(paper, verdict) {
    const mine = this.asked;
    if (this.front !== paper || !mine || mine.early) return;
    await this.#decide(paper, [verdict.line]);
    if (this.asked !== mine || mine.early) return;
    mine.early = { ...NOTHING, verdict, lines: [verdict.line], partner: [...mine.partner] };
    this.#tell(paper, mine.early, mine, true);
  }

  /** Mark the lines and hold the phone beside the first. @param {Paper} paper @param {number[]} lines */
  async #decide(paper, lines) {
    if (String(lines) !== String(this.marked)) {
      this.marked = lines;
      paper.mark(lines);
      this.#markLens(lines);
      if (this.narrow.matches) { this.line = 0; this.#moved(this.glass.at); }
    }
    if (this.glass.held || !lines[0]) return;
    await this.toLine(lines[0]);
  }

  /** @param {number[]} lines */
  #markLens(lines) {
    if (!this.lens || this.narrow.matches) return;
    for (const row of this.lens.querySelectorAll("li, .lens-row")) row.classList.remove("marked");
    for (const n of lines) this.lens.querySelector(`.lens-row[data-n="${n}"]`)?.closest("li")?.classList.add("marked");
  }

  /** @param {Paper} paper @param {any} answer @param {Asked} mine the question */
  async #answered(paper, answer, mine) {
    const { sheet } = paper.opened;
    const lines = answerLines(answer, sheet), marks = answerMarks(answer, sheet);
    if (sheet && lines[0]) {
      await this.#decide(paper, marks);
      if (!marks.length) await this.toLine(lines[0]);
    }
    if (this.asked !== mine) return;
    this.asked = null; // it has its answer
    this.#tell(paper, answer, mine);
    this.say(answer.verdict ? DOOR.answered : sheet ? DOOR.lens : DOOR.card);
  }

  /** The answer on the phone. @param {Paper} paper @param {any} answer @param {Asked} mine @param {boolean} [working] the helper is still talking */
  #tell(paper, answer, mine, working = false) {
    const { sheet } = paper.opened, box = paper.boxes.get(answerLines(answer, sheet)[0]) ?? null;
    const view = () => {
      const node = answerView(answer, sheet, this.lang, {
        typed: false,
        onCall: (call) => this.call(call, sheet),
        onListen: (texts) => { this.speech?.stop(); this.speech = speak(texts, this.lang); },
        onLine: (n) => this.toLine(n),
      });
      return [el("p", { class: "asked", dir: "auto", lang: "" }, ...(answer.counted ? typedWords(answer.counted) : [mine.text])), node, answer.asOf ? el("p", { class: "as-of" }, t("itKnows", this.lang, { date: sayDate(answer.asOf, this.lang) })) : null, working ? el("p", { class: "waiting" }, onPhone("working", this.lang)) : null];
    };
    // The end of what is there already: a finger may be on the call.
    if (!working && mine.early && !this.panel.hidden && reads(mine.early, sheet, this.lang) === reads(answer, sheet, this.lang)) {
      this.inPanel = view;
      this.panel.querySelector(".waiting")?.remove();
      this.#sizePanel();
      return;
    }
    this.#rise(view, box ? this.#beside(box) : { from: "bottom", height: this.glass.slab.glass.h - this.foot });
    this.#show(sheet ? "lens panel" : "panel");
    if (box && this.narrow.matches) this.#seeLine(box);
    // Said once: the end does not read the verdict out again. Without a verdict it is all there is to read, and no button.
    const words = (/** @type {string} */ some) => [...this.panel.querySelectorAll(some)].map((p) => p.textContent);
    const said = words(".answer-verdict, .answer-sum").join(" ") || [...words(".answer-partner > *"), ...answerAloud(answer, sheet, this.lang), ...words(".answer-trouble")].join(" ");
    if (said !== mine.said) $("live").replaceChildren(el("span", { lang: htmlLang(this.lang) }, said));
    mine.said = said;
  }

  /** On a small screen the answer covers half of the page, so the page scrolls until the line that decided is in the other half. @param {Box} boxIn */
  #seeLine(boxIn) {
    const line = this.#onPage(this.front, boxIn), top = this.root.getBoundingClientRect().top + scrollY + line.y;
    const free = this.panel.getBoundingClientRect().top;
    if (top - scrollY > 24 && top + line.h - scrollY < free - 12) return;
    scrollTo({ top: Math.max(0, top - Math.max(40, free * 0.55)), behavior: calm() ? "instant" : "smooth" });
  }

  /** Ask before a number is dialled. @param {{ who: string, tel: string, n: number }} call @param {any} sheet */
  async call(call, sheet) {
    if (await askConfirm([{ action: "call_line", arguments: { line: call.n } }], { lang: this.me, sheet })) location.href = `tel:${call.tel.replace(/[^\d+*#]/g, "")}`;
  }

  // ---- other papers ----

  /** A plain agent has no lines to lay over the card, so the phone says what it is. @param {Paper} paper */
  #cardView(paper) {
    const { card, copies } = paper.opened, dates = Object.values(copies || {}).map((/** @type {any} */ c) => c.as_of).sort();
    this.#rise(() => [el("h2", { tabindex: "-1", lang: "en" }, card.title), el("p", { lang: "en" }, card.description),
      el("p", {}, dates.length ? t("itKnows", this.lang, { date: sayDate(dates[0], this.lang) }) : t("itHasNoCopy", this.lang)),
      el("p", {}, t("goHomeNoSite", this.lang))], { from: "bottom", height: this.glass.slab.glass.h - this.foot });
    this.#show("panel");
    this.say(DOOR.card);
  }

  /** Change places: this paper comes to the front, the one in front goes to the side. @param {string} name */
  async bring(name) {
    const next = this.papers.get(name), last = this.front;
    if (!next || next === last) return;
    const turn = ++this.turn;
    this.#closePanel();
    this.#show("camera");
    this.marked = [];
    last.unmark();
    this.#notesHome();
    last.node.dataset.place = "side";
    next.node.dataset.place = "front";
    this.root.dataset.front = name;
    this.notes.forEach((note, i) => { const question = QUESTIONS[/** @type {keyof typeof QUESTIONS} */ (name)][i]; note.replaceChildren(el("span", { lang: tongueOf(question) }, question)); });
    this.root.querySelector(".notes")?.setAttribute("aria-label", `Ask ${NAMES[/** @type {keyof typeof NAMES} */ (name)]}`);
    this.lens = null;
    this.host.replaceChildren();
    this.pinned = false;
    this.goal = 0;
    if (next.opened) this.#buildLens();
    next.writeFromFile().catch(() => {});
    // On a small screen it was pressed further down the page. It is shown from its top.
    if (this.narrow.matches) scrollTo({ top: Math.max(0, this.root.getBoundingClientRect().top + scrollY + this.corner.y - 40), behavior: calm() ? "instant" : "smooth" });
    await wait(calm() ? 0 : SLIDE_MS);
    if (turn === this.turn) await this.readOn();
  }

  /** Read, and go on to the lines when something was read. */
  async readOn() {
    const turn = await this.read(true);
    if (turn) await this.#afterFacts(turn);
  }

  /** Leave the facts on the phone for a moment, then go on, unless somebody took over since they were read. @param {number} turn */
  async #afterFacts(turn) {
    await wait(calm() ? 0 : FACTS_MS);
    if (turn === this.turn) await this.toLens();
  }

  /** The first ten seconds. */
  async show() {
    const { turn } = this;
    const began = performance.now();
    await this.warm();
    this.front.writeFromFile().catch(() => {});
    if (!calm()) await wait(Math.max(0, 600 - (performance.now() - began)));
    if (turn === this.turn) await this.readOn();
  }

  // ---- the hand ----

  #dropped() {
    const view = this.glass.window(), middle = { x: view.x + view.w / 2, y: view.y + view.h / 2 };
    const paper = this.front, page = this.#onPage(paper, { x: 0, y: 0, ...paper.size });
    if (!has(page, middle)) {
      const door = this.root.getBoundingClientRect();
      for (const other of [...this.papers.values()].reverse()) {
        if (other.front) continue;
        const r = other.node.getBoundingClientRect();
        if (meet(view, { x: r.x - door.x, y: r.y - door.y, w: r.width, h: r.height }) && has({ x: r.x - door.x - 60, y: r.y - door.y - 60, w: r.width + 60, h: r.height + 60 }, middle)) { this.bring(other.name); return; }
      }
    }
    if (holds(view, this.#onPage(paper, paper.code), 6)) this.look();
    else if (!paper.opened) {
      this.#show("camera");
      this.say(DOOR.hold);
    } else this.#movedOn();
  }

  /** @param {Box} square */
  #noteOver(square) {
    return this.#covers().map((c, i) => ({ ...c, note: this.notes[i] })).find((c) => meet(c.box, square))?.note ?? null;
  }

  /** Every note back where it came from. */
  #notesHome() {
    for (const note of this.notes) {
      note.style.translate = "";
      note.classList.remove("loose");
    }
  }

  /** Put the notes back and read again. */
  async uncover() {
    this.#notesHome();
    await wait(calm() ? 0 : 260);
    await this.readOn();
  }

  /** Put the first note over the square, for those who do not drag. */
  async cover() {
    const note = this.notes[2], door = this.root.getBoundingClientRect(), r = note.getBoundingClientRect(), [dx, dy] = moved(note);
    const square = this.#onPage(this.front, this.front.code);
    note.classList.add("loose");
    note.style.translate = `${Math.round(dx + square.x + square.w / 2 - (r.x - door.x + r.width / 2))}px ${Math.round(dy + square.y + square.h / 2 - (r.y - door.y + r.height / 2))}px`;
    await wait(calm() ? 0 : 260);
    await this.read();
  }

  /** Fold the name corner back, or open it again; then look at it. */
  async fold() {
    const paper = this.front;
    if (paper.isCard) return;
    paper.fold(!paper.folded);
    if (paper.opened) paper.opened.slip = null;
    this.#buildLens();
    this.say(paper.folded ? DOOR.folded : DOOR.unfolded);
    const turn = ++this.turn;
    this.#closePanel();
    this.#show("camera");
    this.#bracket(null);
    await this.glass.glide(this.narrow.matches ? this.#overStrip(NAME_CODE) : overCode(NAME_CODE, this.glass.slab, this.laid(paper), this.rest));
    if (turn === this.turn) await this.look();
  }

  // ---- language and listening ----

  #tongues() {
    const bar = $("tongues");
    bar.setAttribute("aria-label", "Language of the phone");
    // Whoever steers by voice says what is on the key, so its name holds that too.
    bar.replaceChildren(...LANGS.map(({ id, name }) => {
      const short = SHORT[/** @type {keyof typeof SHORT} */ (id)];
      return el("button", { type: "button", lang: htmlLang(id), "aria-label": /\p{Lo}/u.test(short) ? name : `${name} (${short})`, title: name, "aria-pressed": String(id === this.lang), on: { click: () => this.speakIn(id) } }, short);
    }));
  }

  /** @param {string} lang */
  speakIn(lang) {
    if (lang === this.lang) return;
    this.lang = lang;
    for (const [i, button] of [...$("tongues").children].entries()) button.setAttribute("aria-pressed", String(LANGS[i].id === lang));
    this.speech?.stop();
    if (this.narrow.matches) this.line = 0;
    const side = this.lens?.dataset.side;
    this.#buildLens();
    if (this.lens && side) this.lens.dataset.side = side;
    if (this.inPanel) { this.#fillPanel(); this.#sizePanel(); }
    document.fonts.ready.then(() => { if (this.lens && !this.narrow.matches && this.lang === lang) fitLens(this.lens, this.k); });
  }

  #listen() {
    const { root } = this;
    $("ask").addEventListener("submit", (event) => { event.preventDefault(); this.ask(this.question.value); });
    this.question.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); this.ask(this.question.value); }
    });
    for (const note of this.notes) this.#noteMoves(note);
    for (const paper of this.papers.values()) paper.node.querySelector(".bring")?.addEventListener("click", () => this.bring(paper.name));
    root.querySelector(".corner")?.addEventListener("click", () => this.fold());
    this.phone.addEventListener("keydown", (event) => this.#key(event));
    addEventListener("keydown", (event) => { if (event.key === "Escape" && !event.isComposing && this.inPanel && (event.target === document.body || root.contains(/** @type {Node} */ (event.target)))) this.dismiss(); });
    let due = 0;
    addEventListener("resize", () => { cancelAnimationFrame(due); due = requestAnimationFrame(() => this.#resized()); });
  }

  #resized() {
    const before = this.room, narrow = this.phone.classList.contains("strip");
    this.measure();
    const { room } = this;
    if (before.w === room.w && before.h === room.h) return;
    if (narrow !== this.narrow.matches || this.lens) this.#buildLens();
    const box = this.marked[0] ? this.front.boxes.get(this.marked[0]) : null;
    if (box) this.toLine(this.marked[0]);
    else if (this.front.opened?.sheet) this.glass.put(this.narrow.matches ? this.#overStrip(this.front.boxes.get(1) ?? this.front.code) : overLines(this.glass.slab, this.laid(this.front), this.rest, this.foot));
    else this.glass.put(this.front.opened ? overCode(this.front.code, this.glass.slab, this.laid(this.front), this.rest) : this.#start());
  }

  /** @param {KeyboardEvent} event */
  #key(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || /** @type {Element} */ (event.target).closest("input, textarea")) return;
    const step = event.shiftKey ? 64 : 16;
    const by = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step } }[event.key];
    if (by) {
      if (/** @type {Element} */ (event.target).closest(".panel")) return; // the arrows scroll a long answer
      this.turn++;
      this.pinned = false;
      this.goal = 0;
      this.glass.nudge(by);
      this.#movedOn();
    } else if (event.key === "j" || event.key === "J") this.nextLine(1);
    else if (event.key === "k" || event.key === "K") this.nextLine(-1);
    else if (event.key === "s" || event.key === "S") this.readOn();
    else return;
    event.preventDefault();
  }

  /** A tap on a note asks it. A note that is dragged stays where it is left, on the square if you like. @param {HTMLElement} note */
  #noteMoves(note) {
    /** @type {{ id: number, x: number, y: number, dx: number, dy: number, moving: boolean, due: number } | null} */ let grip = null;
    note.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary || this.narrow.matches) return;
      const [dx, dy] = moved(note);
      grip = { id: event.pointerId, x: event.clientX - dx, y: event.clientY - dy, dx, dy, moving: false, due: 0 };
    });
    note.addEventListener("pointermove", (event) => {
      if (!grip || event.pointerId !== grip.id) return;
      const dx = event.clientX - grip.x, dy = event.clientY - grip.y;
      if (!grip.moving && Math.hypot(dx - grip.dx, dy - grip.dy) < 6) return;
      if (!grip.moving) { grip.moving = true; note.setPointerCapture(event.pointerId); note.classList.add("held", "loose"); }
      grip.dx = dx;
      grip.dy = dy;
      grip.due ||= requestAnimationFrame(() => { if (grip) { grip.due = 0; note.style.translate = `${grip.dx}px ${grip.dy}px`; } });
    });
    const end = (/** @type {PointerEvent} */ event) => {
      if (!grip || event.pointerId !== grip.id) return;
      const { moving, due, dx, dy } = grip;
      cancelAnimationFrame(due);
      grip = null;
      if (!moving) return;
      note.style.translate = `${dx}px ${dy}px`;
      note.classList.remove("held");
      note.dataset.dragged = "yes";
      setTimeout(() => { delete note.dataset.dragged; }, 60);
      const covered = Boolean(this.#noteOver(this.#onPage(this.front, this.front.code)));
      if (covered) this.read();
      else if (!this.front.opened) this.readOn();
    };
    note.addEventListener("pointerup", end);
    note.addEventListener("pointercancel", end);
    note.addEventListener("click", () => { if (!note.dataset.dragged) this.ask(note.textContent ?? ""); });
  }
}

/** How far a note was moved from its place. @param {HTMLElement} note @returns {number[]} */
function moved(note) {
  const [dx, dy = 0] = (note.style.translate || "0px").split(" ").map(parseFloat);
  return [dx, dy];
}
