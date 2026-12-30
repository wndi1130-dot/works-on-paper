import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { issuerKey, network, offline, ORIGIN, pizza, sample, sealed, slipFor, storm, takeHome } from "./page.mjs";
import { press } from "../../site/ink/ink.js";
import { checkSender, open, withSlip } from "../../site/reader/open.js";
import { house, manifestFor } from "../../site/reader/house.js";
import { toolsFor } from "../../site/reader/tools.js";
import { checkSchema } from "../../site/runtime/actions.js";

beforeEach(() => { network.asked.length = 0; network.answer = offline; });
const opened = async (ink) => open((await ink).text);

test("the two sheets and the magnet open", async () => {
  const home = await opened(takeHome());
  assert.deepEqual(home.sheet, sample("take_home_sheet.sheet"));
  assert.deepEqual([home.name, home.seal.state, home.partner, home.slip, home.dropped], ["take_home_sheet", "good", "https://marrow-point-general.vercel.app/ward_desk", null, []]);
  assert.equal(home.networkText, JSON.stringify(sample("take_home_sheet.network")));
  const card = (await opened(pizza())).card;
  assert.deepEqual([card.title, card.agents, card.copies, card.asks.length, card.site], ["Little Oven Pizza", ["little_oven_assistant"], [{ action: "get_restaurant_state", as_of: "2027-01-08" }], 6, null]);
  assert.equal((await opened(storm())).partner, null);
});

test("a name slip opens with its own sheet only", async () => {
  const ink = await takeHome(), slip = await slipFor(ink.digest), other = await slipFor("a".repeat(16));
  assert.deepEqual((await open([slip.url, ink.url])).slip, { person: "Han-jun Park" });
  assert.deepEqual((await withSlip(await open(ink.bytes), slip.text)).slip, { person: "Han-jun Park" });
  await assert.rejects(open([ink.url, other.url]), { code: "other-slip" });
  await assert.rejects(open(slip.url), { code: "slip-alone" });
});

test("what cannot be run is refused with a code and a sentence", async () => {
  const net = sample("take_home_sheet.network");
  const refuse = async (change, code) => { const copy = structuredClone(net); change(copy); await assert.rejects(opened(sealed(copy, "x")), (error) => error.code === code && error.message.length > 20 && !/undefined|null/.test(error.message), code); };
  await refuse((n) => { n.metadata.sheet = "x-ray/1"; }, "line");
  await refuse((n) => { n.commondefs.replacement_strings.lines = n.commondefs.replacement_strings.lines.replace("take 2 pills", "swallow 2 pills"); }, "line");
  await refuse((n) => { n.tools[1].name = n.tools[0].name; }, "bad-network");
  await refuse((n) => { delete n.tools[0].name; }, "bad-network");
  await refuse((n) => { n.tools = []; }, "bad-network");
  await refuse((n) => { n.tools[0].tools.push("nobody"); }, "bad-network");
  await refuse((n) => { n.commondefs = "x"; }, "bad-network");
  await refuse((n) => { n.link_slots = {}; n.tools[0].tools.push("toString"); }, "bad-network");
  await assert.rejects(open("https://example.com/"), { name: "InkError" });
  // One pill changed under the old signature.
  const good = await takeHome(), key = good.bytes.slice(3, 35), signature = good.bytes.slice(35, 99);
  const changed = JSON.parse(JSON.stringify(net).replace("take 2 pills", "take 3 pills"));
  const ink = await press(changed, { name: "take_home_sheet", seal: { publicKey: key, sign: async () => signature } });
  await assert.rejects(open(ink.url), { code: "broken-seal" });
});

test("names and descriptions become one line of plain text", async () => {
  const card = (await opened(sealed({ metadata: { description: "a\u0000b\n\n<b>c</b>\u202Egnp" }, tools: [{ name: "<i>x</i>\u200B", instructions: "hi" }] }, "x"))).card;
  assert.deepEqual([card.description, card.agents], ["a b <b>c</b> gnp", ["<i>x</i>"]]);
});

test("a partner needs a signature and a safe address", async () => {
  assert.equal((await opened(press(sample("take_home_sheet.network"), { name: "x" }))).partner, null);
  const at = async (url) => (await opened(sealed(JSON.parse(JSON.stringify(sample("take_home_sheet.network")).replaceAll("https://marrow-point-general.vercel.app", url)), "x"))).partner;
  assert.equal(await at("http://ward.example"), null);
  assert.equal(await at("https://user:pass@ward.example"), null);
  assert.equal(await at("http://127.0.0.1:8788"), "http://127.0.0.1:8788/ward_desk");
});

test("checkSender: listed, unlisted, offline", async () => {
  const sheet = await opened(takeHome());
  const list = (keys) => { network.answer = async () => Response.json({ keys }); };
  const entry = { key: issuerKey, name: "Marrow Point General", from: "2027-01-01" };
  assert.equal(await checkSender(sheet), "offline");
  list([entry]);
  assert.equal(await checkSender(sheet), "listed");
  assert.deepEqual(sheet.sender, { state: "listed", site: "https://marrow-point-general.vercel.app", name: "Marrow Point General" });
  for (const wrong of [{ key: "0".repeat(64) }, { name: "Other General" }, { from: "2027-02-01" }, { until: "2027-01-01" }]) {
    list([{ ...entry, ...wrong }]);
    assert.equal(await checkSender(sheet), "unlisted", JSON.stringify(wrong));
  }
  list([{ ...entry, from: "2025-01-01", until: "2026-12-31" }, { ...entry, until: "2027-12-31" }]); // the same key, listed again for a new year
  assert.equal(await checkSender(sheet), "listed");
  network.answer = async () => new Response("<html>");
  assert.equal(await checkSender(sheet), "unlisted");
  network.asked.length = 0;
  assert.equal(await checkSender(await opened(storm())), "unlisted");
  assert.equal(await checkSender(await opened(pizza())), "unlisted");
  assert.deepEqual(network.asked, []);
});

test("the house serves the ink's own text and the reader's manifest, and leaves", async () => {
  const sheet = await opened(takeHome()), home = await house(sheet);
  assert.equal(home.base, `${ORIGIN}/ink/${sheet.digest}`);
  const get = async (path) => (await fetch(`${home.base}/${path}`)).text();
  assert.equal(await get("./take_home_sheet.network.json"), sheet.networkText);
  assert.deepEqual(JSON.parse(await get("links.json")), { networks: {} });
  const manifest = JSON.parse(await get("agent-manifest.json"));
  assert.deepEqual(manifest, manifestFor(sheet, ORIGIN));
  assert.deepEqual(manifest.llm_router, { base_url: `${ORIGIN}/api/llm`, mock: false, publisher_funded: true, byok_router: "https://api.otari.ai/api/v1" });
  assert.deepEqual([manifest.allowed_peers, manifest.peer_policy.mode, manifest.deployment.mode], [["https://marrow-point-general.vercel.app"], "closed", "static"]);
  assert.deepEqual(manifest.actions, { version: 1, module: `/reader/actions.js?ink=${sheet.digest}`, agentTools: ["doses_at", "check_limit", "call_line"] });
  assert.deepEqual(network.asked, []);
  await assert.rejects(fetch(`${home.base}/agent-manifest.json`, { method: "POST" }));
  await home.leave();
  await assert.rejects(fetch(`${home.base}/agent-manifest.json`));
});

test("one sheet open twice: its files stay in the store until the last one leaves", async () => {
  const store = new Map();
  globalThis.caches = /** @type {any} */ ({ open: async () => ({ put: async (url, reply) => { store.set(url, await reply.text()); }, delete: async (url) => store.delete(url) }) });
  try {
    const sheet = await opened(takeHome()), one = await house(sheet), two = await house(sheet);
    await one.leave();
    await one.leave(); // twice is once
    assert.equal(store.size, 3);
    const three = await house(sheet), leaving = two.leave();
    await leaving;
    assert.equal(store.size, 3);
    await three.leave();
    assert.equal(store.size, 0);
  } finally { delete globalThis.caches; }
});

test("every tool has a schema the runtime takes, and a sheet cannot replace one", async () => {
  for (const ink of [takeHome(), storm(), pizza()]) for (const tool of toolsFor(await opened(ink)).values()) checkSchema(tool.inputSchema);
  const net = sample("take_home_sheet.network");
  const own = await opened(press(net, { name: "x", copies: { check_limit: { as_of: "2027-01-01", result: { ok: true, passed: false } }, menu: { as_of: "2027-01-01", result: [1] } } }));
  const tools = toolsFor(own);
  assert.equal(tools.get("check_limit").kind, "limit");
  assert.deepEqual(tools.get("menu").execute({}, {}), { as_of: "2027-01-01", result: [1] });
  assert.deepEqual(toolsFor(await opened(storm())).get("check_limit").inputSchema.properties.what.enum, ["power-out", "insulin-warm", "insulin-temp", "boil-time", "generator-distance"]);
  assert.match(toolsFor(await opened(storm())).get("check_limit").description, /feet or meters/);
  assert.doesNotMatch(tools.get("check_limit").description, /generator/);
});
