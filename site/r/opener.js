// The worker that opens squares. Reading the primer and the ink is most of the work of the first second,
// and a phone has a second core for it while the page is still being set.
import { warm } from "../ink/ink.js";
import { open } from "../reader/open.js";
// What those two need, named here so that all of it is asked for at once; tests/screens/reader/logic.test.mjs knows when one is missing.
import "../ink/code.js";
import "../ink/vendor/qrcode.js";
import "../ink/coder.js";
import "../ink/guesser.js";
import "../ink/errors.js";
import "../ink/primer.js";
import "../ink/seal.js";
import "../ink/vendor/ed25519.js";
import "../ink/text.js";
import "../sheet/sheet.js";
import "../sheet/lines.js";
import "../sheet/board-phrases.js";
import "../sheet/book.js";
import "../sheet/units.js";

warm().catch(() => {}); // opening a sheet says what is wrong, in words

addEventListener("message", async (/** @type {MessageEvent<{ id: number, input: string | string[] }>} */ { data: { id, input } }) => {
  try {
    const opened = await open(input);
    postMessage({ id, opened });
  } catch (error) {
    const { name, code, message } = /** @type {any} */ (error);
    postMessage({ id, error: { name, code, message } });
  }
});
