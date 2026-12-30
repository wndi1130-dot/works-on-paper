// The decisions of the reader page, without a browser.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { answerAlone, answerLocally } from "../../../site/reader/local.js";
import { blocks } from "../../../site/r/agent-view.js";
import { cover, dayOf, firstLanguage, gate, inkIn, notesFor, troubleOf } from "../../../site/r/state.js";
import { LANGS } from "../../../site/sheet/words.js";
import { answerAloud, answerCalls, answerLines, answerMarks, glue, reads, verdictWords } from "../../../site/ui/answer.js";
import { providerOf } from "../../../site/ui/settings.js";
import { pickVoice, speak } from "../../../site/ui/speak.js";
import { KEYS, allWords, sayDate, sayTime, t } from "../../../site/ui/words.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../../../samples/${name}.sheet.json`, import.meta.url), "utf8"));
const going = read("take_home_sheet"), storm = read("storm_sheet");
const EVENING = new Date("2027-01-10T20:05");
const ids = LANGS.map((l) => l.id);
const INK = "0123456789ABCDEF$*+-./:";

test("ink is taken from an address of a reader page, or alone, and from nothing else", () => {
  assert.equal(inkIn(`https://works.example/r/#${INK}`), INK);
  assert.equal(inkIn(`HTTPS://WORKS.EXAMPLE/R/#${INK}`), INK);
  assert.equal(inkIn(`#${INK}`), INK);
  assert.equal(inkIn(`  ${INK}\n`), INK);
  assert.equal(inkIn(encodeURI(`#${INK}`)), INK);
  for (const other of ["", "hello", "https://example.com/", "HTTPS://EXAMPLE.COM/SOME/LONG/PATH", `https://example.com/page#${INK}`, "WIFI:T:WPA;S:HOME;P:SECRET;;", "#%E0%A4%A", `#${"A".repeat(7000)}`, "TEL:+15550142123456789"]) assert.equal(inkIn(other), null, other.slice(0, 40));
});

test("a sheet is held back when it is unsigned or past its date, a plain agent never is", () => {
  const good = { sheet: going, seal: { state: "good" } };
  assert.equal(gate(good, "2027-01-10"), "sheet");
  assert.equal(gate(good, going.until), "sheet", "the last day still counts");
  assert.equal(gate(good, "2027-04-09"), "past");
  assert.equal(gate({ sheet: going, seal: { state: "none" } }, "2027-01-10"), "unsigned");
  assert.equal(gate({ sheet: null, seal: { state: "none" } }, "2030-01-01"), "agent");
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("every error has its own calm screen", () => {
  const code = (c) => troubleOf(Object.assign(new Error("x"), { code: c }));
  assert.deepEqual(["not-ink", "version", "broken-seal", "damaged", "slip-alone", "line", "bad-network"].map(code), ["notOurs", "newer", "changed", "damaged", "slipAlone", "unclear", "unclear"]);
  const scan = (c) => troubleOf(Object.assign(new Error("x"), { name: "ScanError", code: c }));
  assert.deepEqual(["camera-denied", "no-camera", "camera-busy", "camera-lost", "not-a-picture", "too-big", "failed"].map(scan), ["refused", "noCamera", "cameraBusy", "cameraBusy", "notPicture", "notPicture", "broken"]);
  assert.equal(troubleOf(new TypeError("a bug")), "broken");
});

test("the notes ask about what comes next, and only what the sheet has", () => {
  assert.deepEqual(notesFor(going, "morning").map((n) => n.key), ["askBedtime", "askCanTake", "askWeight"]);
  assert.equal(notesFor(going, "bedtime")[0].key, "askMorning");
  assert.deepEqual(notesFor(storm, "evening").map((n) => n.key), ["askFood", "askWater", "askShelter"]);
});

test("each note is a question the sheet answers with no model, in every language", () => {
  const bad = [];
  for (const [sheet, slots] of /** @type {[any, string[]][]} */ ([[going, ["morning", "evening", "bedtime"]], [storm, ["evening"]]])) for (const slot of slots) for (const note of notesFor(sheet, slot)) for (const lang of ids) {
    const text = t(note.key, lang, note.values);
    const answer = answerLocally(text, sheet, { now: EVENING });
    const types = (answer?.lines || []).map((n) => sheet.lines.find((l) => l.n === n)?.type);
    const want = { askBedtime: "med", askMorning: "med", askTonight: "med", askCanTake: "stop", askWeight: "limit", askFood: "limit", askWater: "do", askShelter: "place", askVisit: "visit", askCall: "call" }[note.key];
    if (!answer || answer.none || !types.includes(want)) bad.push(`${lang} ${text} -> ${answer?.none ? "none" : types} ${answer?.need || ""}`);
    if (/Bedtime|Morning|Tonight/.test(note.key) && answer?.doses?.slot !== { askBedtime: "bedtime", askMorning: "morning", askTonight: "evening" }[note.key]) bad.push(`${lang} ${text} -> slot ${answer?.doses?.slot}`);
  }
  assert.deepEqual(bad, []);
});

test("every screen word exists in all six languages and keeps its places", () => {
  for (const lang of ids) allWords(lang).forEach((text, i) => {
    assert.equal(typeof text, "string", `${KEYS[i]} ${lang}`);
    assert.ok(text.trim(), `${KEYS[i]} ${lang} is empty`);
    assert.doesNotMatch(text, /!|\p{Extended_Pictographic}/u, `${KEYS[i]} ${lang}`);
    const places = (s) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(); // plural forms repeat a place
    assert.equal(places(text), places(allWords("en")[i]), `${KEYS[i]} ${lang}`);
  });
  assert.match(sayDate("2027-01-08", "ko"), /2027년 1월 8일/);
  assert.match(sayTime(EVENING, "ko"), /8:05/);
  assert.equal(t("pills", "ru", { n: 1 }) === t("pills", "ru", { n: 2 }).replace("2", "1"), false, "Russian has its own plural");
});

test("no screen word is left that nothing uses", () => {
  const files = ["r/app.js", "r/agent-view.js", "r/sheet-view.js", "r/trouble.js", "r/camera.js", "r/state.js", "r/index.html", "ui/answer.js", "ui/dialogs.js", "ui/receipt.js", "ui/settings.js", "ui/words.js"];
  const all = files.map((f) => readFileSync(new URL(`../../../site/${f}`, import.meta.url), "utf8")).join("\n");
  const troubles = ["notOurs", "slipAlone", "damaged", "newer", "changed", "unclear", "notPicture", "refused", "noCamera", "cameraBusy", "broken", "noSquare", "past", "unsigned"].concat("site", "own", "device", "none").flatMap((k) => [k, `${k}How`]); // looked up by their kind
  const unused = KEYS.filter((key) => !troubles.includes(key) && !new RegExp(`["'\`]${key}["'\`]|dataset\\.t|\\b${key}How\\b`).test(all.replace(new RegExp(`^  ${key}: .*$`, "m"), "").replace(/dataset\.t/g, "")));
  assert.deepEqual(unused, []);
});

test("an answer over a limit: the verdict, the line that decided, the call, and no word of comfort", () => {
  const answer = answerLocally("어제보다 1.5 kg 늘었어요", going, { now: EVENING });
  assert.equal(answer.verdict.over, true);
  assert.equal(answerLines(answer, going)[0], 9);
  assert.deepEqual(answerCalls(answer, going).map((c) => c.tel), ["555-0142"]);
  assert.deepEqual(verdictWords(answer, going, "ko"), ["9번 항목의 기준을 넘었습니다", "비교한 값: 1.5 kg, 1일"]);
  assert.ok(answerAloud(answer, going, "ko").length >= 3);
});

test("under a limit, or unsure, the sheet still says when to call", () => {
  const under = answerLocally("어제보다 0.5 kg 늘었어요", going, { now: EVENING });
  assert.equal(under.verdict.over, false);
  assert.deepEqual(verdictWords(under, going, "ko").slice(0, 2), ["9번 항목의 기준은 넘지 않았습니다", "비교한 값: 0.5 kg, 1일"]);
  assert.equal(verdictWords(under, going, "ko").length, 3);
});

test("when only code has read it, that is said, and the words that were counted are marked", () => {
  const text = "어제보다 0.5 kg 늘었고 요즘 국을 좀 짜게 먹어요", alone = answerAlone(text, going, { now: EVENING });
  assert.deepEqual(alone.counted, { said: text, marks: [[0, 2], [5, 11]] });
  assert.equal(verdictWords(alone, going, "ko")[2], "숫자만 확인했습니다. 함께 입력하신 다른 내용은 확인하지 못했습니다.");
  assert.ok(answerAloud(alone, going, "ko").includes("숫자만 확인했습니다. 함께 입력하신 다른 내용은 확인하지 못했습니다."), "and it is read aloud");
  assert.notEqual(reads(alone, going, "ko"), reads({ ...alone, counted: null }, going, "ko"));
});

test("a brand the person typed stands next to the name on the paper", () => {
  const same = (/** @type {string} */ text) => answerLocally(text, going, { now: EVENING })?.same;
  assert.deepEqual(same("Can he take Advil?"), [{ said: "Advil", name: "ibuprofen" }]);
  assert.deepEqual(same("애드빌 먹어도 돼요?"), [{ said: "애드빌", name: "ibuprofen" }]);
  assert.deepEqual(same("Is Lasix the one for tonight?"), [{ said: "Lasix", name: "furosemide" }]);
  // Nobody needs to be told that ibuprofeno is ibuprofen, and a medicine that is not on the lines is not named.
  for (const text of ["¿puede tomar ibuprofeno?", "is ibuprofin ok", "Tylenol?", "Who do I call?"]) assert.deepEqual(same(text), [], text);
  assert.ok(answerAloud(/** @type {any} */ (answerLocally("Can he take Advil?", going, { now: EVENING })), going, "en").includes("Advil, ibuprofen"));
});

test("who to call is a line when it is the answer, and only a button beside other lines", () => {
  const base = { ...answerLocally("어제보다 0.5 kg 늘었어요", going, { now: EVENING }), verdict: null };
  assert.deepEqual(answerLines({ ...base, lines: [13], none: true }, going), [13]);
  assert.deepEqual(answerLines({ ...base, lines: [5, 13] }, going), [5]);
  for (const lines of [[9, 13], [13, 9]]) assert.deepEqual(answerLines({ ...base, lines }, going), [9], "two lines with one number");
  assert.deepEqual(answerMarks({ ...base, lines: [1, 2], none: true, about: "vitamin D", doses: { slot: "morning", lines: [1, 2] } }, going), [1, 2], "the pills that are due are marked, whatever else was asked");
  assert.deepEqual(answerCalls({ ...base, lines: [5, 13] }, going).map((c) => c.n), [13]);
});

test("a question back hides no danger and nothing that is forbidden", () => {
  const base = { ...answerLocally("어제보다 0.5 kg 늘었어요", going, { now: EVENING }), verdict: null, need: "needAmount" };
  assert.deepEqual(answerLines({ ...base, lines: [11, 9, 10, 13, 6] }, going), [11, 9, 10]);
  assert.deepEqual(answerLines({ ...base, lines: [9, 10, 13, 5, 6] }, going), [9, 10, 5]);
  assert.ok(answerLines(answerLocally("Can I take ibuprofen? I gained weight", going, { now: EVENING }), going).includes(5));
});

test("what could not be compared, and what the sheet does not say, is said as such", () => {
  const under = answerLocally("어제보다 0.5 kg 늘었어요", going, { now: EVENING }), about = "찬물 샤워";
  const unread = { ...under, verdict: { ...under.verdict, word: "unsure", why: "number", unsure: [9] } };
  assert.match(verdictWords(unread, going, "ko")[0], /정확히 비교할 수 없었습니다. 9번 항목/);
  const typed = { ...unread, verdict: { ...unread.verdict, because: "체중계가 이상해요" } };
  assert.equal(verdictWords(typed, going, "ko")[1], "“체중계가 이상해요”라고 하셔서 정확히 판단하기 어렵습니다.");
  assert.equal(answerAloud(typed, going, "en").filter((text) => text.includes("체중계가 이상해요")).length, 1, "and it is read aloud");
  const nothing = { ...under, verdict: null, lines: [13], none: true, about };
  assert.deepEqual(verdictWords(nothing, going, "ko"), ["안내문에 없는 내용입니다: “찬물 샤워”"]);
  assert.equal(answerAloud(nothing, going, "ko").filter((text) => text.includes(about)).length, 1, "said once");
  const partly = { ...under, verdict: null, lines: [5], none: false, about };
  assert.deepEqual(verdictWords(partly, going, "ko"), []);
  assert.ok(answerAloud(partly, going, "ko").some((text) => text.includes(about)), "part of the question had no answer");
});

test("they agreed to ask the ward and it could not be asked: the answer says so, once, in every language", () => {
  const said = answerLocally("Is this sheet still current?", going, { now: EVENING }), site = "ward.example";
  const unasked = /** @type {any} */ ({ ...said, unasked: { who: "sheet_guide", site } });
  for (const lang of ids) {
    const heard = answerAloud(unasked, going, lang).filter((text) => text.includes(site));
    assert.deepEqual(heard, [t("notReached", lang, { site })], lang);
    assert.ok(!heard[0].includes("sheet_guide"), "a family does not know what that is");
    assert.ok(!answerAloud(/** @type {any} */ (said), going, lang).some((text) => text === t("notReached", lang, { site })), "nobody was to be asked, so nothing is said about it");
  }
  assert.notEqual(reads(unasked, going, "en"), reads(/** @type {any} */ (said), going, "en"), "a second answer that says this is another answer");
});

test("a number stays with its unit, and a telephone number in one piece", () => {
  assert.equal(glue("call 555-0142 - now"), "call\u0020555-\u20600142 - now");
  assert.equal(glue("take 2 pills, 1 알을, 3 lb (1.4 kg)"), "take 2\u00a0pills, 1\u00a0알을, 3\u00a0lb (1.4\u00a0kg)");
});

test("a model's text is shown as text: lists and bold, nothing else", () => {
  assert.deepEqual(blocks("# Hi\n- **A** b\n| x | y |\n|---|---|\n<img src=x>").map((b) => [b.kind, b.parts.map((p) => p.text).join("")]), [["p", "Hi"], ["li", "A b"], ["p", "x, y"], ["p", "<img src=x>"]]);
});

test("only voices of the device read aloud", () => {
  const voice = (lang, localService, isDefault = false) => ({ lang, localService, default: isDefault });
  assert.equal(pickVoice([voice("ko-KR", false)], "ko"), null, "a voice on a server would send the sheet out");
  assert.equal(pickVoice([voice("ko_KR", true)], "ko")?.lang, "ko_KR");
  assert.equal(pickVoice([voice("zh-CN", true), voice("zh-TW", true)], "zh")?.lang, "zh-TW");
  assert.equal(pickVoice([voice("zh_CN", true), voice("cmn_Hant_TW", true)], "zh")?.lang, "cmn_Hant_TW");
  assert.equal(pickVoice([], "vi"), null);
});

test("one voice at a time: the old one ends when the new one begins, and cannot stop it", async () => {
  const voices = { list: [{ lang: "en-US", localService: true }], cancelled: 0, spoken: /** @type {any[]} */ ([]), getVoices() { return this.list; }, cancel() { this.cancelled++; }, speak(/** @type {any} */ part) { this.spoken.push(part); } };
  Object.assign(globalThis, { speechSynthesis: voices, SpeechSynthesisUtterance: class { constructor(/** @type {string} */ text) { Object.assign(this, { text }); } } });
  try {
    const first = speak(["Line 1"], "en"), second = speak(["Line 2"], "en");
    await first.done;
    const before = voices.cancelled;
    first.stop();
    assert.equal(voices.cancelled, before, "the second goes on");
    assert.equal(speak(["Dòng 1"], "vi").done instanceof Promise, true);
    assert.equal(voices.cancelled, before + 1, "a language without a voice is not spoken over by the last one");
    await second.done;
    const third = speak(["Line 3", "Line 4"], "en");
    voices.spoken.at(-1).onend();
    await third.done;
  } finally { delete /** @type {any} */ (globalThis).speechSynthesis; delete /** @type {any} */ (globalThis).SpeechSynthesisUtterance; }
});

test("a language of the browser that we have wins, in the order of the browser", () => {
  assert.equal(firstLanguage(["fr-CA", "ko-KR", "en"], ids), "ko");
  assert.equal(firstLanguage(["fr"], ids), "en");
});

test("a key names its company", () => {
  assert.equal(providerOf(" sk-or-v1-abc"), "openrouter");
  assert.equal(providerOf("AIzaSyabc"), "google");
  assert.equal(providerOf("something else"), null, "then the person chooses");
});

test("a point of the video finds its place on a screen of another shape", () => {
  const { scale, x, y } = cover({ w: 1920, h: 1080 }, { w: 390, h: 844 });
  assert.equal(scale, 844 / 1080);
  assert.equal(y, 0);
  assert.ok(x < 0);
});

/** The modules a module needs, all the way down. @param {URL} from @param {Set<string>} [found] */
function needs(from, found = new Set()) {
  if (found.has(from.href)) return found;
  found.add(from.href);
  for (const [, path] of readFileSync(from, "utf8").matchAll(/^(?:import|export)\s+(?:[^"'(;]*?\s+from\s+)?["'](\.{1,2}\/[^"']+\.js)["']/gm)) needs(new URL(path, from), found);
  return found;
}

test("every module of the first screen is asked for at once, by the page and by its worker", () => {
  const page = new URL("../../../site/r/index.html", import.meta.url), opener = new URL("opener.js", page);
  const inPage = [...readFileSync(page, "utf8").matchAll(/<(?:link rel="modulepreload" href|script type="module" src)="([^"]+)"/g)];
  const inWorker = [...readFileSync(opener, "utf8").matchAll(/^import [^;]*?"([^"]+)";/gm)];
  for (const [asked, from] of /** @type {[RegExpMatchArray[], URL][]} */ ([[inPage, new URL("app.js", page)], [inWorker, opener]])) {
    const urls = [from.href, ...asked.map(([, path]) => new URL(path, page).href)];
    assert.deepEqual(urls.filter((url) => !existsSync(new URL(url))), [], "asked for, and not there");
    assert.deepEqual([...needs(from)].filter((url) => !urls.includes(url)), [], "needed, and found only on the way");
  }
});
