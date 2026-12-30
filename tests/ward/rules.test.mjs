// The ward's rules, with no page: sheet numbers, slots, requests, words and public files.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { LANGUAGES } from "../../ward/data/calls.js";
import { nextSlots, slotText } from "../../ward/js/call-slots.js";
import { CallRequests, LIMITS, callbackSlots, checkAsk, receipt, tidy } from "../../ward/js/call-requests.js";
import { WORD_KEYS, words } from "../../ward/js/call-words.js";
import { checkSheet, sheetNumber } from "../../ward/js/sheet-registry.js";
import { callersOf } from "../../ward/bridge/bridge-actions.js";

const WARD = new URL("../../ward/", import.meta.url);
const json = async (path) => JSON.parse(await readFile(new URL(path, WARD), "utf8"));
const NOW = new Date(2027, 0, 9, 8, 0);
const ASK = { sheet: "5W-0108-07", about: "the salt limit", language: "ko" };
const memory = () => { const kept = new Map(); return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }; };

test("a sheet number is read however people type it, and nothing else is", () => {
  for (const typed of ["5W-0108-07", " 5w-0108-07 ", "5W 0108 07", "5w010807", "Sheet 5W–0108–07", "5W‑0108‑07", "５Ｗ-0108-07"]) assert.equal(sheetNumber(typed), "5W-0108-07", typed);
  for (const typed of ["", null, undefined, "5W-0108-7", "5W-0108-071", "W5-0108-07", "5W-0108-07x", "Stage 1 check", {}]) assert.equal(sheetNumber(typed), null, String(typed));
});

test("known and current are told apart", () => {
  assert.deepEqual(Object.keys(checkSheet("5W-0108-07")), ["known", "current", "note"]);
  const of = (sheet) => { const { note, ...rest } = checkSheet(sheet); assert.ok(note); return rest; };
  assert.deepEqual(of("5W-0108-07"), { known: true, current: true });
  assert.deepEqual(of("5W-0106-02"), { known: true, current: false, replaced_by: "5W-0109-01" });
  // The sheet people are sent to must not itself be a stranger to the ward.
  assert.deepEqual(of("5W-0109-01"), { known: true, current: true });
  for (const sheet of ["5W-0108-08", "4E-0108-07", "hello"]) assert.deepEqual(of(sheet), { known: false, current: false });
});

test("slots follow the clock: lead time, midnight, month end", () => {
  const ids = (...at) => nextSlots(new Date(...at), 3).map((slot) => slot.slot);
  assert.deepEqual(ids(2027, 0, 9, 8, 30), ["2027-01-09T09:00", "2027-01-09T13:00", "2027-01-09T17:00"]);
  assert.deepEqual(ids(2027, 0, 9, 8, 31), ["2027-01-09T13:00", "2027-01-09T17:00", "2027-01-10T09:00"]);
  assert.deepEqual(ids(2026, 11, 31, 23, 59), ["2027-01-01T09:00", "2027-01-01T13:00", "2027-01-01T17:00"]);
  assert.equal(callbackSlots(NOW).today, "Sat, Jan 9, 2027");
  for (const { id } of LANGUAGES) assert.match(slotText(nextSlots(NOW)[0], id), /9/);
});

test("a call is refused for each thing that is wrong, one at a time", () => {
  const requests = new CallRequests(memory());
  const typed = { name: "Rosa Delgado", slot: "2027-01-09T09:00" };
  const code = (ask, more = {}) => requests.add({ ...ASK, ...ask }, { ...typed, ...more }, NOW).code;
  assert.equal(code({ sheet: "hello" }), "sheet-format");
  assert.equal(code({ sheet: "5W-9999-99" }), "sheet-unknown");
  assert.equal(code({ about: " " }), "about-missing");
  assert.equal(code({ about: "a".repeat(LIMITS.about + 1) }), "about-long");
  assert.equal(code({ language: "fr" }), "language-unknown");
  assert.equal(code({}, { name: " \u202e " }), "name-missing");
  assert.equal(code({}, { name: "a".repeat(LIMITS.name + 1) }), "name-long");
  assert.equal(code({}, { slot: "2027-01-09T08:00" }), "slot-gone");
  for (const nothing of [null, undefined, "x", 5]) assert.deepEqual([requests.add(nothing, typed, NOW).code, requests.add(ASK, nothing, NOW).code], ["sheet-format", "name-missing"], "somebody else's agent may send anything");
  assert.deepEqual(requests.all(), []);
  assert.equal(code({ about: "a".repeat(LIMITS.about) }, { name: "a".repeat(LIMITS.name) }), undefined);
  // A sheet that was replaced is still the ward's: that is when a family needs the call.
  assert.equal(code({ sheet: "5W-0106-02" }), undefined);
});

test("one sheet has one request, what is told holds no name, and storage is not trusted", () => {
  const storage = memory();
  const requests = new CallRequests(storage);
  const add = (slot) => requests.add(ASK, { name: "Rosa Delgado", slot }, NOW).request;
  const first = add("2027-01-09T09:00");
  const second = add("2027-01-09T13:00");
  assert.deepEqual(requests.all(), [second]);
  assert.notEqual(first.reference, second.reference);
  assert.deepEqual(Object.keys(receipt(second)), ["ok", "reference", "sheet", "slot", "when", "note"]);
  assert.doesNotMatch(JSON.stringify(receipt(second)), /Rosa|salt/);
  requests.remove(second.reference);
  assert.deepEqual(requests.all(), []);
  for (const bad of ["{", "null", "{}", '[null,1,{"reference":"x"}]', JSON.stringify([{ ...second, from: "never" }])]) {
    storage.setItem("ward-desk-call-requests-v1", bad);
    assert.deepEqual(requests.all(), [], bad);
  }
  // A browser that blocks storage still takes a request for as long as the page is open.
  const blocked = new CallRequests({ getItem: () => null, setItem: () => { throw new Error("blocked"); } });
  assert.equal(blocked.add(ASK, { name: "Rosa", slot: "2027-01-09T09:00" }, NOW).ok, true);
  assert.equal(blocked.all().length, 1);
});

test("text is one plain line", () => assert.equal(tidy(" a\n\u0000b\u202e  c "), "a b c"));

test("the window has every word in every language, with the same blanks", () => {
  const blanks = (text) => (text.match(/\{\w+\}/g) || []).sort();
  for (const { id } of LANGUAGES) for (const key of WORD_KEYS) {
    const text = words(key, id);
    if (id !== "en") { assert.ok(text, `${id} ${key}`); if (key !== "ours") assert.notEqual(text, words(key, "en"), `${id} ${key} is English`); }
    assert.deepEqual(blanks(text), blanks(words(key, "en")), `${id} ${key}`);
  }
  for (const { id } of LANGUAGES) assert.match(words("urgent", id), /911/);
  assert.equal(checkAsk(ASK).ok, true);
});

test("the published ward answers the home site and nobody else; one on this computer also answers local ports", () => {
  assert.deepEqual(callersOf("marrow-point-general.vercel.app"), ["https://works-on-paper.vercel.app"]);
  assert.deepEqual(callersOf(""), ["https://works-on-paper.vercel.app"]);
  const local = callersOf("127.0.0.1");
  assert.equal(local[0], "https://works-on-paper.vercel.app");
  assert.deepEqual(local.slice(1).map((origin) => Number(/^http:\/\/localhost:(\d+)$/.exec(origin)[1])), [8787, ...Array.from({ length: 81 }, (_, i) => 8810 + i)]);
});

test("the public files are readable by other sites, and the runtime is the published copy", async () => {
  const { headers } = await json("vercel.json");
  const of = (source) => Object.fromEntries((headers.find((rule) => rule.source === source)?.headers || []).map((h) => [h.key, h.value]));
  for (const path of ["/agent-manifest.json", "/ward_desk.network.json", "/links.json", "/agent-mcp.json", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json", "/paper-keys.json"]) {
    assert.equal(of(path)["Access-Control-Allow-Origin"], "*", path);
    await json(path.slice(1));
  }
  // The bridge has to be framed and opened by other sites.
  assert.doesNotMatch(JSON.stringify([of("/bridge/(.*)"), of("/(.*)")]), /frame-ancestors|X-Frame-Options|Cross-Origin-Opener/i);
  assert.match(of("/")["Content-Security-Policy"], /script-src 'self';/);
  const { keys } = await json("paper-keys.json");
  assert.ok(keys.length > 0);
  for (const key of keys) { assert.match(key.key, /^[0-9a-f]{64}$/); assert.equal(key.name, "Marrow Point General"); assert.match(key.from, /^\d{4}-\d\d-\d\d$/); }
  const home = new URL("../../site/runtime/", import.meta.url);
  for (const entry of await readdir(home, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const name = `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/").split("/site/runtime/")[1].replace(/^\/+/, "");
    assert.ok((await readFile(new URL(name, home))).equals(await readFile(new URL(`runtime/${name}`, WARD))), name);
  }
});
