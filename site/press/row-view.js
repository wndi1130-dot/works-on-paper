// The lines on the table. Every one has a box that only a person ticks, the words it came from, and what code noticed about it.
import { el, freshId, svg } from "../ui/dom.js";
import { against, chosen } from "./against.js";
import { canMove, look } from "./draft.js";

/** @typedef {import("./draft.js").Row} Row */

/** What a person should look at twice: what speaks against this line, or what the clerk had to choose. The last sentence of a reason is for the clerk. Pure. @param {any} line @param {Row} row @param {import("./draft.js").Draft} draft */
export function doubtWords(line, row, draft) {
  if (!row.from) return null;
  const { why } = against(line, row.from, draft);
  return why ? `Check this line. ${why.replace(/ Leave this line out\..*$/, "")}` : chosen(line, row.from, draft);
}

export class RowsView {
  /**
   * @param {HTMLElement} list
   * @param {{ tick(key: number, on: boolean): void, move(key: number, by: -1 | 1): void, remove(key: number): void, edit(key: number, text: string): void, now(key: number | null): void }} on
   */
  constructor(list, on) {
    this.list = list;
    this.on = on;
    /** @type {number | null} */
    this.current = null;
    /** @type {number | null} */
    this.mending = null;
    list.addEventListener("focusin", (event) => this.#touch(event));
    list.addEventListener("click", (event) => this.#touch(event));
  }

  /** @param {Event} event */
  #touch(event) {
    const row = /** @type {HTMLElement} */ (event.target).closest(".row");
    if (row) this.show(Number(/** @type {HTMLElement} */ (row).dataset.key));
  }

  /** Take a line in hand: its words are marked in the note and its buttons appear. @param {number | null} key */
  show(key) {
    if (this.current === key) return;
    this.current = key;
    for (const row of /** @type {NodeListOf<HTMLElement>} */ (this.list.querySelectorAll(".row"))) row.toggleAttribute("data-now", Number(row.dataset.key) === key);
    this.on.now(key);
  }

  /** The focus goes to a part of a line, and the whole line comes into sight with it. @param {number} key @param {string} [part] a selector inside the row */
  focus(key, part = "input, textarea") {
    const row = this.list.querySelector(`[data-key="${key}"]`);
    const target = /** @type {HTMLElement | null} */ (row?.querySelector(part) ?? null);
    target?.focus({ preventScroll: true });
    if (target) row?.scrollIntoView({ block: "nearest" });
  }

  /** @param {number} key */
  mend(key) {
    this.mending = key;
    this.typed = null;
    this.show(key);
  }

  /** @param {import("./draft.js").Draft} draft @param {Map<number, number>} numbers @param {boolean} still nothing may change right now */
  draw(draft, numbers, still = false) {
    const active = /** @type {HTMLElement | null} */ (document.activeElement);
    const held = this.list.contains(active) ? { key: Number(/** @type {HTMLElement} */ (active?.closest(".row"))?.dataset.key), part: active?.dataset.part } : null;
    const caret = active instanceof HTMLTextAreaElement ? [active.selectionStart, active.selectionEnd] : null;
    if (!draft.rows.some((r) => r.key === this.current)) this.current = null;
    if (!draft.rows.some((r) => r.key === this.mending)) this.mending = null;
    let group = "";
    this.list.replaceChildren(...draft.rows.map((row) => {
      const seen = look(row.text);
      const first = Boolean(group) && seen.line && seen.line.group !== group;
      group = seen.line?.group ?? group;
      return this.#row(draft, row, seen, numbers.get(row.key), Boolean(first), still);
    }));
    if (held?.key) this.focus(held.key, held.part ? `[data-part="${held.part}"]:not([disabled])` : undefined);
    if (held && caret && document.activeElement instanceof HTMLTextAreaElement) document.activeElement.setSelectionRange(caret[0], caret[1]);
  }

  /** @param {import("./draft.js").Draft} draft @param {Row} row @param {ReturnType<typeof look>} seen @param {number | undefined} n @param {boolean} first @param {boolean} still */
  #row(draft, row, seen, n, first, still) {
    const { line } = seen;
    const id = freshId("tick");
    const body = el("div", { class: "body" });
    const li = el("li", { class: "row", "data-key": row.key, "data-state": line ? (row.ticked ? "ticked" : "open") : "broken", "data-now": row.key === this.current, "data-first": first });
    const box = /** @type {HTMLInputElement} */ (el("input", { type: "checkbox", id, "data-part": "tick", disabled: !line || still, "aria-label": `Tick ${n ? `line ${n}` : "this line"}: ${row.text}` }));
    box.checked = row.ticked;
    box.addEventListener("change", () => this.on.tick(row.key, box.checked));
    li.append(
      el("label", { class: "tick", for: id }, box, svg("svg", { viewBox: "0 0 36 36", "aria-hidden": "true" }, svg("path", { d: "M8 19.5l6.2 7.2C17.5 19 22.5 11.5 29.5 6" }))),
      el("span", { class: "n" }, n ? String(n) : ""), body);
    if (this.mending === row.key && !still) body.append(this.#mend(row));
    else {
      body.append(el("p", { class: "text" }, row.text));
      if (row.from) body.append(el("p", { class: "from" }, el("span", { class: "sr" }, "From the note: "), `\u201C${row.from}\u201D`));
      else body.append(el("p", { class: "from" }, row.by === "clerk" ? "The clerk gave no words of the note for this." : "Written by hand."));
      const say = line ? doubtWords(line, row, draft) : null;
      if (say) body.append(el("p", { class: "doubt" }, say));
      if (line?.type === "note") body.append(el("p", { class: "doubt" }, "Printed as it is. It is not said in other languages."));
      if (seen.near) body.append(this.#broken(row, seen.near));
      if (!still) body.append(this.#buttons(draft, row));
    }
    return li;
  }

  /** @param {Row} row @param {{ example: string, why: string, fix?: string }} near */
  #broken(row, near) {
    const box = el("div", { class: "doubt" }, el("p", {}, el("b", {}, "This does not fit a sentence of the book. "), near.fix ? "" : near.why));
    if (near.fix) box.append(el("button", { type: "button", class: "text-button", "data-part": "fix", on: { click: () => this.on.edit(row.key, /** @type {string} */ (near.fix)) } }, `Write it like this: ${near.fix}`));
    else if (near.example) box.append(el("p", {}, `Closest sentence: ${near.example}`));
    return box;
  }

  /** @param {import("./draft.js").Draft} draft @param {Row} row */
  #buttons(draft, row) {
    const button = (/** @type {string} */ part, /** @type {string} */ name, /** @type {() => void} */ click, off = false) => el("button", { type: "button", class: "text-button", "data-part": part, disabled: off, on: { click } }, name);
    return el("div", { class: "do" },
      button("edit", "Edit", () => { this.mend(row.key); this.on.now(row.key); this.draw(draft, this.numbers ?? new Map()); this.focus(row.key, "textarea"); }),
      button("up", "Move up", () => this.on.move(row.key, -1), !canMove(draft, row.key, -1)),
      button("down", "Move down", () => this.on.move(row.key, 1), !canMove(draft, row.key, 1)),
      button("remove", "Remove", () => this.on.remove(row.key)));
  }

  /** What a person has typed into the line that is being mended. A redraw for some other reason does not take it away. @type {string | null} */
  typed = null;

  /** Which printed number each row has, kept for a redraw that changes no line. @type {Map<number, number> | null} */
  numbers = null;

  /** @param {Row} row */
  #mend(row) {
    const id = freshId("line");
    const says = el("p", { class: "says", id: `${id}-says`, role: "status" });
    const field = /** @type {HTMLTextAreaElement} */ (el("textarea", { class: "field", id, "data-part": "text", rows: 2, maxlength: 300, spellcheck: "false", "aria-describedby": `${id}-says` }));
    field.value = this.typed ?? row.text;
    const fix = el("button", { type: "button", class: "text-button", hidden: true });
    const check = () => {
      this.typed = field.value;
      const { line, near } = look(field.value.replace(/\s+/g, " ").trim());
      says.toggleAttribute("data-good", Boolean(line));
      says.textContent = line ? "This fits the book." : near?.fix ? "Almost." : `${near?.why ?? ""}${near?.example ? ` Closest sentence: ${near.example}` : ""}`;
      fix.hidden = !near?.fix;
      if (near?.fix) { fix.textContent = `Write it like this: ${near.fix}`; fix.onclick = () => { field.value = /** @type {string} */ (near.fix); field.focus(); check(); }; }
    };
    const leave = () => { this.mending = this.typed = null; };
    const keep = () => { leave(); this.on.edit(row.key, field.value); this.focus(row.key, '[data-part="tick"]:not([disabled]), [data-part="edit"]'); };
    const cancel = () => { leave(); this.on.edit(row.key, row.text); this.focus(row.key, '[data-part="tick"]:not([disabled]), [data-part="edit"]'); };
    field.addEventListener("input", check);
    field.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); keep(); }
      if (event.key === "Escape") { event.preventDefault(); cancel(); }
    });
    check();
    return el("div", { class: "mend" }, el("label", { class: "sr", for: id }, "The line"), field, says, fix,
      el("div", { class: "buttons" }, el("button", { type: "button", class: "button", on: { click: keep } }, "Keep this line"), el("button", { type: "button", class: "text-button", on: { click: cancel } }, "Cancel")));
  }
}
