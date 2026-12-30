// The working table: one draft, and the sheet that was pressed from it, if any.
// The page and the two actions of the network share this one object, so an agent can do nothing here that the page's own buttons cannot.
import { makeKey, sealer } from "../ink/seal.js";
import { newDraft, propose, ready } from "./draft.js";
import { NOTES } from "./notes.js";
import { PressError, pressDraft } from "./readback.js";

export class Table extends EventTarget {
  /** @type {import("./draft.js").Draft} */
  draft = newDraft(NOTES[0].head);
  /** @type {Awaited<ReturnType<typeof pressDraft>> | null} */
  pressed = null;
  pressing = false;
  /** Made on the first press, kept in memory only, gone with the page. @type {Promise<import("../ink/ink.js").Sealer> | null} */
  #seal = null;

  /** @param {string} type @param {any} [detail] */
  #tell(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  /** A person changed something. A pressed sheet that no longer says what the draft says comes off the table. While one is being pressed nothing changes: it would say something else than the page. @param {import("./draft.js").Draft} draft */
  change(draft) {
    if (draft === this.draft || this.pressing) return;
    const off = this.pressed;
    this.draft = draft;
    this.pressed = null;
    this.#tell("change", { off: Boolean(off) });
  }

  /** The action put_lines: writes to the draft and to nothing else. @param {{ lines: import("./notes.js").Proposal[] }} args */
  putLines({ lines }) {
    if (this.pressing || this.pressed) return { ok: false, reason: "The sheet on the table is pressed. Only a person can take it up again." };
    if (!this.draft.note.trim()) return { ok: false, reason: "There is no note on the table." };
    const { draft, result } = propose(this.draft, lines);
    if (result.ok) {
      this.draft = draft;
      this.#tell("change", { put: result });
    }
    return result;
  }

  /** Why the sheet cannot be pressed right now, or null. */
  refusal() {
    if (this.pressing) return "The sheet is being pressed.";
    if (this.pressed) return "This sheet is pressed already.";
    const state = ready(this.draft);
    return state.ok ? null : state.say;
  }

  /**
   * The action press_sheet, and the page's own button. The question to the person comes before this, never after.
   * @param {number} agreed the version of the draft the person said yes to
   */
  async press(agreed) {
    const no = this.refusal();
    if (no) return { ok: false, reason: no };
    if (agreed !== this.draft.version) return { ok: false, reason: "The draft changed while the question was open. Look at it again." };
    this.pressing = true;
    this.#tell("pressing");
    try {
      this.#seal ??= makeKey().then(({ seed }) => sealer(seed));
      this.pressed = await pressDraft(this.draft, await this.#seal);
      return { ok: true, digest: this.pressed.digest, bytes: this.pressed.sizes.ink, key: this.pressed.keyId };
    } catch (error) {
      const known = error instanceof PressError || /** @type {any} */ (error)?.name === "InkError" || /** @type {any} */ (error)?.name === "LineError";
      if (!known) console.error(error);
      return { ok: false, reason: known ? /** @type {Error} */ (error).message : "The press stopped. Nothing was pressed." };
    } finally {
      this.pressing = false;
      this.#tell("pressed");
    }
  }
}

/** Set by the press page. On any other page the actions say where they work. @type {{ table: Table | null, agreed: number }} */
export const desk = { table: null, agreed: 0 };
