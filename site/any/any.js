// The page that puts any published agent on a magnet card, and says plainly what the card can and cannot do.
import { HOME, READER } from "../config.js";
import { day } from "../press/draft.js";
import { pictureOf, save } from "../press/picture.js";
import { el, freshId, svg } from "../ui/dom.js";
import { fits } from "./asks.js";
import { makeCard, TooLarge } from "./card.js";
import { ReadError, readAddress, readNetwork, readPasted, troubles } from "./read.js";
import { dot, nearest } from "./report.js";

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const number = (/** @type {number} */ n) => n.toLocaleString("en-US");
const tell = (/** @type {string} */ text) => { $("live").textContent = text; };

const EXAMPLES = [
  { id: "pizza", name: "little_oven_pizza", copies: true },
  { id: "sheet", name: "take_home_sheet", copies: false },
  { id: "storm", name: "storm_sheet", copies: false },
];

const load = async (/** @type {string} */ path) => {
  const answer = await fetch(new URL(path, import.meta.url));
  if (!answer.ok) throw new Error(`${path} is missing.`);
  return answer.text();
};
/** The scan test, or null when it has not been run. */
const scans = load("../spec/data/scan.json").then(JSON.parse).catch(() => null);

/** Only the last thing asked for may end up on the page. */
let turn = 0;

// ---- making a card ----

/** @param {() => Promise<{ found: import("./read.js").Found, copies?: any }>} from @param {string} [example] */
async function make(from, example = "") {
  const mine = (turn += 1);
  $("go").disabled = true;
  $("card").setAttribute("aria-busy", "true");
  $("trouble").replaceChildren();
  for (const button of $("examples").children) button.setAttribute("aria-pressed", String(button.dataset.example === example));
  try {
    const { found, copies = null } = await from();
    const wrong = troubles(found);
    if (wrong.length) throw new ReadError("invalid", `The runtime could not run ${found.name}, so it cannot go on paper. ${wrong.slice(0, 3).join(" ")}`);
    const made = await makeCard(found, copies);
    const scan = await scans;
    if (mine !== turn) return;
    $("card").replaceChildren(made.draw(made.ticks));
    drawReport(made, scan);
    $("paste").open = false;
    tell(`The card for ${made.title} is ready. ${number(made.sizes.ink)} bytes.`);
    return true;
  } catch (error) {
    if (mine === turn) fail(/** @type {Error} */ (error));
  } finally {
    if (mine === turn) { $("go").disabled = false; $("card").removeAttribute("aria-busy"); }
  }
}

/** @param {Error & { code?: string }} error */
function fail(error) {
  const known = error instanceof ReadError || error instanceof TooLarge || Boolean(error.code);
  if (!known) console.error(error);
  $("report").hidden = true;
  if (error instanceof TooLarge) {
    $("card").replaceChildren(empty("It does not fit on a card."));
    $("trouble").replaceChildren(
      el("p", { class: "what" }, "Too large for one square."),
      el("p", {}, `${error.message.replace(/\d{4,}/g, (n) => number(Number(n)))} The largest square there is holds about ${number(error.most)} bytes. Cutting the network down would make it another agent, so this page does not.`));
    return;
  }
  $("card").replaceChildren(empty("No card yet."));
  const parts = [el("p", { class: "what" }, known ? error.message : navigator.onLine === false ? "There is no network, so the card was not made. Connect and try again." : "Something went wrong, and the card was not made.")];
  if (error instanceof ReadError) {
    const { names, base, see, code } = error;
    if (names.length) parts.push(el("ul", { class: "names", role: "list" }, ...names.slice(0, 40).map((name) => el("li", {}, el("button", { type: "button", class: "text-button", on: { click: () => fromAddress(`${base}/${encodeURIComponent(name)}`, { base, name }) } }, name)))));
    else if (see) {
      parts.push(el("p", {}, "You can still put it on paper. Open ", el("a", { href: see, target: "_blank", rel: "noopener noreferrer" }, code === "no-manifest" ? "the site's manifest" : fileName(see, base)), " yourself, find the network file, and paste its text below."));
      $("paste").open = true;
    }
  }
  $("trouble").replaceChildren(...parts);
}

/** What a file is called, with its site when that is another one than the person typed. @param {string} see @param {string} base */
const fileName = (see, base) => { const { host, pathname } = new URL(see), name = pathname.split("/").pop(); return !name || host !== new URL(base).host ? host + pathname : name; };
const empty = (/** @type {string} */ say) => el("p", { class: "no-card" }, say);

/** @param {string} address @param {{ base: string, name: string }} [where] the same, when it is known and need not be read from the address */
function fromAddress(address, where) {
  $("address").value = address;
  const hash = `#network=${encodeURIComponent(address)}`;
  if (location.hash !== hash) history.replaceState(null, "", hash);
  return make(async () => ({ found: await (where ? readNetwork(where) : readAddress(address)) }));
}

/** @param {typeof EXAMPLES[number]} example */
function fromExample({ id, name, copies }) {
  $("address").value = "";
  if (location.hash) history.replaceState(null, "", location.pathname);
  return make(async () => {
    const [text, dated] = await Promise.all([load(`examples/${name}.network.json`), copies ? load(`examples/${name}.copies.json`).then(JSON.parse) : null]);
    return { found: { name, text, site: "" }, copies: dated };
  }, id);
}

// ---- the report ----

const LEFT = /** @type {Record<string, string>} */ ({ site: "another site", service: "an outside service", code: "code of its own", link: "a link that is not set" });
/** "get_restaurant_state" as words. */
const words = (/** @type {string} */ name) => name.replace(/[_-]+/g, " ").trim();
const list = (/** @type {string[]} */ items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/** Which questions the card prints. Those that need another site start unticked, and why is said next to them. @param {Made} made */
function questions({ asks, ticks, draw }) {
  if (!asks.length) return "";
  const full = el("p", { class: "small", role: "status" });
  const boxes = asks.map(() => /** @type {HTMLInputElement} */ (el("input", { type: "checkbox", id: freshId("ask") })));
  const room = () => {
    const on = asks.filter((_, i) => ticks[i]).map(({ text }) => text);
    boxes.forEach((box, i) => { box.checked = ticks[i]; box.disabled = !ticks[i] && !fits([...on, asks[i].text]); });
    full.textContent = boxes.some((box) => box.disabled) ? "The card has no room for more. Untick one to swap it." : "";
  };
  boxes.forEach((box, i) => box.addEventListener("change", () => {
    ticks[i] = box.checked;
    $("card").replaceChildren(draw(ticks));
    room();
  }));
  room();
  return el("fieldset", { class: "questions" }, el("legend", {}, "Questions on the card"),
    el("ul", { role: "list" }, ...asks.map(({ text, needs }, i) => el("li", {},
      el("label", { class: "tick", for: boxes[i].id }, boxes[i], svg("svg", { viewBox: "0 0 36 36", "aria-hidden": "true" }, svg("path", { d: "M8 19.5l6.2 7.2C17.5 19 22.5 11.5 29.5 6" }))),
      el("label", { class: "text", for: boxes[i].id }, text, needs && el("span", { class: "small" }, ` This one seems to need ${needs}.`))))),
    full);
}

/** What the reader brings along itself. It would be easy to leave this out, and a small number would then look like more than it is. @param {number} share @param {boolean} copies */
function inReader(share, copies) {
  if (share > 0.99) return `This is one of the challenge's examples, and every reader already has those built in. The square adds ${copies ? "the dated copy" : "little more than its name"}. `;
  return `${Math.round(share * 100)}% of the text is standing words that every reader already carries. `;
}

/** @typedef {Awaited<ReturnType<typeof makeCard>>} Made */

/** @param {Made} made @param {any} scan */
function drawReport(made, scan) {
  const { report, title, text, digest, sizes, dots, known } = made;
  const near = nearest(scan, dots);
  const width = `One dot is ${(dot(dots) * 25.4).toFixed(2)} mm wide.`;
  const left = report.left.map(({ what, kind }) => `${what} (${LEFT[kind] ?? kind})`);
  /** @type {[string, (Node | string)[]][]} */
  const rows = [
    ["In the square", [el("b", {}, `${number(sizes.ink)} bytes`), `, from ${number(sizes.rows)} bytes of text. It was read back from its own dots.`]],
    ...(known >= 0.01 ? [/** @type {[string, (Node | string)[]]} */ (["Not in the square", [inReader(known, report.copies.length > 0), el("a", { href: "../spec/#square" }, "Why")]])] : []),
    ["Hold a phone", near ? [el("b", {}, `within ${near < 10 ? Math.floor(near * 2) / 2 : Math.floor(near)} inches`), `. ${width} `, el("a", { href: "../spec/#reading" }, "Worked out from our scan test")] : [`${width} How close that is has not been measured.`]],
    [report.agents.length === 1 ? "Agent on the card" : `${report.agents.length} agents on the card`, [el("span", { class: "names" }, list(report.agents))]],
    ["Travels as a dated copy", report.copies.length ? [list(report.copies.map((c) => `${words(c.action)}, as it was on ${day(c.as_of)}`))] : ["None. The card only knows what is in its instructions."]],
  ];
  if (report.inReader.length) rows.push(["Runs as code in the reader", [list(report.inReader.map(words))]]);
  if (report.asks.length) rows.push(["Asks, once you agree", [list(report.asks)]]);
  rows.push(["Still needs its home site", report.home.length || left.length ? [list([...report.home.map(words), ...left])] : ["Nothing."]]);

  const picture = el("button", { type: "button", class: "button quiet" }, "Save as picture");
  picture.addEventListener("click", async () => {
    picture.setAttribute("disabled", "");
    try {
      save((await pictureOf(/** @type {HTMLElement} */ ($("card").querySelector(".paper")))).blob, `card-${digest.slice(0, 4)}.png`);
      tell("The picture is saved.");
    } catch (error) {
      console.error(error);
      picture.replaceWith(el("p", { class: "small", role: "alert" }, "This browser could not make the picture. Print to a PDF instead."));
    } finally { picture.removeAttribute("disabled"); }
  });
  $("report").replaceChildren(
    el("h2", { id: "report-title" }, title),
    questions(made),
    el("dl", {}, ...rows.map(([name, value]) => el("div", {}, el("dt", {}, name), el("dd", {}, ...value)))),
    el("p", { class: "small" }, "Not signed. Only the site itself could sign for its agents."),
    el("div", { class: "go" },
      el("button", { type: "button", class: "button", on: { click: () => print() } }, "Print the card"), picture,
      el("a", { class: "button quiet", href: `..${READER}#${text}` }, "Open in the reader")));
  $("report").hidden = false;
}

// ---- wiring ----

for (const example of EXAMPLES) $("examples").querySelector(`[data-example="${example.id}"]`).addEventListener("click", () => fromExample(example));
$("form").addEventListener("submit", async (/** @type {Event} */ event) => {
  event.preventDefault();
  if (!$("address").value.trim()) { $("trouble").replaceChildren(el("p", { class: "what" }, "Type an address first, or pick one of ours.")); $("address").focus(); return; }
  if (await fromAddress($("address").value)) $("report").focus();
});
$("paste-form").addEventListener("submit", async (/** @type {Event} */ event) => {
  event.preventDefault();
  $("address").value = "";
  if (await make(async () => ({ found: readPasted($("json").value, $("name").value) }))) $("report").focus();
});

const lines = `<script src="${HOME}/any/print-agent.js" async></script>\n<print-agent network="https://their.site/their_network"></print-agent>`;
$("snippet").textContent = lines;
$("sample").setAttribute("network", `${HOME}/take_home_sheet`);
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lines);
    $("copy").textContent = "Copied";
    tell("Copied.");
  } catch { getSelection()?.selectAllChildren($("snippet")); tell("The lines are selected. Copy them."); }
});

/** @returns {string} */
const asked = () => new URLSearchParams(location.hash.slice(1)).get("network") ?? "";
addEventListener("hashchange", () => { if (asked()) fromAddress(asked()); });
await (asked() ? fromAddress(asked()) : fromExample(EXAMPLES[0]));
document.documentElement.dataset.ready = "";
