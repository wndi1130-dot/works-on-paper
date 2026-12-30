// A call back asked for from another site, such as a sheet of paper's reader. It opens in
// this window on the ward's own site, where the visitor sees what is asked, gives the
// patient's name and picks a time. The other site's assistant gets the time, not the name.
import { CallFields, make } from "../js/call-form.js";
import { CallRequests, LIMITS, checkAsk, receipt, requestTime, tidy } from "../js/call-requests.js";
import { languageName, words } from "../js/call-words.js";

/** How long the result stays up before the window closes: long enough to read, not to forget. */
const READING_TIME = 6000;

/** @param {string} origin */
function hostOf(origin) {
  try { return new URL(origin).host; } catch { return "another site"; }
}

/**
 * Ask the visitor in this window, and answer the other site once they have decided.
 *
 * @param {{ sheet: string, about: string, language: string }} args
 * @param {{ callerOrigin?: string, slyData?: { patient_name?: unknown } }} context
 */
export function askInWindow(args, context) {
  const ask = checkAsk(args);
  // The ward's own reason, with no form that could not work.
  if (!ask.ok) return { ok: false, reason: ask.reason };
  const sent = context?.slyData?.patient_name;
  const name = typeof sent === "string" ? tidy(sent).slice(0, LIMITS.name) : "";
  return new Promise((resolve) => show({ ask, name, site: hostOf(context?.callerOrigin), resolve }));
}

function show({ ask, name, site, resolve }) {
  const say = (key, values) => words(key, ask.language, values);
  const requests = CallRequests.forThisBrowser();
  document.documentElement.lang = ask.language === "zh" ? "zh-Hant" : ask.language;
  document.title = `${say("title")} · Marrow Point General`;
  addStyles();

  const bar = make("header", "", "masthead");
  const brand = make("p", "", "brand");
  brand.lang = "en";
  brand.append(make("strong", "Marrow Point General"), make("span", "Ward 5 West"));
  bar.append(brand);

  const main = make("main", "", "window");
  const heading = make("h1", say("title"));
  heading.id = "window-title";
  heading.tabIndex = -1;
  const facts = make("dl", "", "facts");
  for (const [label, value] of [[say("sheet"), ask.sheet], [say("language"), languageName(ask.language)]]) facts.append(make("dt", label), make("dd", value));

  const form = make("form");
  form.noValidate = true;
  form.setAttribute("aria-labelledby", heading.id);
  const fields = new CallFields(ask, { language: ask.language, name, prefix: "window" });
  const yes = make("button", say("confirm"));
  yes.type = "submit";
  const no = make("button", say("decline"), "plain");
  no.type = "button";
  const buttons = make("div", "", "buttons");
  buttons.append(yes, no);
  const earlier = requests.forSheet(ask.sheet);
  form.append(facts);
  if (earlier) form.append(make("p", say("replaces", { when: requestTime(earlier, ask.language) }), "notice"));
  form.append(fields.element, make("p", say("promise"), "small"), buttons);

  const parts = [make("p", say("demo"), "notice"), heading, make("p", say("from", { site })), form, make("p", say("urgent"), "urgent")];
  if (say("ours")) parts.push(make("p", say("ours"), "small"));
  main.append(...parts);
  document.body.className = "in-window";
  document.body.replaceChildren(bar, main);

  let done = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (done) return;
    const result = requests.add(ask, fields.read());
    fields.show(result.ok ? null : result);
    if (!result.ok) return;
    done = true;
    finish(main, say, result.request, ask.language, () => resolve(receipt(result.request)));
  });
  no.addEventListener("click", () => {
    if (done) return;
    done = true;
    main.replaceChildren(make("h1", say("noTitle")));
    resolve({ ok: false, reason: "The visitor chose not to ask for a call. Nothing was asked." });
  });
  // The one empty field comes first; with the name already there, start at the top.
  if (name) heading.focus(); else fields.fields.name.control.focus();
}

/**
 * Show the time, then hand the result back. The runtime closes this window as soon as it has
 * the result, so the result waits for the reader. Closing the window early sends it at once:
 * the request is already kept, and the other site must not hear "unknown".
 */
function finish(main, say, request, language, answer) {
  const heading = make("h1", say("doneTitle"));
  heading.tabIndex = -1;
  const close = make("button", say("close"));
  close.type = "button";
  main.replaceChildren(heading, make("p", say("doneText", { when: requestTime(request, language), reference: request.reference }), "lead"), make("p", say("promise")), make("p", say("demo"), "notice"), close, make("p", say("closes"), "small"));
  heading.focus();
  close.addEventListener("click", answer);
  // "pagehide" is too late: the message to the other site no longer leaves.
  window.addEventListener("beforeunload", answer);
  setTimeout(answer, READING_TIME);
}

function addStyles() {
  // The bridge page has no stylesheet of its own, and the build writes it, so add it here.
  for (const [rel, path] of [["stylesheet", "../ward.css"], ["icon", "../favicon.svg"]]) {
    const link = document.createElement("link");
    link.rel = rel;
    link.href = new URL(path, import.meta.url).href;
    document.head.append(link);
  }
  const view = document.createElement("meta");
  view.name = "viewport";
  view.content = "width=device-width, initial-scale=1";
  document.head.append(view);
}
