// Who answers free questions. The four choices, each with one line that says what it means for the person's words.
import { OpenRouterConnect } from "../runtime/openrouter-connect.js";
import { OtariConnect } from "../runtime/otari-connect.js";
import { el, freshId, htmlLang } from "./dom.js";
import { t } from "./words.js";

const KINDS = /** @type {const} */ (["site", "own", "device", "none"]);

/** Where a key belongs. The page fills in the address and a small model, so a person only pastes the key. */
export const PROVIDERS = [
  { id: "otari", name: "Otari", router: OtariConnect.ROUTER, model: OtariConnect.MODEL, starts: ["otk_", "tk_"] },
  { id: "openrouter", name: "OpenRouter", router: OpenRouterConnect.ROUTER, model: OpenRouterConnect.MODEL, starts: ["sk-or-"] },
  { id: "openai", name: "OpenAI", router: "https://api.openai.com/v1", model: "gpt-5.4-mini", starts: ["sk-proj-", "sk-svcacct-"] },
  { id: "google", name: "Google Gemini", router: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-3.8-flash", starts: ["AIza"] },
];

/** Tell the company from the way a key begins. Pure. @param {string} key @returns {string | null} */
export function providerOf(key) {
  const found = PROVIDERS.find((p) => p.starts.some((s) => key.trim().startsWith(s)));
  return found ? found.id : null;
}

/** What each choice is right now: can it be picked, and why not. Pure. @param {any} status of Models.status() */
export function choices(status) {
  return {
    site: { possible: true, note: status.site ? null : "notNow" },
    own: { possible: true, note: null },
    device: { possible: status.device === "available", note: status.device === "available" ? null : "notHere" },
    none: { possible: true, note: null },
  };
}

/**
 * @param {import("../reader/models.js").Models} models
 * @param {{ lang?: string, onChange?: (kind: string) => void, onSaved?: () => void }} [options] onSaved: a key was kept, the panel has done its work
 * @returns {HTMLElement}
 */
export function modelSettings(models, { lang = "en", onChange, onSaved } = {}) {
  const group = freshId("who"), keyId = freshId("key"), providerId = freshId("provider");
  const said = el("p", { class: "settings-said", role: "status" });
  const key = /** @type {HTMLInputElement} */ (el("input", { id: keyId, class: "field", type: "password", autocomplete: "off", spellcheck: "false", "data-agent-check": "key" }));
  const provider = /** @type {HTMLSelectElement} */ (el("select", { id: providerId, class: "field" }, ...PROVIDERS.map((p) => el("option", { value: p.id }, p.name))));
  const forget = el("button", { type: "button", class: "text-button", hidden: true, on: { click: () => { models.forgetKey(); key.value = ""; said.textContent = ""; key.focus(); } } }, t("forgetKey", lang));
  key.addEventListener("input", () => { const id = providerOf(key.value); if (id) provider.value = id; });

  const save = () => {
    if (!key.value.trim()) { said.textContent = t("keyEmpty", lang); key.focus(); return; }
    const { router, model } = PROVIDERS.find((one) => one.id === provider.value) || PROVIDERS[0];
    models.saveKey({ key: key.value, router, model });
    key.value = "";
    said.textContent = t("keySaved", lang);
    onSaved?.();
  };
  const report = (/** @type {string} */ text) => { said.textContent = text; };
  const connect = (/** @type {string} */ label, /** @type {() => Promise<void>} */ go) => el("button", { type: "button", class: "button quiet", on: { click: go } }, label);

  const own = el("form", { class: "own", "aria-label": t("own", lang), on: { submit: (/** @type {Event} */ event) => { event.preventDefault(); save(); } } },
    el("div", {}, el("label", { class: "label", for: keyId }, t("key", lang)), key),
    el("div", {}, el("label", { class: "label", for: providerId }, t("provider", lang)), provider),
    el("div", { class: "own-row" }, el("button", { type: "submit", class: "button", "data-agent-check": "key-save" }, t("save", lang)), forget),
    said,
    el("div", { class: "own-sign" }, el("p", {}, el("b", {}, t("signIn", lang))), el("p", {}, t("signInLeaves", lang)),
      el("div", { class: "own-row" },
        connect("Otari (US)", () => OtariConnect.connect(report, "us")),
        connect("Otari (EU)", () => OtariConnect.connect(report, "eu")),
        connect("OpenRouter", () => OpenRouterConnect.connect(OpenRouterConnect.keyLabel("Works on Paper"), report)))));

  const rows = KINDS.map((kind) => {
    const input = /** @type {HTMLInputElement} */ (el("input", { type: "radio", name: group, value: kind, on: { change: () => pick(kind) } }));
    const note = el("span", { class: "how not", hidden: true });
    return { kind, input, note, row: el("label", { class: "choice" }, input, el("b", {}, t(kind, lang)), el("span", { class: "how" }, t(`${kind}How`, lang)), note) };
  });

  let hasKey = false, byHand = false;
  /** @param {typeof KINDS[number]} kind */
  function pick(kind) {
    said.textContent = "";
    // Without a key there is nothing to switch to yet: the field is next, and saving it switches. The arrow keys only pass by here.
    if (kind === "own" && !hasKey) { if (byHand) key.focus(); else said.textContent = t("keyEmpty", lang); return; }
    models.use(kind);
    onChange?.(kind);
  }

  async function draw() {
    const status = await models.status();
    hasKey = Boolean(status.own);
    const all = choices(status), chosen = status.chosen ?? (hasKey ? "own" : "site");
    for (const { kind, input, note } of rows) {
      input.checked = chosen === kind;
      input.disabled = !all[kind].possible;
      note.hidden = !all[kind].note;
      note.textContent = all[kind].note ? t(/** @type {string} */ (all[kind].note), lang) : "";
    }
    forget.hidden = !hasKey;
  }
  const root = el("div", { class: "settings", lang: htmlLang(lang) }, el("fieldset", {}, el("legend", {}, t("whoAnswers", lang)), ...rows.map((r) => r.row)), own);
  root.addEventListener("pointerdown", () => { byHand = true; });
  root.addEventListener("keydown", () => { byHand = false; });
  // Whoever leaves without a key has changed nothing, and the choice says so.
  root.addEventListener("focusout", (event) => { if (!hasKey && !root.contains(/** @type {Node | null} */ (event.relatedTarget))) draw(); });
  const changed = () => { if (root.isConnected) draw(); else models.removeEventListener("change", changed); }; // it was replaced, by one in another language
  models.addEventListener("change", changed);
  draw();
  return root;
}
