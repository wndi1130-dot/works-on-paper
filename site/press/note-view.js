// The note: a plain text field, and behind it the same text with pen lines under the words that are on the paper.
import { el } from "../ui/dom.js";
import { findWords } from "./words.js";

/**
 * Cut a text into pieces so that every used and every current word can be marked. Pure.
 * @param {string} text @param {string[]} used the words lines stand on @param {string} now the words of the line in hand
 * @returns {{ text: string, mark: "used" | "now" | null }[]}
 */
export function pieces(text, used, now) {
  const level = new Uint8Array(text.length);
  const paint = (/** @type {string} */ words, /** @type {number} */ value) => {
    for (const { from, to } of findWords(text, words) ?? []) level.fill(value, from, to);
  };
  for (const words of used) if (words) paint(words, 1);
  if (now) paint(now, 2);
  /** @type {{ text: string, mark: "used" | "now" | null }[]} */
  const out = [];
  for (let i = 0; i < text.length; ) {
    let end = i;
    while (end < text.length && level[end] === level[i]) end += 1;
    out.push({ text: text.slice(i, end), mark: level[i] === 2 ? "now" : level[i] === 1 ? "used" : null });
    i = end;
  }
  return out;
}

export class NoteView {
  /** @param {HTMLTextAreaElement} field @param {HTMLElement} marks @param {(text: string) => void} onChange */
  constructor(field, marks, onChange) {
    this.field = field;
    this.marks = marks;
    field.addEventListener("input", () => { this.#grow(); onChange(field.value); });
    addEventListener("resize", () => this.#grow());
    document.fonts?.ready.then(() => this.#grow());
  }

  /** @param {string} text */
  set text(text) {
    if (this.field.value !== text) this.field.value = text;
    this.#grow();
  }

  /** What the person has selected in the note right now, for a line of their own. */
  get selection() {
    return this.field.value.slice(this.field.selectionStart, this.field.selectionEnd).trim();
  }

  /** @param {string[]} used @param {string} now */
  mark(used, now) {
    const parts = pieces(this.field.value, used, now).map(({ text, mark }) => (mark ? el("mark", { class: mark }, text) : text));
    this.marks.replaceChildren(...parts, "\n");
  }

  #grow() {
    this.field.style.height = "auto";
    this.field.style.height = `${this.field.scrollHeight}px`;
  }
}
