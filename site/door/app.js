// Starts the first page: the door at once, the lower door when it comes near, the model settings when somebody wants them.
import { firstLanguage } from "../r/state.js";
import { LANGS } from "../sheet/words.js";
import { el } from "../ui/dom.js";
import { t } from "../ui/words.js";
import { Door } from "./door.js";

const known = LANGS.map((l) => l.id);
const me = firstLanguage(navigator.languages || [navigator.language], known);
// The phone never starts in English: that it speaks the family's language is the point of it.
const door = new Door({ lang: me === "en" ? "ko" : me, me });

const shown = door.show().catch((error) => { console.error(error); door.say(t("brokenHow", "en")); });

// ---- model settings ----
// The panel is made right after the first picture, so that it opens at once and the page check finds its key field.

const dialog = /** @type {HTMLDialogElement} */ (document.getElementById("settings"));
const opener = /** @type {HTMLElement} */ (document.getElementById("open-settings"));
/** @type {Promise<void> | null} */ let panel = null;
const makePanel = () => (panel ??= (async () => {
  const [{ modelSettings }, models] = await Promise.all([import("../ui/settings.js"), door.modelsReady()]);
  dialog.replaceChildren(
    el("h2", { id: "settings-title", tabindex: "-1" }, t("settings", me)),
    modelSettings(models, { lang: me, onSaved: () => dialog.close() }),
    el("button", { type: "button", class: "button quiet", on: { click: () => dialog.close() } }, t("done", me)));
})().catch((error) => { panel = null; throw error; }));

makePanel().catch(() => {}); // pressing the button tries again and says so
opener.addEventListener("click", async () => {
  try { await makePanel(); } catch { door.say(t("brokenHow", "en")); return; }
  if (!dialog.open) dialog.showModal();
  /** @type {HTMLElement} */ (dialog.querySelector("h2")).focus();
});
// A press beside the panel closes it. A selection that began inside and ends outside does not.
let beside = false;
const isBeside = (/** @type {MouseEvent} */ event) => { const { left, right, top, bottom } = dialog.getBoundingClientRect(); return event.target === dialog && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom); };
dialog.addEventListener("pointerdown", (event) => { beside = isBeside(event); });
dialog.addEventListener("click", (event) => { if (beside && isBeside(event)) dialog.close(); });

// ---- the lower door ----
// It begins right under the fold, so it is always near. It is made after the first reading, or as soon as somebody scrolls.

const lower = /** @type {HTMLElement} */ (document.getElementById("lower"));
const near = new IntersectionObserver(async (seen) => {
  if (!seen.some((s) => s.isIntersecting)) return;
  near.disconnect();
  await Promise.race([shown, new Promise((go) => addEventListener("scroll", go, { once: true, passive: true }))]);
  const { startLower } = await import("./lower.js");
  startLower(lower, door);
}, { rootMargin: "600px" });
near.observe(lower);
