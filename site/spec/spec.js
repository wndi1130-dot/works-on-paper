// The manual. The words are in the page. Every number and drawing is made here from the repository's own files and modules.
import { HOME } from "../config.js";
import { press, unpack } from "../ink/ink.js";
import { makeKey, sealer } from "../ink/seal.js";
import { checkLimit } from "../sheet/check.js";
import { near, parseLine, PATTERNS, say } from "../sheet/lines.js";
import { readSheet } from "../sheet/sheet.js";
import { el } from "../ui/dom.js";
import { bars, frame, networks, notYet, number, parts, questions, readings, square } from "./figures.js";

const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const SAMPLE = "take_home_sheet";
const LINE = 9;
const GROUP_NAMES = /** @type {Record<string, string>} */ ({ medicines: "Medicines", "every-day": "Every day", "call-if": "Call if", "food-medicine": "Food and medicine", emergency: "Emergency", next: "Next", "where-to-go": "Where to go", questions: "Questions", "stay-safe": "Stay safe", "who-to-call": "Who to call", notes: "In your own words" });

/** A file of ours, or null when it is not there. @param {string} path */
async function file(path) {
  try {
    const answer = await fetch(new URL(path, import.meta.url));
    return answer.ok ? await answer.text() : null;
  } catch { return null; }
}
const data = async (/** @type {string} */ path) => { const text = await file(path); try { return text === null ? null : JSON.parse(text); } catch { return null; } };
const fill = (/** @type {string} */ name, /** @type {string} */ text) => { for (const node of document.querySelectorAll(`[data-fill="${name}"]`)) node.textContent = text; };

// ---- 1. One sentence, three readers ----

/** @param {any} network */
function sentence(network) {
  const sheet = readSheet(network);
  const line = sheet?.lines.find((l) => l.n === LINE);
  if (!sheet || !line) throw new Error(`The sample has no line ${LINE}.`);
  fill("line-n", String(LINE));
  $("line").replaceChildren(el("span", { class: "n" }, String(LINE)), " ", el("span", { class: "words" }, el("span", {}, line.text)));

  const korean = say(line, "ko");
  $("said").replaceChildren(el("span", { lang: "ko" }, korean?.text ?? ""), el("br"), line.text);

  const { n, type, group, text, ...rest } = line;
  const flat = (/** @type {any} */ v) => (v && typeof v === "object" ? Object.values(v).join(" ") : String(v));
  $("parsed").replaceChildren(...Object.entries(rest).filter(([, v]) => v !== null && v !== undefined).flatMap(([key, value]) => [el("dt", {}, key), el("dd", {}, flat(value))]));

  const inFile = String(network.commondefs.replacement_strings.lines).split("\n");
  const at = inFile.findIndex((l) => l.startsWith(`${LINE}. `));
  $("told").replaceChildren(`${inFile[at - 1]}\n`, el("b", {}, inFile[at]), `\n${inFile[at + 1]}`);
  $("points").textContent = `[${LINE}]`;

  const work = () => {
    const typed = $("gain").value.trim().replace(",", ".");
    const amount = Number(typed);
    let words = "Type a number.";
    let decided = false;
    if (typed && Number.isFinite(amount) && amount > 0) {
      const result = checkLimit(sheet, { what: "weight", amounts: [{ amount, unit: "lb" }], since: "yesterday" }, { said: `My weight is up ${typed} lb since yesterday` });
      decided = result.ok && result.passed && result.line === LINE;
      words = !result.ok ? "Code cannot tell from that." : result.passed ? `Reached on line ${result.line}. ${line.then?.do === "call" ? `Call ${line.then.who}.` : ""}` : `Not reached on line ${result.line}.`;
    }
    $("verdict").textContent = words;
    $("line").toggleAttribute("data-decided", decided);
  };
  $("gain").addEventListener("input", work);
  $("try").addEventListener("submit", (/** @type {Event} */ event) => { event.preventDefault(); work(); });
  work();
}

// ---- 2. What is in the square ----

/** @param {string} text @param {any} ink */
async function inTheSquare(text, ink) {
  const { seed } = await makeKey();
  const pressed = await press(text, { name: SAMPLE, seal: await sealer(seed), home: HOME });
  const back = await unpack(pressed.bytes);
  if (back.kind !== "network" || back.networkText !== JSON.stringify(JSON.parse(text))) throw new Error("The sample did not come back the same.");
  $("bars").replaceChildren(...bars(back.sizes));
  $("code").replaceChildren(square(pressed.code));
  const table = frame(pressed.bytes, back.sizes);
  table.id = "frame";
  $("frame").replaceWith(table);
  $("parts").replaceChildren(parts(ink, SAMPLE));
  const example = await file("../any/examples/little_oven_pizza.network.json");
  if (!example) return;
  const { sizes } = await press(example, { name: "little_oven_pizza", draw: false });
  $("example").textContent = `The challenge's own examples stand in the primer whole. So Little Oven Pizza without its dated copy takes ${number(sizes.ink)} bytes, and that says something about the primer and nothing about the coder.`;
  $("example").hidden = false;
}

// ---- 4. The closed book ----

function book() {
  fill("patterns", String(PATTERNS.length));
  const groups = [...new Set(PATTERNS.map((p) => p.group))];
  $("patterns").replaceChildren(...groups.map((group) => el("div", { class: "of-group" }, el("h3", {}, GROUP_NAMES[group] ?? group),
    el("ul", { role: "list" }, ...PATTERNS.filter((p) => p.group === group).map((p) => el("li", {}, p.example))))));
  const work = () => {
    const text = $("typed").value.trim();
    const line = text && parseLine(text);
    const close = text && !line ? near(text) : null;
    $("heard").replaceChildren(...(!text ? [] : line ? [el("b", {}, "This is a line. "), line.text]
      : close?.fix ? [el("b", {}, "Not a line. "), "Write it like this: ", el("button", { type: "button", class: "text-button", on: { click: () => { $("typed").value = close.fix; work(); $("typed").focus(); } } }, close.fix)]
        : [el("b", {}, "Not a line. "), close?.why ?? ""]));
  };
  $("typed").addEventListener("input", work);
  $("check").addEventListener("submit", (/** @type {Event} */ event) => { event.preventDefault(); work(); });
  work();
}

// ---- all of it ----

const [text, ink, scan, qa] = await Promise.all([file(`../any/examples/${SAMPLE}.network.json`), data("data/ink.json"), data("data/scan.json"), data("data/qa.json")]);
$("ink").replaceChildren(...networks(ink));
$("scan").replaceChildren(...readings(scan));
$("qa").replaceChildren(...questions(qa));
book();
if (text) {
  try {
    sentence(JSON.parse(text));
    await inTheSquare(text, ink);
  } catch (error) {
    console.error(error);
    $("bars").replaceChildren(notYet("This sample"));
  }
}
// The page grew while it filled. Go again to the chapter in the address.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
document.documentElement.dataset.ready = "";

// The chapter in view, marked in the list.
const links = new Map([.../** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll(".contents a"))].map((a) => [a.hash.slice(1), a]));
const seen = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) if (isIntersecting) for (const [id, link] of links) link.toggleAttribute("data-here", id === target.id);
}, { rootMargin: "-15% 0px -75% 0px" });
for (const id of links.keys()) { const section = document.getElementById(id); if (section) seen.observe(section); }
