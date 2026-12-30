/** @typedef {"not-ink" | "version" | "too-big" | "damaged" | "broken-seal" | "not-json" | "bad-name"} InkCode */

/** Everything that can go wrong with ink. `code` is for programs, the message is for people. */
export class InkError extends Error {
  /** @param {InkCode} code @param {string} message */
  constructor(code, message) {
    super(message);
    this.name = "InkError";
    this.code = code;
  }
}
