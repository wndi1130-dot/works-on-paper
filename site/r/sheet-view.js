// A sheet on the screen: what is due now, the paper with the translation laid over it, every line, danger, and who signed it.
import { agentsOf } from "../paper/card.js";
import { lineBox, renderSheet } from "../paper/paper.js";
import { dialable, dosesAt } from "../sheet/check.js";
import { sayHead } from "../sheet/lines.js";
import { ui } from "../sheet/words.js";
import { callButton, glue, sayLine } from "../ui/answer.js";
import { afterPaint, calm, el, svg } from "../ui/dom.js";
import { canSpeak } from "../ui/speak.js";
import { sayTime, t } from "../ui/words.js";
import { drawnCode, drawPaperCode } from "./paper-code.js";

/**
 * @typedef {{
 *   opened: any, ink: string, photo: HTMLCanvasElement | null, lang: string, warning: string,
 *   onLine: (n: number) => void, onKeep: () => boolean, onForget: () => void, isKept: () => boolean, onAnother: () => void,
 * }} SheetOptions
 */

const two = (/** @type {number} */ n) => String(n).padStart(2, "0");

export class SheetView {
  /** @param {SheetOptions} options */
  constructor(options) {
    this.o = options;
    this.sheet = options.opened.sheet;
    /** @type {number[]} */ this.marked = [];
    /** @type {HTMLElement | null} */ this.over = null;
    /** @type {HTMLElement | null} */ this.under = null;
    this.cut = 100;
    this.node = el("div", { class: "sheet-view" });
    this.head = sayHead(this.sheet, options.lang);
    this.heading = el("h1", { class: "sheet-title", tabindex: "-1" }, this.head.title);
    this.now = el("section", { class: "now", "aria-labelledby": "now-head" });
    this.time = el("time");
    this.slot = "";
    // Two pages in the same place: the photograph or the printed English below, the reader's language above, cut where the handle is.
    this.below = el("div", { class: "layer", "aria-hidden": "true" });
    this.above = el("div", { class: "layer over", "aria-hidden": "true" });
    this.stack = el("div", { class: "stack" }, this.below, this.above);
    this.stack.addEventListener("click", (event) => this.#tap(event));
    /** @type {HTMLElement | null} */ this.handle = options.photo || options.lang !== "en" ? this.#handle() : null;
    if (this.handle) this.stack.append(this.handle);
    this.how = el("figcaption");
    this.figure = el("figure", { class: "paper-part" }, this.stack, this.how);
    this.sender = el("p", { class: "sender" });
    this.node.append(...(options.warning ? [el("p", { class: "warning" }, glue(options.warning))] : []), this.now, this.figure);
    this.drawNow();
    this.sayHow();
    this.setSender({ state: options.opened.seal.state === "good" ? "offline" : "none" });
    this.gone = false;
    /** Resolves when everything is there. */
    this.printed = this.#print();
    this.clock = setInterval(() => this.drawNow(), 15000);
  }

  /** Leave nothing running. */
  destroy() {
    this.gone = true;
    clearInterval(this.clock);
    this.node.remove();
  }

  // ---- now ----

  /** The time, the part of the day and the pills due. The pills are only drawn again when the part of the day changes, so nothing moves under a finger. */
  drawNow(now = new Date()) {
    const { lang } = this.o;
    const minute = sayTime(now, lang), due = dosesAt(this.sheet, "now", now);
    if (this.time.textContent !== minute) {
      this.time.textContent = minute;
      this.time.setAttribute("datetime", `${two(now.getHours())}:${two(now.getMinutes())}`);
    }
    if (this.slot === due.slot) return;
    this.slot = due.slot;
    const parts = [el("p", { class: "now-when" }, this.time)];
    if (this.sheet.lines.some((/** @type {any} */ l) => l.type === "med")) {
      parts[0].append(" ", el("span", {}, ui(due.slot, lang)));
      if (due.lines.length) parts.push(el("h2", { id: "now-head", tabindex: "-1" }, ui("pillsDue", lang)), this.#pills(due.lines, due.slot));
      else {
        parts.push(el("h2", { id: "now-head", tabindex: "-1" }, ui("noPills", lang)));
        if (due.next?.lines.length) parts.push(el("p", { class: "now-next" }, `${t("next", lang)}: `, el("b", {}, ui(due.next.slot, lang))), this.#pills(due.next.lines, due.next.slot));
      }
    } else {
      // A sheet without pills: what it says first is what to do first.
      parts.push(el("h2", { id: "now-head", class: "now-first", tabindex: "-1" }, glue(sayLine(this.sheet.lines[0], lang))));
    }
    this.now.replaceChildren(...parts);
  }

  /** Pills drawn as pills. @param {number[]} lines @param {string} slot */
  #pills(lines, slot) {
    const { lang } = this.o;
    const counts = lines.map((n) => this.#line(n).doses?.[slot] || 0);
    const list = el("ul", { class: "now-pills", role: "list" }, ...lines.map((n, i) => {
      const line = this.#line(n);
      return el("li", {}, el("button", { type: "button", on: { click: () => this.o.onLine(n) } },
        el("span", { class: "pills", "aria-hidden": "true" }, ...Array.from({ length: counts[i] }, () => el("i"))),
        el("span", { class: "pill-name", lang: "en" }, el("b", {}, line.name), glue(` ${line.strength}`)), " ",
        el("span", { class: "pill-count" }, glue(t("pills", lang, { n: counts[i] })))));
    }));
    list.style.setProperty("--most", String(Math.max(1, ...counts)));
    return list;
  }

  /** @param {number} n */
  #line(n) { return this.sheet.lines.find((/** @type {any} */ l) => l.n === n); }

  /** Where someone who cannot see the page starts: what is due now. */
  focus() { /** @type {HTMLElement | null} */ (this.now.querySelector("#now-head"))?.focus({ preventScroll: true }); }

  // ---- the paper ----

  /**
   * Print the pages and what stands below them, from the top down. The first time each part waits for its turn: what is due now
   * is on the screen before them, and a slow phone answers a finger in between. In another language the square is known already and the new page is there at once.
   */
  async #print() {
    const { opened, ink, photo, lang } = this.o;
    if (photo) this.below.append(this.under = photo);
    const first = drawnCode(ink) === undefined;
    if (first) await afterPaint();
    if (this.gone) return;
    const print = (/** @type {string} */ language) => renderSheet(this.sheet, {
      lang: language, code: drawPaperCode(ink), slip: opened.slip ? { person: opened.slip.person, code: null } : null,
      sizes: opened.sizes, keyId: opened.seal.keyId,
    });
    try { this.above.append(this.over = print(lang)); } catch (error) { console.error(error); this.figure.hidden = true; } // the sheet still stands below, line by line
    this.mark(this.marked);
    if (first) await afterPaint();
    if (this.gone) return;
    this.node.append(this.#lines(), this.#about());
    this.mark(this.marked);
    if (photo || lang === "en" || !this.over) return;
    await afterPaint();
    if (this.gone) return;
    this.below.append(this.under = print("en"));
    this.mark(this.marked);
  }

  /** The translation comes down over the photograph, so that everyone sees that there is one. */
  async wipe() {
    if (calm() || !this.handle) { this.setCut(100); return; }
    this.setCut(0);
    await this.printed;
    if (this.gone) return;
    void this.stack.offsetHeight; // the way starts at the top
    this.stack.classList.add("wiping");
    this.setCut(100);
    setTimeout(() => this.stack.classList.remove("wiping"), 700);
  }

  /** The bar that slides over the page. A real slider for the keyboard, a wide tab for the thumb. */
  #handle() {
    const { lang, photo } = this.o;
    const handle = el("div", {
      class: "slide", role: "slider", tabindex: "0", "aria-orientation": "vertical", "aria-valuemin": "0", "aria-valuemax": "100",
      "aria-label": t(photo && lang === "en" ? "slideClean" : "slide", lang),
    }, svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, svg("path", { d: "M7 9l5-5 5 5M7 15l5 5 5-5" })));
    const steps = { ArrowUp: -5, ArrowLeft: -5, ArrowDown: 5, ArrowRight: 5, PageUp: -25, PageDown: 25, Home: -100, End: 100 };
    handle.addEventListener("keydown", (event) => {
      const step = steps[/** @type {keyof typeof steps} */ (event.key)];
      if (!step) return;
      event.preventDefault();
      this.setCut(this.cut + step);
    });
    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      handle.focus({ preventScroll: true });
      const box = this.landing();
      const grip = event.clientY - box.top - (this.cut / 100) * box.height;
      const move = (/** @type {PointerEvent} */ e) => this.setCut(((e.clientY - box.top - grip) / box.height) * 100);
      handle.addEventListener("pointermove", move);
      handle.addEventListener("lostpointercapture", () => handle.removeEventListener("pointermove", move), { once: true });
    });
    handle.addEventListener("click", (event) => event.stopPropagation());
    return handle;
  }

  /** How much of the page is in the reader's language, from the top, in percent. @param {number} percent */
  setCut(percent) {
    this.cut = Math.min(100, Math.max(0, percent));
    this.stack.style.setProperty("--cut", `${this.cut}%`);
    this.handle?.setAttribute("aria-valuenow", String(Math.round(this.cut)));
    this.handle?.setAttribute("aria-valuetext", `${Math.round(this.cut)}%`);
  }

  /** Where a line stands on the screen. Nowhere yet, while the page is still being printed. @param {number} n */
  #boxOf(n) { return this.over && lineBox(this.over, n)?.getBoundingClientRect(); }

  /** A finger is wider than a line, so the nearest line counts. @param {MouseEvent} event */
  #tap(event) {
    const slack = 14;
    let best = 0, near = slack;
    for (const line of this.sheet.lines) {
      const box = this.#boxOf(line.n);
      if (!box || event.clientX < box.left - slack || event.clientX > box.right + slack) continue;
      const away = Math.max(box.top - event.clientY, event.clientY - box.bottom, 0);
      if (away < near) { near = away; best = line.n; }
    }
    if (best) this.o.onLine(best);
  }

  /** Put the highlighter on these lines, on every page that has words, and in the list. @param {number[]} lines */
  mark(lines) {
    this.marked = lines;
    for (const page of [this.over, this.under]) {
      if (!page?.classList.contains("paper")) continue;
      page.querySelectorAll(".marked").forEach((/** @type {Element} */ m) => m.classList.remove("marked"));
      for (const n of lines) lineBox(page, n)?.classList.add("marked");
    }
    this.node.querySelectorAll(".line-row").forEach((row) => row.toggleAttribute("data-marked", lines.includes(Number(row.getAttribute("data-line")))));
  }

  /** Scroll so that a line of the paper stands in the free part of the screen, above what has risen over it. @param {number} n @param {number} free height left, in pixels */
  showLine(n, free) {
    const box = this.#boxOf(n);
    if (box) scrollBy({ top: box.top + box.height / 2 - free / 2, behavior: calm() ? "auto" : "smooth" });
  }

  /** What a tap does. A device may name its voices a moment after the page is up. */
  sayHow() { this.how.textContent = t(canSpeak(this.o.lang) ? "tapLine" : "tapLineSilent", this.o.lang); }

  /** Where the page lies on the screen, for the photograph to land on. */
  landing() { return this.stack.getBoundingClientRect(); }

  // ---- every line, large ----

  #lines() {
    const { lang } = this.o;
    /** @type {{ id: string, lines: any[] }[]} */ const groups = [];
    for (const line of this.sheet.lines) {
      if (groups.at(-1)?.id !== line.group) groups.push({ id: line.group, lines: [] });
      groups.at(-1)?.lines.push(line);
    }
    return el("section", { class: "every", "aria-labelledby": "every-head" },
      el("h2", { id: "every-head" }, t("everyLine", lang)),
      ...groups.map((group) => (group.lines.every((line) => line.type === "urgent") ? this.#danger(group.lines) : el("div", { class: "every-group" },
        el("h3", {}, ui(group.id, lang)),
        el("ul", { role: "list" }, ...group.lines.map((line) => el("li", {},
          el("button", { type: "button", class: "line-row", "data-line": line.n, on: { click: () => this.o.onLine(line.n) } },
            el("span", { class: "n" }, String(line.n)), " ", el("span", { class: "text" }, el("span", {}, glue(sayLine(line, lang))))))))))));
  }

  /** Danger stands alone, white on black, as it does on the paper. @param {any[]} lines */
  #danger(lines) {
    const { lang } = this.o;
    return el("section", { class: "danger", "aria-label": t("danger", lang) }, ...lines.map((line) => {
      const call = dialable(this.sheet).find((/** @type {any} */ d) => d.n === line.n);
      return el("div", { class: "danger-line" }, el("span", { class: "n" }, String(line.n)), el("p", {}, glue(sayLine(line, lang))), call ? callButton(call, lang) : null);
    }));
  }

  // ---- who stands behind it ----

  /** @param {{ state: string, site?: string | null, name?: string | null }} sender from checkSender; the site is the one whose list has this key */
  setSender({ state, site }) {
    const { lang, opened } = this.o;
    const who = state === "listed" && site ? `${this.sheet.from} (${site.replace(/^https:\/\//, "")})` : this.sheet.from;
    this.sender.textContent = state === "none" ? ui("notSigned", lang) : state === "listed" ? ui("signedBy", lang, { who }) : state === "unlisted" ? t("signedUnlisted", lang) : ui("signedUnchecked", lang);
    this.sender.dataset.state = state;
    if (opened.seal.keyId) this.sender.append(" ", el("span", { class: "key" }, t("keyIs", lang, { key: opened.seal.keyId })));
  }

  #about() {
    const { lang, opened } = this.o;
    const keep = el("button", { type: "button", class: "button quiet" }, t("keep", lang));
    const kept = el("p", { class: "kept-said", role: "status" });
    const forget = el("button", { type: "button", class: "text-button" }, t("remove", lang));
    const draw = () => { const is = this.o.isKept(); keep.hidden = is; forget.hidden = !is; kept.textContent = is ? t("keptNow", lang) : ""; };
    keep.addEventListener("click", () => { const ok = this.o.onKeep(); draw(); if (ok) forget.focus(); else kept.textContent = t("keepFailed", lang); });
    forget.addEventListener("click", () => { this.o.onForget(); draw(); keep.focus(); });
    draw();
    return el("section", { class: "standing" },
      this.heading,
      el("p", {}, glue(this.head.meta)),
      opened.slip && el("p", {}, t("forPerson", lang, { person: opened.slip.person })),
      el("h2", {}, t("whoSigned", lang)), this.sender,
      el("details", {}, el("summary", {}, t("cannot", lang)), el("ul", {}, ...["cannot1", "cannot2", "cannot3", "cannot4"].map((key) => el("li", {}, t(key, lang))))),
      el("div", { class: "standing-do" }, kept, keep, forget, el("button", { type: "button", class: "text-button", on: { click: this.o.onAnother } }, t("another", lang))));
  }
}
