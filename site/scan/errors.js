/** Something the person can be told in one plain sentence. `code` is for the program. */
export class ScanError extends Error {
  /** @param {string} code @param {string} message */
  constructor(code, message) {
    super(message);
    this.name = "ScanError";
    this.code = code;
  }
}
